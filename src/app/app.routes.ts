import { Routes } from '@angular/router';
import { APP_PATHS, APP_URLS, FOLLOW_LIST_KINDS, ROUTE_DATA_KEYS } from './app-paths';
import { authGuard } from './auth.guard';
import { adminGuard } from './admin.guard';
import { ownSubRedirectGuard } from '../profile/own-sub-redirect.guard';
import { followListResolver } from '../profile/follow-list.resolver';
import { profileResolver } from '../profile/profile.resolver';
import { profileSettingsResolver } from '../profile/profile-settings.resolver';
import { HomeComponent } from '../home/home.component';
import { homeSummaryResolver } from '../home/home.resolver';
import { psnStatusResolver } from '../psn/psn-status.resolver';
import { catalogGenresResolver, catalogResolver } from '../catalog/catalog.resolver';
import { catalogDetailResolver } from '../catalog/catalog-detail.resolver';
import { ownerCollectionsResolver, viewerCollectionsResolver } from '../collections/collections.resolver';
import { consolesResolver } from '../consoles/consoles.resolver';
import { publicCollectionResolver } from '../public-collection/public-collection.resolver';
import { libraryResolver } from '../library/library.resolver';
import { psPlusRotationResolver } from '../library/ps-plus/ps-plus.resolver';
import { latestEnrichmentRunResolver } from '../admin/admin-enrichment.resolver';
import { PAGE_TITLES, SITE_NAME } from '../shared/page-title';

const WHOLE_PATH = 'full';

