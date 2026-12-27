const ROOT_URL = '/';
const ACCOUNT = 'account';
const PSN = 'psn';
const CATALOG = 'catalog';
const COLLECTIONS = 'collections';
const DEFINITION = 'd';
const CONSOLES = 'consoles';
const SHARED_COLLECTION = 'c';
const LIBRARY = 'library';
const PS_PLUS = 'ps-plus';
const PROFILE = 'profile';
const SETTINGS = 'settings';
const USER = 'u';
const ADMIN = 'admin';
const ENRICHMENT = 'enrichment';
const FAQ = 'faq';
const PRIVACY = 'privacy';

export const ROUTE_PARAMS = {
  gameId: 'gameId',
  definitionId: 'definitionId',
  sub: 'sub',
  slug: 'slug',
} as const;

export const ROUTE_DATA_KEYS = {
  summary: 'summary',
  status: 'status',
  catalog: 'catalog',
  genres: 'genres',
  game: 'game',
  collections: 'collections',
  consoles: 'consoles',
  collection: 'collection',
  library: 'library',
  rotation: 'rotation',
  profile: 'profile',
  followers: 'followers',
  following: 'following',
  settings: 'settings',
  latestRun: 'latestRun',
} as const;

export const ACCOUNT_ANCHORS = {
  trophies: 'pref-trophies',
} as const;

export const FOLLOW_LIST_KINDS = {
  followers: 'followers',
  following: 'following',
} as const;

export type FollowListKind = (typeof FOLLOW_LIST_KINDS)[keyof typeof FOLLOW_LIST_KINDS];

export const APP_PATHS = {
  home: ROOT_URL.slice(1),
  account: ACCOUNT,
  psn: PSN,
  catalog: CATALOG,
  catalogGame: `${CATALOG}/:${ROUTE_PARAMS.gameId}`,
  collections: COLLECTIONS,
  collectionDefinition: `${COLLECTIONS}/${DEFINITION}/:${ROUTE_PARAMS.definitionId}`,
  userCollections: `${COLLECTIONS}/:${ROUTE_PARAMS.sub}`,
  consoles: CONSOLES,
  sharedCollection: `${SHARED_COLLECTION}/:${ROUTE_PARAMS.slug}`,
  library: LIBRARY,
  psPlus: `${LIBRARY}/${PS_PLUS}`,
  userLibrary: `${LIBRARY}/:${ROUTE_PARAMS.sub}`,
  profile: PROFILE,
  profileFollowers: `${PROFILE}/${FOLLOW_LIST_KINDS.followers}`,
  profileFollowing: `${PROFILE}/${FOLLOW_LIST_KINDS.following}`,
  profileSettings: `${PROFILE}/${SETTINGS}`,
  userProfile: `${USER}/:${ROUTE_PARAMS.sub}`,
  userFollowers: `${USER}/:${ROUTE_PARAMS.sub}/${FOLLOW_LIST_KINDS.followers}`,
  userFollowing: `${USER}/:${ROUTE_PARAMS.sub}/${FOLLOW_LIST_KINDS.following}`,
  adminEnrichment: `${ADMIN}/${ENRICHMENT}`,
  faq: FAQ,
  privacy: PRIVACY,
  notFound: '**',
} as const;

export const APP_URLS = {
  home: ROOT_URL,
  account: `/${APP_PATHS.account}`,
  psn: `/${APP_PATHS.psn}`,
  catalog: `/${APP_PATHS.catalog}`,
  collections: `/${APP_PATHS.collections}`,
  collectionDefinitions: `/${COLLECTIONS}/${DEFINITION}`,
  consoles: `/${APP_PATHS.consoles}`,
  sharedCollections: `/${SHARED_COLLECTION}`,
  library: `/${APP_PATHS.library}`,
  psPlus: `/${APP_PATHS.psPlus}`,
  profile: `/${APP_PATHS.profile}`,
  profileFollowers: `/${APP_PATHS.profileFollowers}`,
  profileFollowing: `/${APP_PATHS.profileFollowing}`,
  profileSettings: `/${APP_PATHS.profileSettings}`,
  users: `/${USER}`,
  admin: `/${ADMIN}`,
  adminEnrichment: `/${APP_PATHS.adminEnrichment}`,
  faq: `/${APP_PATHS.faq}`,
  privacy: `/${APP_PATHS.privacy}`,
} as const;

export function catalogGameUrl(gameId: string): string {
  return `${APP_URLS.catalog}/${gameId}`;
}

export function collectionDefinitionUrl(definitionId: string): string {
  return `${APP_URLS.collectionDefinitions}/${definitionId}`;
}

export function userCollectionsUrl(sub: string): string {
  return `${APP_URLS.collections}/${sub}`;
}

export function sharedCollectionUrl(slug: string): string {
  return `${APP_URLS.sharedCollections}/${slug}`;
}

export function userLibraryUrl(sub: string): string {
  return `${APP_URLS.library}/${sub}`;
}

export function userProfileUrl(sub: string): string {
  return `${APP_URLS.users}/${sub}`;
}

export function userFollowListUrl(sub: string, kind: FollowListKind): string {
  return `${userProfileUrl(sub)}/${kind}`;
}
