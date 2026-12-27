import { HttpStatusCode } from '@angular/common/http';
import type { Request, Response as ExpressResponse, NextFunction } from 'express';
import { refreshTokenGrant, type Configuration } from 'openid-client';
import type { AppLogger } from '../telemetry/logging';
import { BFF_SETTING_KEYS, requiredUrlSetting } from './settings';
import { COOKIE_HEADER, CSRF_HEADER, MISSING_CSRF_ERROR } from '../shared/bff-contract';
import {
  AUTHORIZATION_HEADER,
  bearerAuthorization,
  HOP_BY_HOP_HEADERS,
  HTTP_METHODS,
  WWW_AUTHENTICATE_HEADER,
} from './http-headers';
import { ENVIRONMENT } from '../environments/environment';
import { statusCodeOf } from '../shared/http-status';
import { MILLISECONDS_PER_SECOND } from '../shared/time-units';
import { SESSION_SAVE_FAILED, sessionError } from './session-errors';

export const PROXY_LOG_MESSAGES = {
  proactiveRefreshFailed: '[BFF proxy] Proactive token refresh failed',
  refreshOn401Failed: '[BFF proxy] Token refresh on 401 failed',
  outsideUpstream: '[BFF proxy] Refused a path that leaves the upstream API',
} as const;

export const OUTSIDE_UPSTREAM_ERROR = 'The path leaves the upstream API.';

export interface CuratorProxyDependencies {
  getOidcConfig: () => Promise<Configuration>;
  logger: AppLogger;
}

const MUTATING_METHODS = new Set<string>([HTTP_METHODS.post, HTTP_METHODS.put, HTTP_METHODS.patch, HTTP_METHODS.delete]);

const DROP_REQUEST_HEADERS = new Set<string>([
  HOP_BY_HOP_HEADERS.host,
  HOP_BY_HOP_HEADERS.connection,
  HOP_BY_HOP_HEADERS.transferEncoding,
  CSRF_HEADER.toLowerCase(),
  COOKIE_HEADER.toLowerCase(),
]);

const DROP_RESPONSE_HEADERS = new Set<string>([
  HOP_BY_HOP_HEADERS.connection,
  HOP_BY_HOP_HEADERS.keepAlive,
  HOP_BY_HOP_HEADERS.transferEncoding,
  HOP_BY_HOP_HEADERS.contentEncoding,
  HOP_BY_HOP_HEADERS.contentLength,
]);

export function csrfForMutating(
  req: Request,
  res: ExpressResponse,
  next: NextFunction,
): void {
  if (MUTATING_METHODS.has(req.method) && !req.headers[CSRF_HEADER.toLowerCase()]) {
    res.status(HttpStatusCode.Forbidden).json({ error: MISSING_CSRF_ERROR });
    return;
  }
  next();
}

async function refreshAndSave(
  req: Request,
  getOidcConfig: () => Promise<Configuration>,
): Promise<void> {
  const { refreshToken } = req.session;
  if (!refreshToken) return;

  const config = await getOidcConfig();
  const newTokens = await refreshTokenGrant(config, refreshToken);

  req.session.accessToken = newTokens.access_token;
  if (newTokens.refresh_token) {
    req.session.refreshToken = newTokens.refresh_token;
  }
  req.session.tokenExpiresAt =
    typeof newTokens.expires_in === 'number'
      ? Date.now() + newTokens.expires_in * MILLISECONDS_PER_SECOND
      : undefined;

  await new Promise<void>((resolve, reject) =>
    req.session.save((err: unknown) =>
      err ? reject(sessionError(err, SESSION_SAVE_FAILED)) : resolve(),
    ),
  );
}

