import { BFF_PREFIX } from '../shared/bff-contract';
import { APP_URLS } from '../app/app-paths';

export const SITEMAP_PATH = '/sitemap.xml';
export const ROBOTS_PATH = '/robots.txt';
export const ROBOTS_DISALLOW = 'Disallow: ';
export const ROBOTS_SITEMAP = 'Sitemap: ';

export const PRIVATE_PREFIXES: readonly string[] = [
  APP_URLS.account,
  APP_URLS.psn,
  `${BFF_PREFIX}/`,
  APP_URLS.collections,
  APP_URLS.consoles,
  APP_URLS.library,
  APP_URLS.profile,
  `${APP_URLS.users}/`,
  APP_URLS.admin,
  `${APP_URLS.sharedCollections}/`,
];
