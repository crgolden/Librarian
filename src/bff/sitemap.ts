import { HttpStatusCode } from '@angular/common/http';
import type { Request, Response } from 'express';
import type { AppLogger } from '../telemetry/logging';
import { BFF_SETTING_KEYS, requiredUrlSetting } from './settings';
import { FORWARDED_HEADERS, HOP_BY_HOP_HEADERS } from './http-headers';
import { CURATOR_QUERY_PARAMS, CURATOR_ROUTES } from '../curator/curator-api';
import { APP_URLS, catalogGameUrl } from '../app/app-paths';
import { CONTENT_TYPES } from '../shared/content-types';
import { LOCAL_HOST } from '../shared/local-host';
import { PRIVATE_PREFIXES, ROBOTS_DISALLOW, ROBOTS_SITEMAP, SITEMAP_PATH } from './sitemap-contract';

export interface SitemapDependencies {
  logger: AppLogger;
}

export const SITEMAP_BUILD_FAILED_LOG = 'Failed to build the catalog sitemap';
export const SITEMAP_UNAVAILABLE_BODY = 'Sitemap generation failed';

export const PAGE_SIZE = 200;
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const CACHE_MAX_ORIGINS = 4;
export const STATIC_PATHS: readonly string[] = [APP_URLS.home, APP_URLS.catalog, APP_URLS.faq, APP_URLS.privacy];

const XML_ENTITIES = {
  ampersand: '&amp;',
  lessThan: '&lt;',
  greaterThan: '&gt;',
  quote: '&quot;',
  apostrophe: '&apos;',
} as const;

interface CatalogGame {
  game_id: string;
}

interface CatalogPage {
  games: CatalogGame[];
  total: number;
}

const cached = new Map<string, { xml: string; expiresAt: number }>();

export function resetSitemapCache(): void {
  cached.clear();
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', XML_ENTITIES.ampersand)
    .replaceAll('<', XML_ENTITIES.lessThan)
    .replaceAll('>', XML_ENTITIES.greaterThan)
    .replaceAll('"', XML_ENTITIES.quote)
    .replaceAll("'", XML_ENTITIES.apostrophe);
}

function requestOrigin(req: Request): string {
  const configured = process.env[BFF_SETTING_KEYS.PublicBaseUrl];
  if (configured) {
    return configured.replace(/\/$/, '');
  }

  const proto = req.get(FORWARDED_HEADERS.proto)?.split(',')[0]?.trim() ?? req.protocol;
  return `${proto}://${req.get(HOP_BY_HOP_HEADERS.host) ?? LOCAL_HOST}`;
}

async function fetchGameIds(base: string): Promise<string[]> {
  const ids: string[] = [];
  let offset = 0;

  for (;;) {
    const url = new URL(`${base}${CURATOR_ROUTES.catalogGames}`);
    url.searchParams.set(CURATOR_QUERY_PARAMS.limit, String(PAGE_SIZE));
    url.searchParams.set(CURATOR_QUERY_PARAMS.offset, String(offset));

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Curator catalog responded ${response.status}`);
    }

    const page = (await response.json()) as CatalogPage;
    for (const game of page.games) {
      ids.push(game.game_id);
    }

    offset += PAGE_SIZE;
    if (page.games.length === 0 || offset >= page.total) {
      return ids;
    }
  }
}

function buildXml(origin: string, gameIds: string[]): string {
  const locs = [
    ...STATIC_PATHS.map((path) => `${origin}${path}`),
    ...gameIds.map((id) => `${origin}${catalogGameUrl(encodeURIComponent(id))}`),
  ];

  const entries = locs.map((loc) => `  <url><loc>${escapeXml(loc)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

export function createSitemapHandler(
  deps: SitemapDependencies,
): (req: Request, res: Response) => Promise<void> {
  return (req, res) => sitemapHandler(req, res, deps);
}

async function sitemapHandler(
  req: Request,
  res: Response,
  { logger }: SitemapDependencies,
): Promise<void> {
  const base = requiredUrlSetting(BFF_SETTING_KEYS.CuratorApiAddress).toString().replace(/\/$/, '');

  const origin = requestOrigin(req);
  const entry = cached.get(origin);
  if (entry && entry.expiresAt > Date.now()) {
    res.status(HttpStatusCode.Ok).type(CONTENT_TYPES.xml).send(entry.xml);
    return;
  }

  try {
    const xml = buildXml(origin, await fetchGameIds(base));
    cached.set(origin, { xml, expiresAt: Date.now() + CACHE_TTL_MS });
    while (cached.size > CACHE_MAX_ORIGINS) {
      const oldest = cached.keys().next();
      if (oldest.done) {
        break;
      }

      cached.delete(oldest.value);
    }

    res.status(HttpStatusCode.Ok).type(CONTENT_TYPES.xml).send(xml);
  } catch (err) {
    logger.error({ err }, SITEMAP_BUILD_FAILED_LOG);
    if (entry) {
      res.status(HttpStatusCode.Ok).type(CONTENT_TYPES.xml).send(entry.xml);
      return;
    }
    res.status(HttpStatusCode.BadGateway).type(CONTENT_TYPES.plainText).send(SITEMAP_UNAVAILABLE_BODY);
  }
}

export function robotsHandler(req: Request, res: Response): void {
  const origin = requestOrigin(req);
  const disallow = PRIVATE_PREFIXES.map((prefix) => `${ROBOTS_DISALLOW}${prefix}`).join('\n');
  res
    .status(HttpStatusCode.Ok)
    .type(CONTENT_TYPES.plainText)
    .send(`User-agent: *\nAllow: /\n${disallow}\n${ROBOTS_SITEMAP}${origin}${SITEMAP_PATH}\n`);
}
