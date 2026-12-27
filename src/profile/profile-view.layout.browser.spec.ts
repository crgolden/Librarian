import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { page } from 'vitest/browser';
import { newId } from '@crgolden/modules/testing';
import e2eSettings from '../../e2e/e2e-settings.json';
import { AppComponent } from '../app/app.component';
import { APP_PATHS, APP_URLS, ROUTE_DATA_KEYS } from '../app/app-paths';
import { AuthService } from '../auth/auth.service';
import type { PublicProfileResponse } from '../curator/curator.models';
import { BFF_USER_RELATIVE_PATH, CLAIM_TYPES } from '../shared/bff-contract';
import { RESOLVED_STATUSES } from '../shared/resolved-status';
import { resolveTestComponentResources } from '../test-setup-resources.browser';
import { ProfileViewComponent } from './profile-view.component';
import type { ResolvedProfile } from './profile.resolver';

const NO_FOLLOWERS = 0;

const NO_TITLES = 0;

const UNMEASURED_PX = 0;

const SUB_PIXEL_ROUNDING_TOLERANCE_PX = 1;

function ownProfile(): ResolvedProfile {
  const profile: PublicProfileResponse = {
    sub: newId(),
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
  };
  return { status: RESOLVED_STATUSES.ok, profile, viewerPreferences: null };
}

async function renderProfileInShell(width: number, height: number): Promise<void> {
  await page.viewport(width, height);
  await TestBed.configureTestingModule({
    imports: [AppComponent],
    providers: [
      provideRouter([{ path: APP_PATHS.profile, component: ProfileViewComponent, data: { [ROUTE_DATA_KEYS.profile]: ownProfile() } }]),
      provideHttpClient(withXhr()),
      provideHttpClientTesting(),
    ],
  }).compileComponents();
  await resolveTestComponentResources();
  TestBed.inject(AuthService).refresh();
  TestBed.inject(HttpTestingController).expectOne(BFF_USER_RELATIVE_PATH).flush([{ type: CLAIM_TYPES.sub, value: newId() }]);
  const fixture = TestBed.createComponent(AppComponent);
  await TestBed.inject(Router).navigateByUrl(APP_URLS.profile);
  fixture.detectChanges();
  await fixture.whenStable();
  await document.fonts.ready;
}

function required(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`${selector} is not in the DOM, so it cannot be measured.`);
  }
  return element;
}

function tokenPx(token: string): number {
  const probe = document.createElement('div');
  probe.style.width = `var(${token})`;
  document.body.appendChild(probe);
  const width = probe.getBoundingClientRect().width;
  probe.remove();
  return width;
}

describe('The profile page in the app shell', () => {
  it('holds the data measure that the library holds', async () => {
    await renderProfileInShell(e2eSettings.viewports.desktop.width, e2eSettings.viewports.desktop.height);

    const dataMeasure = tokenPx('--container-data');
    expect(dataMeasure).toBeGreaterThan(UNMEASURED_PX);
    expect(Math.abs(required('#profile-view').getBoundingClientRect().width - dataMeasure)).toBeLessThanOrEqual(SUB_PIXEL_ROUNDING_TOLERANCE_PX);
  });

  it.each(e2eSettings.layout.profileStatGridTracks)(
    'resolves the stat grid to $expectedTracks track(s) at $width px with no media query',
    async ({ width, expectedTracks }) => {
      await renderProfileInShell(width, e2eSettings.viewports.xl.height);

      expect(getComputedStyle(required('#profile-stat-grid')).gridTemplateColumns.split(' ')).toHaveLength(expectedTracks);
    },
  );
});
