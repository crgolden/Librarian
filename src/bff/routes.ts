import { HttpStatusCode } from '@angular/common/http';
import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  buildAuthorizationUrl,
  authorizationCodeGrant,
  buildEndSessionUrl,
  fetchUserInfo,
  randomPKCECodeVerifier,
  calculatePKCECodeChallenge,
  randomState,
  type Configuration,
} from 'openid-client';
import type { AppLogger } from '../telemetry/logging';
import {
  BFF_PATHS,
  BFF_ROUTES,
  CLAIM_TYPES,
  CSRF_HEADER,
  MISSING_CSRF_ERROR,
  IDENTITY_ROUTES,
  OIDC_SCOPES,
  RETURN_TO_PARAMETER,
  SID_QUERY_PARAMETER,
} from '../shared/bff-contract';
import { LOCAL_HOST } from '../shared/local-host';
import { MILLISECONDS_PER_SECOND } from '../shared/time-units';
import { FORWARDED_HEADERS } from './http-headers';
import { SESSION_DESTROY_FAILED, SESSION_SAVE_FAILED, sessionError } from './session-errors';

export interface BffRouterDependencies {
  getOidcConfig: () => Promise<Configuration>;
  logger: AppLogger;
}

export const BFF_ERRORS = {
  loginFailed: 'Login initiation failed',
  invalidSessionState: 'Invalid or expired session state',
  missingSub: 'Missing sub claim in ID token',
  callbackFailed: 'Callback processing failed',
  invalidSubject: 'Invalid subject identifier',
  avatarUnavailable: 'Avatar unavailable',
  invalidSessionIdentifier: 'Invalid session identifier',
} as const;

export const BFF_LOG_MESSAGES = {
  loginFailed: '[BFF /login]',
  callbackFailed: '[BFF /callback]',
  logoutFailed: '[BFF /logout]',
  avatarFailed: 'Avatar redirect failed',
} as const;

export const ID_TOKEN_HINT_PARAMETER = 'id_token_hint';

const CODE_CHALLENGE_METHOD = 'S256';

const TOKEN_SEGMENT_ENCODING = 'base64url';

const TOKEN_TEXT_ENCODING = 'utf8';

const SUBJECT_ROUTE_SEGMENT = ':sub';

const ACCESS_TOKEN_CLAIM_ALLOWLIST = [CLAIM_TYPES.admin] as const;

function accessTokenClaims(accessToken: string | undefined): Record<string, unknown> {
  const payload = accessToken?.split('.')[1];
  if (!payload) {
    return {};
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, TOKEN_SEGMENT_ENCODING).toString(TOKEN_TEXT_ENCODING)) as Record<string, unknown>;
    const picked: Record<string, unknown> = {};
    for (const claim of ACCESS_TOKEN_CLAIM_ALLOWLIST) {
      if (decoded[claim] !== undefined) {
        picked[claim] = decoded[claim];
      }
    }
    return picked;
  } catch {
    return {};
  }
}

function stringifyClaimValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    return String(value);
  }
  return JSON.stringify(value);
}

function safeReturnTo(value: unknown): string {
  if (typeof value === 'string' && /^\/(?!\/)[^\s]*$/.test(value)) {
    return value;
  }
  return '/';
}

function getOrigin(req: Request): string {
  const proto =
    (req.headers[FORWARDED_HEADERS.proto] as string | undefined) ?? req.protocol;
  const host =
    (req.headers[FORWARDED_HEADERS.host] as string | undefined) ??
    (req.headers.host) ??
    LOCAL_HOST;
  return `${proto}://${host}`;
}

function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) =>
    req.session.save((err) =>
      err ? reject(sessionError(err, SESSION_SAVE_FAILED)) : resolve(),
    ),
  );
}

function destroySession(req: Request): Promise<void> {
  return new Promise((resolve, reject) =>
    req.session.destroy((err) =>
      err ? reject(sessionError(err, SESSION_DESTROY_FAILED)) : resolve(),
    ),
  );
}

function providerSessionId(req: Request): string | null {
  return req.session.claims?.find((claim) => claim.type === CLAIM_TYPES.sid)?.value ?? null;
}

function buildLogoutUrl(providerSid: string | null): string {
  return providerSid === null
    ? BFF_PATHS.logout
    : `${BFF_PATHS.logout}?${SID_QUERY_PARAMETER}=${encodeURIComponent(providerSid)}`;
}

export function requireCsrf(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.headers[CSRF_HEADER.toLowerCase()]) {
    res.status(HttpStatusCode.Forbidden).json({ error: MISSING_CSRF_ERROR });
    return;
  }
  next();
}