export const routes: Routes = [
  { path: APP_PATHS.home, component: HomeComponent, resolve: { [ROUTE_DATA_KEYS.summary]: homeSummaryResolver }, title: SITE_NAME },
  {
    path: APP_PATHS.account,
    loadComponent: () => import('../psn/psn-settings.component').then((m) => m.PsnSettingsComponent),
    canActivate: [authGuard],
    resolve: { [ROUTE_DATA_KEYS.status]: psnStatusResolver },
    title: PAGE_TITLES.account,
  },
  { path: APP_PATHS.psn, redirectTo: APP_PATHS.account, pathMatch: WHOLE_PATH },
  {
    path: APP_PATHS.catalog,
    loadComponent: () => import('../catalog/catalog.component').then((m) => m.CatalogComponent),
    resolve: { [ROUTE_DATA_KEYS.catalog]: catalogResolver, [ROUTE_DATA_KEYS.genres]: catalogGenresResolver },
    title: PAGE_TITLES.catalog,
  },
  {
    path: APP_PATHS.catalogGame,
    loadComponent: () => import('../catalog/catalog-detail.component').then((m) => m.CatalogDetailComponent),
    resolve: { [ROUTE_DATA_KEYS.game]: catalogDetailResolver },
    title: PAGE_TITLES.game,
  },
  {
    path: APP_PATHS.collections,
    loadComponent: () => import('../collections/collections.component').then((m) => m.CollectionsComponent),
    canActivate: [authGuard],
    resolve: { [ROUTE_DATA_KEYS.collections]: ownerCollectionsResolver, [ROUTE_DATA_KEYS.genres]: catalogGenresResolver },
    title: PAGE_TITLES.collections,
  },
  {
    path: APP_PATHS.collectionDefinition,
    loadComponent: () => import('../collections/collections.component').then((m) => m.CollectionsComponent),
    canActivate: [authGuard],
    resolve: { [ROUTE_DATA_KEYS.collections]: ownerCollectionsResolver, [ROUTE_DATA_KEYS.genres]: catalogGenresResolver },
    title: PAGE_TITLES.collections,
  },
  {
    path: APP_PATHS.userCollections,
    loadComponent: () => import('../collections/collections.component').then((m) => m.CollectionsComponent),
    canActivate: [authGuard, ownSubRedirectGuard([APP_URLS.collections])],
    resolve: { [ROUTE_DATA_KEYS.collections]: viewerCollectionsResolver, [ROUTE_DATA_KEYS.genres]: catalogGenresResolver },
    title: PAGE_TITLES.collections,
  },
  {
    path: APP_PATHS.consoles,
    loadComponent: () => import('../consoles/consoles.component').then((m) => m.ConsolesComponent),
    canActivate: [authGuard],
    resolve: { [ROUTE_DATA_KEYS.consoles]: consolesResolver, [ROUTE_DATA_KEYS.genres]: catalogGenresResolver },
    title: PAGE_TITLES.consoles,
  },
  {
    path: APP_PATHS.sharedCollection,
    loadComponent: () =>
      import('../public-collection/public-collection.component').then((m) => m.PublicCollectionComponent),
    resolve: { [ROUTE_DATA_KEYS.collection]: publicCollectionResolver },
    title: PAGE_TITLES.sharedCollection,
  },
  {
    path: APP_PATHS.library,
    loadComponent: () => import('../library/library.component').then((m) => m.LibraryComponent),
    canActivate: [authGuard],
    resolve: { [ROUTE_DATA_KEYS.library]: libraryResolver },
    title: PAGE_TITLES.library,
  },
  {
    path: APP_PATHS.psPlus,
    loadComponent: () => import('../library/ps-plus/ps-plus.component').then((m) => m.PsPlusComponent),
    canActivate: [authGuard],
    resolve: { [ROUTE_DATA_KEYS.rotation]: psPlusRotationResolver },
    title: PAGE_TITLES.psPlus,
  },
  {
    path: APP_PATHS.userLibrary,
    loadComponent: () => import('../library/library.component').then((m) => m.LibraryComponent),
    canActivate: [authGuard, ownSubRedirectGuard([APP_URLS.library])],
    resolve: { [ROUTE_DATA_KEYS.library]: libraryResolver },
    title: PAGE_TITLES.library,
  },
  {
    path: APP_PATHS.profile,
    loadComponent: () => import('../profile/profile-view.component').then((m) => m.ProfileViewComponent),
    canActivate: [authGuard],
    resolve: { [ROUTE_DATA_KEYS.profile]: profileResolver },
    title: PAGE_TITLES.profile,
  },
  {
    path: APP_PATHS.profileFollowers,
    loadComponent: () => import('../profile/profile-followers.component').then((m) => m.ProfileFollowersComponent),
    canActivate: [authGuard],
    resolve: { [ROUTE_DATA_KEYS.followers]: followListResolver(FOLLOW_LIST_KINDS.followers) },
    title: PAGE_TITLES.followers,
  },
  {
    path: APP_PATHS.profileFollowing,
    loadComponent: () => import('../profile/profile-following.component').then((m) => m.ProfileFollowingComponent),
    canActivate: [authGuard],
    resolve: { [ROUTE_DATA_KEYS.following]: followListResolver(FOLLOW_LIST_KINDS.following) },
    title: PAGE_TITLES.following,
  },
  {
    path: APP_PATHS.profileSettings,
    loadComponent: () => import('../profile/profile-settings.component').then((m) => m.ProfileSettingsComponent),
    canActivate: [authGuard],
    resolve: { [ROUTE_DATA_KEYS.settings]: profileSettingsResolver },
    title: PAGE_TITLES.profileSettings,
  },
  {
    path: APP_PATHS.userProfile,
    loadComponent: () => import('../profile/profile-view.component').then((m) => m.ProfileViewComponent),
    canActivate: [authGuard, ownSubRedirectGuard([APP_URLS.profile])],
    resolve: { [ROUTE_DATA_KEYS.profile]: profileResolver },
    title: PAGE_TITLES.profile,
  },
  {
    path: APP_PATHS.userFollowers,
    loadComponent: () => import('../profile/profile-followers.component').then((m) => m.ProfileFollowersComponent),
    canActivate: [authGuard, ownSubRedirectGuard([APP_URLS.profile, FOLLOW_LIST_KINDS.followers])],
    resolve: { [ROUTE_DATA_KEYS.followers]: followListResolver(FOLLOW_LIST_KINDS.followers) },
    title: PAGE_TITLES.followers,
  },
  {
    path: APP_PATHS.userFollowing,
    loadComponent: () => import('../profile/profile-following.component').then((m) => m.ProfileFollowingComponent),
    canActivate: [authGuard, ownSubRedirectGuard([APP_URLS.profile, FOLLOW_LIST_KINDS.following])],
    resolve: { [ROUTE_DATA_KEYS.following]: followListResolver(FOLLOW_LIST_KINDS.following) },
    title: PAGE_TITLES.following,
  },
  {
    path: APP_PATHS.adminEnrichment,
    loadComponent: () => import('../admin/admin-enrichment.component').then((m) => m.AdminEnrichmentComponent),
    canActivate: [authGuard, adminGuard],
    resolve: { [ROUTE_DATA_KEYS.latestRun]: latestEnrichmentRunResolver },
    title: PAGE_TITLES.enrichmentRuns,
  },
  {
    path: APP_PATHS.faq,
    loadComponent: () => import('../faq/faq.component').then((m) => m.FaqComponent),
    title: PAGE_TITLES.faq,
  },
  {
    path: APP_PATHS.privacy,
    loadComponent: () => import('../privacy/privacy.component').then((m) => m.PrivacyComponent),
    title: PAGE_TITLES.privacy,
  },
  {
    path: APP_PATHS.notFound,
    loadComponent: () => import('../not-found/not-found.component').then((m) => m.NotFoundComponent),
    title: PAGE_TITLES.pageNotFound,
  },
];
