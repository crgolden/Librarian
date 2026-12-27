
import { constants } from 'node:http2';
import express, { type Express, type Request, type Response } from 'express';
import { generateKeyPair, exportJWK, SignJWT, type JWK } from 'jose';
import { newId, newPathSegment, newText } from '@crgolden/modules/testing';
import { ADMIN_CLAIM_VALUE, CLAIM_TYPES, IDENTITY_ROUTES, OIDC_SCOPES } from '../../src/shared/bff-contract';
import { e2eContract } from './e2e-identity-contract';
import { TRANSPARENT_GIF } from './gif-constants';
import { JOSE_CONSTANTS, OIDC_CONSTANTS } from '../oidc-constants';
import e2eSettings from '../e2e-settings.json';

const NOT_FOUND = -1;

const FIRST_CHARACTER = 0;

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const pair of header.split(';')) {
    const separator = pair.indexOf('=');
    if (separator === NOT_FOUND) continue;
    if (pair.slice(FIRST_CHARACTER, separator).trim() === name) {
      return decodeURIComponent(pair.slice(separator + 1).trim());
    }
  }
  return undefined;
}

function newEndpointPath(): string {
  return `/${newPathSegment()}`;
}

const OIDC_ENDPOINT_PATHS = {
  authorize: newEndpointPath(),
  token: newEndpointPath(),
  userinfo: newEndpointPath(),
  jwks: newEndpointPath(),
  endSession: newEndpointPath(),
} as const;

const AVATAR_SUB_PARAMETER = newText();

const E2E_IDENTITY_COOKIES = e2eContract().identityCookies;

interface AuthorizationCodeRecord {
  redirectUri: string;
  sub: string;
  email: string;
  name: string;
  isAdmin: boolean;
}

