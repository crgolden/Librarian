export const CSRF_HEADER = 'X-CSRF';

export const CSRF_HEADER_VALUE = '1';

export const COOKIE_HEADER = 'Cookie';

export const MISSING_CSRF_ERROR = `Missing ${CSRF_HEADER} header`;

export const BFF_SEGMENT = 'bff';

export const BFF_PREFIX = `/${BFF_SEGMENT}`;

const BFF_FIXED_ROUTES = {
  login: '/login',
  silentLogin: '/silent-login',
  callback: '/callback',
  user: '/user',
  logout: '/logout',
} as const;

export const BFF_ROUTES = {
  ...BFF_FIXED_ROUTES,
  avatar: (sub: string): string => `/avatar/${sub}`,
} as const;

export const BFF_PATHS = {
  login: `${BFF_PREFIX}${BFF_ROUTES.login}`,
  silentLogin: `${BFF_PREFIX}${BFF_ROUTES.silentLogin}`,
  callback: `${BFF_PREFIX}${BFF_ROUTES.callback}`,
  user: `${BFF_PREFIX}${BFF_ROUTES.user}`,
  logout: `${BFF_PREFIX}${BFF_ROUTES.logout}`,
  avatar: (sub: string): string => `${BFF_PREFIX}${BFF_ROUTES.avatar(sub)}`,
} as const;

export const BFF_USER_RELATIVE_PATH = `${BFF_SEGMENT}${BFF_ROUTES.user}`;

export const SID_QUERY_PARAMETER = 'sid';

export const OIDC_SCOPES = 'offline_access openid profile email curator';

export const IDENTITY_ROUTES = {
  avatar: (sub: string): string => `/avatar/${sub}`,
} as const;

export const RETURN_TO_PARAMETER = 'returnTo';

export function loginUrlReturningTo(returnTo: string): string {
  return `${BFF_PATHS.login}?${RETURN_TO_PARAMETER}=${encodeURIComponent(returnTo)}`;
}

export const CLAIM_TYPES = {
  logoutUrl: 'bff:logout_url',
  admin: 'curator.admin',
  sub: 'sub',
  name: 'name',
  email: 'email',
  picture: 'picture',
  sid: 'sid',
} as const;

export const ADMIN_CLAIM_VALUE = 'true';
