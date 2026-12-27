import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter, type Data } from '@angular/router';
import { page } from 'vitest/browser';
import axe from 'axe-core';
import { newId } from '@crgolden/modules/testing';
import { AXE_WCAG_AA_RUN } from '../../e2e/axe-constants';
import e2eSettings from '../../e2e/e2e-settings.json';
import { AdminEnrichmentComponent } from '../admin/admin-enrichment.component';
import type { ResolvedEnrichmentRun } from '../admin/admin-enrichment.resolver';
import { AuthService, type Session } from '../auth/auth.service';
import { CatalogComponent } from '../catalog/catalog.component';
import { CollectionsComponent } from '../collections/collections.component';
import { COLLECTIONS_MODES, type ResolvedCollections } from '../collections/collections.resolver';
import { ConsolesComponent } from '../consoles/consoles.component';
import type { ConsolesPageData } from '../consoles/consoles.resolver';
import type { CatalogGamesResponse } from '../curator/curator.models';
import { FaqComponent } from '../faq/faq.component';
import { HomeComponent } from '../home/home.component';
import type { HomeSummary } from '../home/home.resolver';
import { LibraryComponent } from '../library/library.component';
import type { ResolvedLibrary } from '../library/library.resolver';
import { PrivacyComponent } from '../privacy/privacy.component';
import { ProfileViewComponent } from '../profile/profile-view.component';
import type { ResolvedProfile } from '../profile/profile.resolver';
import { PsnSettingsComponent } from '../psn/psn-settings.component';
import type { ResolvedPsnStatus } from '../psn/psn-status.resolver';
import { ADMIN_CLAIM_VALUE, BFF_USER_RELATIVE_PATH, CLAIM_TYPES } from '../shared/bff-contract';
import { RESOLVED_STATUSES } from '../shared/resolved-status';
import { resolveTestComponentResources } from '../test-setup-resources.browser';
import { AppComponent } from './app.component';
import { APP_PATHS, APP_URLS, ROUTE_DATA_KEYS } from './app-paths';

const NO_TITLES = 0;

const NO_FOLLOWERS = 0;

interface PageUnderScan {
  path: string;
  url: string;
  component: Type<unknown>;
  data: Data;
}

const OWN_SUB = newId();

const MEMBER: Session = [{ type: CLAIM_TYPES.sub, value: OWN_SUB }];
const ADMIN: Session = [...MEMBER, { type: CLAIM_TYPES.admin, value: ADMIN_CLAIM_VALUE }];

const HOME: PageUnderScan = {
  path: APP_PATHS.home,
  url: APP_URLS.home,
  component: HomeComponent,
  data: { [ROUTE_DATA_KEYS.summary]: { libraryTotal: NO_TITLES, collectionCount: NO_TITLES, collectionEntries: NO_TITLES, linked: false } satisfies HomeSummary },
};
const CATALOG: PageUnderScan = {
  path: APP_PATHS.catalog,
  url: APP_URLS.catalog,
  component: CatalogComponent,
  data: { [ROUTE_DATA_KEYS.catalog]: { games: [], total: NO_TITLES, excluded_owned: NO_TITLES } satisfies CatalogGamesResponse, [ROUTE_DATA_KEYS.genres]: [] },
};
const FAQ: PageUnderScan = { path: APP_PATHS.faq, url: APP_URLS.faq, component: FaqComponent, data: {} };
const PRIVACY: PageUnderScan = { path: APP_PATHS.privacy, url: APP_URLS.privacy, component: PrivacyComponent, data: {} };