export async function createOidcApp(issuer: string): Promise<Express> {
  const { publicKey, privateKey } = await generateKeyPair(JOSE_CONSTANTS.algorithms.rs256);
  const kid = newId();
  const jwk: JWK = await exportJWK(publicKey);
  jwk.kid = kid;
  jwk.alg = JOSE_CONSTANTS.algorithms.rs256;
  jwk.use = JOSE_CONSTANTS.keyUses.signature;

  const codes = new Map<string, AuthorizationCodeRecord>();
  const sessions = new Map<string, AuthorizationCodeRecord>();

  const app = express();
  app.use(express.urlencoded({ extended: false }));

  app.get(OIDC_CONSTANTS.discoveryPath, (_req: Request, res: Response) => {
    res.json({
      issuer,
      authorization_endpoint: `${issuer}${OIDC_ENDPOINT_PATHS.authorize}`,
      token_endpoint: `${issuer}${OIDC_ENDPOINT_PATHS.token}`,
      userinfo_endpoint: `${issuer}${OIDC_ENDPOINT_PATHS.userinfo}`,
      jwks_uri: `${issuer}${OIDC_ENDPOINT_PATHS.jwks}`,
      end_session_endpoint: `${issuer}${OIDC_ENDPOINT_PATHS.endSession}`,
      response_types_supported: [OIDC_CONSTANTS.responseTypes.code],
      id_token_signing_alg_values_supported: [JOSE_CONSTANTS.algorithms.rs256],
      scopes_supported: OIDC_SCOPES.split(' '),
      token_endpoint_auth_methods_supported: [OIDC_CONSTANTS.tokenEndpointAuthMethods.clientSecretPost],
      code_challenge_methods_supported: [OIDC_CONSTANTS.codeChallengeMethods.s256],
      claims_supported: [CLAIM_TYPES.sub, CLAIM_TYPES.email, CLAIM_TYPES.name, CLAIM_TYPES.admin],
    });
  });

  app.get(OIDC_ENDPOINT_PATHS.jwks, (_req: Request, res: Response) => {
    res.json({ keys: [jwk] });
  });

  app.get(OIDC_ENDPOINT_PATHS.authorize, (req: Request, res: Response) => {
    const redirectUri = req.query[OIDC_CONSTANTS.parameters.redirectUri];
    const state = req.query[OIDC_CONSTANTS.parameters.state];
    const sub = readCookie(req, E2E_IDENTITY_COOKIES.sub);
    if (!sub || typeof redirectUri !== 'string' || typeof state !== 'string') {
      res.status(constants.HTTP_STATUS_BAD_REQUEST).json({ error: OIDC_CONSTANTS.errors.invalidRequest });
      return;
    }
    const email = readCookie(req, E2E_IDENTITY_COOKIES.email) ?? `${sub}@test.invalid`;
    const name = readCookie(req, E2E_IDENTITY_COOKIES.name) ?? email;
    const isAdmin = readCookie(req, E2E_IDENTITY_COOKIES.admin) === String(true);

    const code = newId();
    codes.set(code, { redirectUri, sub, email, name, isAdmin });

    const redirectUrl = new URL(redirectUri);
    redirectUrl.searchParams.set(OIDC_CONSTANTS.parameters.code, code);
    redirectUrl.searchParams.set(OIDC_CONSTANTS.parameters.state, state);
    res.redirect(redirectUrl.href);
  });

  app.post(OIDC_ENDPOINT_PATHS.token, async (req: Request, res: Response) => {
    const body = req.body as Record<string, string>;
    const grantCode = body[OIDC_CONSTANTS.parameters.code];
    const record = grantCode === undefined ? undefined : codes.get(grantCode);
    if (record === undefined || grantCode === undefined) {
      res.status(constants.HTTP_STATUS_BAD_REQUEST).json({ error: OIDC_CONSTANTS.errors.invalidGrant });
      return;
    }
    codes.delete(grantCode);

    const clientId = body[OIDC_CONSTANTS.parameters.clientId] ?? null;
    const tokenLifetimeSeconds = e2eSettings.mockTimings.tokenLifetimeSeconds;
    const accessToken = newId();
    sessions.set(accessToken, record);

    const idToken = await new SignJWT({
      email: record.email,
      name: record.name,
      ...(record.isAdmin ? { [CLAIM_TYPES.admin]: ADMIN_CLAIM_VALUE } : {}),
    })
      .setProtectedHeader({ alg: JOSE_CONSTANTS.algorithms.rs256, kid })
      .setSubject(record.sub)
      .setIssuedAt()
      .setIssuer(issuer)
      .setAudience(clientId)
      .setExpirationTime(`${tokenLifetimeSeconds}${JOSE_CONSTANTS.durationUnits.seconds}`)
      .sign(privateKey);

    res.json({
      access_token: accessToken,
      refresh_token: newId(),
      id_token: idToken,
      token_type: OIDC_CONSTANTS.tokenTypes.bearer,
      expires_in: tokenLifetimeSeconds,
    });
  });

  app.get(OIDC_ENDPOINT_PATHS.userinfo, (req: Request, res: Response) => {
    const authorization = req.headers.authorization;
    const record =
      authorization === undefined ? undefined : sessions.get(authorization.replace(/^Bearer\s+/i, ''));
    if (record === undefined) {
      res.status(constants.HTTP_STATUS_UNAUTHORIZED).end();
      return;
    }
    res.json({
      sub: record.sub,
      email: record.email,
      name: record.name,
      ...(record.isAdmin ? { [CLAIM_TYPES.admin]: ADMIN_CLAIM_VALUE } : {}),
    });
  });

  app.get(IDENTITY_ROUTES.avatar(`:${AVATAR_SUB_PARAMETER}`), (_req: Request, res: Response) => {
    res.type(TRANSPARENT_GIF.expressType).send(Buffer.from(TRANSPARENT_GIF.base64, TRANSPARENT_GIF.encoding));
  });

  app.get(OIDC_ENDPOINT_PATHS.endSession, (_req: Request, res: Response) => {
    res.status(constants.HTTP_STATUS_OK).send(newText());
  });

  return app;
}