async function refreshBeforeExpiry(
  req: Request,
  { getOidcConfig, logger }: CuratorProxyDependencies,
): Promise<void> {
  const { accessToken, refreshToken, tokenExpiresAt } = req.session;
  if (
    accessToken &&
    refreshToken &&
    tokenExpiresAt !== undefined &&
    Date.now() >= tokenExpiresAt - ENVIRONMENT.tokenRefreshWindowMs
  ) {
    try {
      await refreshAndSave(req, getOidcConfig);
    } catch (err) {
      logger.warn({ err }, PROXY_LOG_MESSAGES.proactiveRefreshFailed);
    }
  }
}

async function readRequestBody(req: Request): Promise<Uint8Array<ArrayBuffer> | undefined> {
  if (([HTTP_METHODS.get, HTTP_METHODS.head] as string[]).includes(req.method)) {
    return undefined;
  }

  const chunks: Uint8Array<ArrayBuffer>[] = [];
  for await (const chunk of req as AsyncIterable<unknown>) {
    if (Buffer.isBuffer(chunk)) {
      const view = new Uint8Array(chunk.byteLength);
      view.set(new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength));
      chunks.push(view);
    } else if (typeof chunk === 'string') {
      chunks.push(new TextEncoder().encode(chunk));
    }
  }
  let totalLen = 0;
  for (const c of chunks) totalLen += c.byteLength;
  const combined = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    combined.set(c, pos);
    pos += c.byteLength;
  }
  return combined;
}

function forwardedHeaders(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (DROP_REQUEST_HEADERS.has(k.toLowerCase())) continue;
    if (typeof v === 'string') {
      out[k] = v;
    } else if (Array.isArray(v)) {
      out[k] = v.join(', ');
    }
  }

  const token = req.session.accessToken;
  if (token) {
    out[AUTHORIZATION_HEADER] = bearerAuthorization(token);
  } else {
    delete out[AUTHORIZATION_HEADER];
  }

  return out;
}

export function createCuratorProxy(
  deps: CuratorProxyDependencies,
): (req: Request, res: ExpressResponse, next: NextFunction) => Promise<void> {
  return (req, res, next) => curatorProxy(req, res, next, deps);
}

async function curatorProxy(
  req: Request,
  res: ExpressResponse,
  _next: NextFunction,
  deps: CuratorProxyDependencies,
): Promise<void> {
  const { getOidcConfig, logger } = deps;
  const base = requiredUrlSetting(BFF_SETTING_KEYS.CuratorApiAddress).toString().replace(/\/$/, '');

  const relativePath = req.url.replace(/^\/+/, '');
  const targetUrl = new URL(relativePath, `${base}/`);
  if (!targetUrl.href.startsWith(`${base}/`)) {
    logger.warn({ target: targetUrl.origin }, PROXY_LOG_MESSAGES.outsideUpstream);
    res.status(HttpStatusCode.BadRequest).json({ error: OUTSIDE_UPSTREAM_ERROR });
    return;
  }

  await refreshBeforeExpiry(req, deps);

  const bodyBuffer = await readRequestBody(req);

  const doFetch = (): Promise<globalThis.Response> =>
    fetch(targetUrl, {
      method: req.method,
      headers: forwardedHeaders(req),
      body: bodyBuffer,
    });

  let apiResponse = await doFetch();

  if (
    statusCodeOf(apiResponse) === HttpStatusCode.Unauthorized &&
    apiResponse.headers.get(WWW_AUTHENTICATE_HEADER) !== null &&
    req.session.refreshToken
  ) {
    try {
      await refreshAndSave(req, getOidcConfig);
      apiResponse = await doFetch();
    } catch (err) {
      logger.warn({ err }, PROXY_LOG_MESSAGES.refreshOn401Failed);
    }
  }

  res.status(apiResponse.status);
  apiResponse.headers.forEach((value: string, key: string) => {
    if (!DROP_RESPONSE_HEADERS.has(key.toLowerCase())) {
      res.setHeader(key, value);
    }
  });

  const body = await apiResponse.arrayBuffer();
  res.end(Buffer.from(body));
}