const MEMBER_PAGES: PageUnderScan[] = [
  HOME,
  CATALOG,
  {
    path: APP_PATHS.library,
    url: APP_URLS.library,
    component: LibraryComponent,
    data: {
      [ROUTE_DATA_KEYS.library]: {
        status: RESOLVED_STATUSES.ok,
        games: [],
        total: NO_TITLES,
        genres: [],
        schedule: null,
        trophyProgress: null,
        hiddenCount: NO_TITLES,
        psPlus: null,
      } satisfies ResolvedLibrary,
    },
  },
  {
    path: APP_PATHS.collections,
    url: APP_URLS.collections,
    component: CollectionsComponent,
    data: {
      [ROUTE_DATA_KEYS.collections]: { mode: COLLECTIONS_MODES.list, definitions: [], consoles: [] } satisfies ResolvedCollections,
      [ROUTE_DATA_KEYS.genres]: [],
    },
  },
  {
    path: APP_PATHS.profile,
    url: APP_URLS.profile,
    component: ProfileViewComponent,
    data: {
      [ROUTE_DATA_KEYS.profile]: {
        status: RESOLVED_STATUSES.ok,
        viewerPreferences: null,
        profile: {
          sub: OWN_SUB,
          psn_account_id: null,
          is_public: false,
          viewer_is_owner: true,
          viewer_is_following: false,
          follower_count: NO_FOLLOWERS,
          following_count: NO_FOLLOWERS,
          library_visible: true,
          collections_visible: true,
          trophies: null,
          identity: null,
          created_at: null,
          library_count: NO_TITLES,
          collections_count: NO_TITLES,
          trophies_hidden_by_owner_setting: false,
          profile_links: [],
        },
      } satisfies ResolvedProfile,
    },
  },
  {
    path: APP_PATHS.account,
    url: APP_URLS.account,
    component: PsnSettingsComponent,
    data: {
      [ROUTE_DATA_KEYS.status]: {
        status: { sub: OWN_SUB, email: null, linked: false, psn: null },
        enrichmentKeys: {
          rawg_configured: false,
          opencritic_configured: false,
          rawg_added_at: null,
          opencritic_added_at: null,
          rawg_key_rejected_at: null,
          opencritic_key_rejected_at: null,
        },
        schedule: null,
        preferences: null,
        trophySummary: null,
        identity: null,
        friendRequests: null,
        presence: null,
        devices: null,
        consoles: [],
      } satisfies ResolvedPsnStatus,
    },
  },
  {
    path: APP_PATHS.consoles,
    url: APP_URLS.consoles,
    component: ConsolesComponent,
    data: { [ROUTE_DATA_KEYS.consoles]: { consoles: [], devices: [] } satisfies ConsolesPageData, [ROUTE_DATA_KEYS.genres]: [] },
  },
];

const ADMIN_PAGE: PageUnderScan = {
  path: APP_PATHS.adminEnrichment,
  url: APP_URLS.adminEnrichment,
  component: AdminEnrichmentComponent,
  data: { [ROUTE_DATA_KEYS.latestRun]: { status: RESOLVED_STATUSES.none } satisfies ResolvedEnrichmentRun },
};

async function renderPage(pageUnderScan: PageUnderScan, session: Session | null): Promise<void> {
  await page.viewport(e2eSettings.viewports.desktop.width, e2eSettings.viewports.desktop.height);
  await TestBed.configureTestingModule({
    imports: [AppComponent],
    providers: [
      provideRouter([{ path: pageUnderScan.path, component: pageUnderScan.component, data: pageUnderScan.data }]),
      provideHttpClient(withXhr()),
      provideHttpClientTesting(),
    ],
  }).compileComponents();
  await resolveTestComponentResources();
  TestBed.inject(AuthService).refresh();
  TestBed.inject(HttpTestingController).expectOne(BFF_USER_RELATIVE_PATH).flush(session);
  const fixture = TestBed.createComponent(AppComponent);
  await TestBed.inject(Router).navigateByUrl(pageUnderScan.url);
  fixture.detectChanges();
  await fixture.whenStable();
  await document.fonts.ready;
}

function summarise(results: axe.Result[]): { id: string; targets: string[]; html: string[] }[] {
  return results.map((result) => ({
    id: result.id,
    targets: result.nodes.map((node) => node.target.flat().join(' ')),
    html: result.nodes.map((node) => node.html),
  }));
}

async function scan(): Promise<axe.AxeResults> {
  return axe.run(document, AXE_WCAG_AA_RUN);
}

describe('Accessibility of each page for a signed-in member', () => {
  it.each(MEMBER_PAGES)('finds no WCAG A/AA violation on $url', async (pageUnderScan) => {
    await renderPage(pageUnderScan, MEMBER);

    const results = await scan();

    expect(summarise(results.violations), 'violations').toEqual([]);
    expect(summarise(results.incomplete), 'axe could not evaluate these, which is not the same as passing').toEqual([]);
  });

  it('finds no WCAG A/AA violation on enrichment runs for an administrator', async () => {
    await renderPage(ADMIN_PAGE, ADMIN);
    await expect
      .poll(() => document.querySelector('#enrichment-no-run') !== null, { message: 'the page never rendered, so an error scans as clean' })
      .toBe(true);

    const results = await scan();

    expect(summarise(results.violations), 'violations').toEqual([]);
    expect(summarise(results.incomplete), 'axe could not evaluate these, which is not the same as passing').toEqual([]);
  });
});

describe('Accessibility of each page for a visitor', () => {
  it.each([HOME, CATALOG, FAQ, PRIVACY])('finds no WCAG A/AA violation on $url', async (pageUnderScan) => {
    await renderPage(pageUnderScan, null);

    const results = await scan();

    expect(summarise(results.violations), 'violations').toEqual([]);
    expect(summarise(results.incomplete), 'axe could not evaluate these, which is not the same as passing').toEqual([]);
  });
});
