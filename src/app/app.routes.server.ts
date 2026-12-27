import { RenderMode, ServerRoute } from '@angular/ssr';
import { APP_PATHS } from './app-paths';

export const serverRoutes: ServerRoute[] = [
  { path: APP_PATHS.home, renderMode: RenderMode.Server },
  { path: APP_PATHS.account, renderMode: RenderMode.Client },
  { path: APP_PATHS.psn, renderMode: RenderMode.Client },
  { path: APP_PATHS.catalog, renderMode: RenderMode.Server },
  { path: APP_PATHS.catalogGame, renderMode: RenderMode.Server },
  { path: APP_PATHS.collections, renderMode: RenderMode.Client },
  { path: APP_PATHS.collectionDefinition, renderMode: RenderMode.Client },
  { path: APP_PATHS.userCollections, renderMode: RenderMode.Client },
  { path: APP_PATHS.consoles, renderMode: RenderMode.Client },
  { path: APP_PATHS.sharedCollection, renderMode: RenderMode.Client },
  { path: APP_PATHS.library, renderMode: RenderMode.Client },
  { path: APP_PATHS.psPlus, renderMode: RenderMode.Client },
  { path: APP_PATHS.userLibrary, renderMode: RenderMode.Client },
  { path: APP_PATHS.profile, renderMode: RenderMode.Client },
  { path: APP_PATHS.profileFollowers, renderMode: RenderMode.Client },
  { path: APP_PATHS.profileFollowing, renderMode: RenderMode.Client },
  { path: APP_PATHS.profileSettings, renderMode: RenderMode.Client },
  { path: APP_PATHS.userProfile, renderMode: RenderMode.Client },
  { path: APP_PATHS.userFollowers, renderMode: RenderMode.Client },
  { path: APP_PATHS.userFollowing, renderMode: RenderMode.Client },
  { path: APP_PATHS.adminEnrichment, renderMode: RenderMode.Client },
  { path: APP_PATHS.faq, renderMode: RenderMode.Server },
  { path: APP_PATHS.privacy, renderMode: RenderMode.Server },
  { path: APP_PATHS.notFound, renderMode: RenderMode.Server },
];
