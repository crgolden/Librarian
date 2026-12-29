import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import { startOnceRetryingFailures } from '@crgolden/modules/server-startup';
import { HttpStatusCode } from '@angular/common/http';
import express, { type Express } from 'express';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { applySession } from './bff/session';
import {
  BFF_SETTING_KEYS,
  assertRequiredBffSettings,
  isProductionEnvironment,
  requiredIntegerSetting,
} from './bff/settings';
import { buildBffRouter } from './bff/routes';
import { csrfForMutating, createCuratorProxy } from './bff/proxy';
import { getOidcConfig } from './bff/oidc';
import { FORWARDED_HEADERS } from './bff/http-headers';
import { robotsHandler, createSitemapHandler } from './bff/sitemap';
import { ROBOTS_PATH, SITEMAP_PATH } from './bff/sitemap-contract';
import { logger, requestLogger } from './telemetry/logging';
import { HEALTH_PATH, HEALTHY_BODY } from './shared/health';
import { nameCaller } from './telemetry/caller-trace';
import { exposeTraceParentToBrowser } from './telemetry/server-timing';
import { nameSpansByRoute } from './telemetry/span-route-name';
import { ENVIRONMENT } from './environments/environment';
import { CURATOR_API_PREFIX } from './curator/curator-api';
import { BFF_PREFIX } from './shared/bff-contract';
import { CONTENT_TYPES } from './shared/content-types';

const BROWSER_BUILD_FOLDER = '../browser';

const TRUST_PROXY_SETTING = 'trust proxy';

const STATIC_FILE_MAX_AGE = '1y';

const CACHE_CONTROL_HEADER = 'Cache-Control';

const NEVER_STORED = 'no-store';

const browserDistFolder = join(import.meta.dirname, BROWSER_BUILD_FOLDER);

export const STARTUP_FAILED_LOG = '[Server] Startup failed';

async function createApp(): Promise<Express> {
  assertRequiredBffSettings();

  const app = express();

  app.set(TRUST_PROXY_SETTING, 1);

  const angularApp = new AngularNodeAppEngine({
    allowedHosts: ENVIRONMENT.allowedHosts,
    trustProxyHeaders: Object.values(FORWARDED_HEADERS),
  });

  app.get(HEALTH_PATH, (_req, res) => {
    res.type(CONTENT_TYPES.plainText).send(HEALTHY_BODY);
  });

  app.use(nameSpansByRoute);

  app.use(exposeTraceParentToBrowser);

  app.use(requestLogger);

  const sessionReady = applySession(app, {
    isProduction: isProductionEnvironment(),
    logger,
  });

  app.use(nameCaller);

  app.use(BFF_PREFIX, buildBffRouter({ getOidcConfig, logger }));

  app.use(CURATOR_API_PREFIX, csrfForMutating, createCuratorProxy({ getOidcConfig, logger }));

  app.get(SITEMAP_PATH, createSitemapHandler({ logger }));

  app.get(ROBOTS_PATH, robotsHandler);

  app.use(
    express.static(browserDistFolder, {
      maxAge: STATIC_FILE_MAX_AGE,
      index: false,
      redirect: false,
    }),
  );

  app.use((req, res, next) => {
    if (req.session?.claims) {
      res.setHeader(CACHE_CONTROL_HEADER, NEVER_STORED);
    }

    angularApp
      .handle(req)
      .then((response) =>
        response ? writeResponseToNodeResponse(response, res) : next(),
      )
      .catch(next);
  });

  await sessionReady;
  return app;
}

const startApp = startOnceRetryingFailures(createApp);

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const app = await startApp();
  const port = requiredIntegerSetting(BFF_SETTING_KEYS.Port);
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }
    logger.info({ port }, `Node Express server listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(
  (req: IncomingMessage, res: ServerResponse, next?: (error?: unknown) => void) =>
    startApp()
      .then((app) => {
        app(req, res);
      })
      .catch((error: unknown) => {
        if (next) {
          next(error);
          return;
        }
        logger.error({ err: error }, STARTUP_FAILED_LOG);
        res.statusCode = HttpStatusCode.InternalServerError;
        res.end();
      }),
);
