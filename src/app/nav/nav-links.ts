import { APP_URLS } from '../app-paths';
import { NAV_LABELS, PAGE_TITLES } from '../../shared/page-title';

export const NAV_ICONS = {
  help: 'lucideCircleHelp',
  person: 'lucideCircleUser',
  folder: 'lucideFolderOpen',
  drive: 'lucideHardDrive',
  house: 'lucideHouse',
  grid: 'lucideLayoutGrid',
  library: 'lucideLibraryBig',
  settings: 'lucideSettings',
  shield: 'lucideShield',
  sparkles: 'lucideSparkles',
} as const;

export type NavIcon = (typeof NAV_ICONS)[keyof typeof NAV_ICONS];

export interface NavLink {
  path: string;
  label: string;
  icon: NavIcon;
  exact?: boolean;
  reachableWithoutSigningIn?: boolean;
  tab?: boolean;
  adminOnly?: boolean;
}

export const PRIMARY_NAV_LINKS: NavLink[] = [
  { path: APP_URLS.home, label: NAV_LABELS.home, icon: NAV_ICONS.house, exact: true, reachableWithoutSigningIn: true, tab: true },
  { path: APP_URLS.catalog, label: PAGE_TITLES.catalog, icon: NAV_ICONS.grid, reachableWithoutSigningIn: true, tab: true },
  { path: APP_URLS.library, label: PAGE_TITLES.library, icon: NAV_ICONS.library, tab: true },
  { path: APP_URLS.collections, label: PAGE_TITLES.collections, icon: NAV_ICONS.folder, tab: true },
  { path: APP_URLS.profile, label: PAGE_TITLES.profile, icon: NAV_ICONS.person },
  { path: APP_URLS.account, label: PAGE_TITLES.account, icon: NAV_ICONS.settings },
  { path: APP_URLS.consoles, label: PAGE_TITLES.consoles, icon: NAV_ICONS.drive },
  { path: APP_URLS.adminEnrichment, label: PAGE_TITLES.enrichmentRuns, icon: NAV_ICONS.sparkles, adminOnly: true },
  { path: APP_URLS.faq, label: PAGE_TITLES.faq, icon: NAV_ICONS.help, reachableWithoutSigningIn: true },
  { path: APP_URLS.privacy, label: NAV_LABELS.privacy, icon: NAV_ICONS.shield, reachableWithoutSigningIn: true },
];

export const ANONYMOUS_NAV_LINKS: NavLink[] = PRIMARY_NAV_LINKS.filter(
  (link) => link.reachableWithoutSigningIn === true,
);
