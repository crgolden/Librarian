export const URL_SCHEMES = {
  https: 'https',
} as const;

export const UPSTREAM_ESCAPES = {
  collapsedScheme: 'http:/',
  backslashHost: '\\\\',
  parentPath: '../',
  inlineContent: 'data:text/html,',
} as const;
