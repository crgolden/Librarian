export const ANGULAR_SSR_MARKERS = {
  serverContextAttribute: 'ng-server-context',
  dehydratedSelector: '[ngh], [jsaction]',
  bootstrapScript: /\/main-[A-Z0-9]+\.js$/,
} as const;
