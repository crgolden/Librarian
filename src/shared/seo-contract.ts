export const META_NAMES = {
  description: 'description',
  robots: 'robots',
} as const;

export const META_PROPERTIES = {
  ogTitle: 'og:title',
  ogDescription: 'og:description',
  ogType: 'og:type',
} as const;

export const OG_TYPES = {
  article: 'article',
} as const;

export const ROBOTS_DIRECTIVES = {
  noIndex: 'noindex',
  noIndexNoFollow: 'noindex, nofollow',
} as const;