export function buildBffRouter({ getOidcConfig, logger }: BffRouterDependencies): Router {
  const router = Router();

  router.get(BFF_ROUTES.login, async (req: Request, res: Response) => {
    try {
      const config = await getOidcConfig();
      const codeVerifier = randomPKCECodeVerifier();
      const codeChallenge = await calculatePKCECodeChallenge(codeVerifier);
      const state = randomState();

      req.session.pkceCodeVerifier = codeVerifier;
      req.session.oauthState = state;
      req.session.returnTo = safeReturnTo(req.query[RETURN_TO_PARAMETER]);
      await saveSession(req);

      const redirectUrl = buildAuthorizationUrl(config, {
        redirect_uri: `${getOrigin(req)}${BFF_PATHS.callback}`,
        scope: OIDC_SCOPES,
        code_challenge: codeChallenge,
        code_challenge_method: CODE_CHALLENGE_METHOD,
        state,
      });

      res.redirect(redirectUrl.href);
    } catch (err) {
      logger.error({ err }, BFF_LOG_MESSAGES.loginFailed);
      res.status(HttpStatusCode.InternalServerError).json({ error: BFF_ERRORS.loginFailed });
    }
  });

  router.get(BFF_ROUTES.callback, async (req: Request, res: Response) => {
    try {
      const config = await getOidcConfig();
      const { pkceCodeVerifier, oauthState } = req.session;

      if (!pkceCodeVerifier || !oauthState) {
        res.status(HttpStatusCode.BadRequest).json({ error: BFF_ERRORS.invalidSessionState });
        return;
      }

      const currentUrl = new URL(
        `${getOrigin(req)}${req.originalUrl}`,
      );

      const tokens = await authorizationCodeGrant(config, currentUrl, {
        pkceCodeVerifier,
        expectedState: oauthState,
      });

      const idClaims = tokens.claims();
      const sub =
        idClaims && typeof idClaims.sub === 'string'
          ? idClaims.sub
          : null;

      if (!sub) {
        res.status(HttpStatusCode.InternalServerError).json({ error: BFF_ERRORS.missingSub });
        return;
      }

      const userInfo = await fetchUserInfo(config, tokens.access_token, sub);

      const merged: Record<string, unknown> = {
        ...idClaims,
        ...userInfo,
        ...accessTokenClaims(tokens.access_token),
      };

      const claims: { type: string; value: string }[] = [];
      for (const [key, raw] of Object.entries(merged)) {
        if (raw === undefined || raw === null) continue;
        if (Array.isArray(raw)) {
          for (const item of raw) {
            claims.push({ type: key, value: stringifyClaimValue(item) });
          }
        } else {
          claims.push({ type: key, value: stringifyClaimValue(raw) });
        }
      }

      req.session.accessToken = tokens.access_token;
      req.session.refreshToken = tokens.refresh_token;
      req.session.idToken = tokens.id_token;
      req.session.tokenExpiresAt =
        typeof tokens.expires_in === 'number'
          ? Date.now() + tokens.expires_in * MILLISECONDS_PER_SECOND
          : undefined;
      req.session.claims = claims;

      const returnTo = safeReturnTo(req.session.returnTo);

      delete req.session.pkceCodeVerifier;
      delete req.session.oauthState;
      delete req.session.returnTo;
      await saveSession(req);

      res.redirect(returnTo);
    } catch (err) {
      logger.error({ err }, BFF_LOG_MESSAGES.callbackFailed);
      res.status(HttpStatusCode.InternalServerError).json({ error: BFF_ERRORS.callbackFailed });
    }
  });

  router.get(BFF_ROUTES.user, requireCsrf, (req: Request, res: Response) => {
    if (!req.session.claims) {
      res.json(null);
      return;
    }

    const claims = [
      ...req.session.claims,
      {
        type: CLAIM_TYPES.logoutUrl,
        value: buildLogoutUrl(providerSessionId(req)),
      },
    ];

    res.json(claims);
  });

  router.get(BFF_ROUTES.avatar(SUBJECT_ROUTE_SEGMENT), async (req: Request, res: Response) => {
    const sub = req.params['sub'];
    if (typeof sub !== 'string' || !/^[A-Za-z0-9-]{1,64}$/.test(sub)) {
      res.status(HttpStatusCode.BadRequest).json({ error: BFF_ERRORS.invalidSubject });
      return;
    }

    try {
      const config = await getOidcConfig();
      const issuer = config.serverMetadata().issuer.replace(/\/$/, '');
      res.redirect(`${issuer}${IDENTITY_ROUTES.avatar(encodeURIComponent(sub))}`);
    } catch (err) {
      logger.error({ err }, BFF_LOG_MESSAGES.avatarFailed);
      res.status(HttpStatusCode.BadGateway).json({ error: BFF_ERRORS.avatarUnavailable });
    }
  });

  router.get(BFF_ROUTES.logout, async (req: Request, res: Response) => {
    const providerSid = providerSessionId(req);
    if (providerSid !== null && req.query[SID_QUERY_PARAMETER] !== providerSid) {
      res.status(HttpStatusCode.BadRequest).json({ error: BFF_ERRORS.invalidSessionIdentifier });
      return;
    }

    try {
      const config = await getOidcConfig();
      const idToken = req.session.idToken;

      await destroySession(req);

      const origin = getOrigin(req);
      const params: Record<string, string> = {
        post_logout_redirect_uri: `${origin}/`,
      };

      if (idToken) {
        params[ID_TOKEN_HINT_PARAMETER] = idToken;
      }

      const endSessionUrl = buildEndSessionUrl(config, params);
      res.redirect(endSessionUrl.href);
    } catch (err) {
      logger.error({ err }, BFF_LOG_MESSAGES.logoutFailed);
      res.redirect('/');
    }
  });

  return router;
}
