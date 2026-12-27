import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { page } from 'vitest/browser';
import axe from 'axe-core';
import { newId } from '@crgolden/modules/testing';
import { AXE_WCAG_AA_RUN } from '../../e2e/axe-constants';
import { COLOR_SCHEME_QUERIES } from '../../e2e/css-constants';
import e2eSettings from '../../e2e/e2e-settings.json';
import { AppComponent } from '../app/app.component';
import { APP_PATHS, APP_URLS, ROUTE_DATA_KEYS } from '../app/app-paths';
import { AuthService } from '../auth/auth.service';
import { BFF_USER_RELATIVE_PATH, CLAIM_TYPES } from '../shared/bff-contract';
import { resolveTestComponentResources } from '../test-setup-resources.browser';
import { HomeComponent } from './home.component';
import type { HomeSummary } from './home.resolver';

const NO_TITLES = 0;

function summarise(results: axe.Result[]): { id: string; targets: string[]; html: string[] }[] {
  return results.map((result) => ({
    id: result.id,
    targets: result.nodes.map((node) => node.target.flat().join(' ')),
    html: result.nodes.map((node) => node.html),
  }));
}

describe('Accessibility of the home page in the light scheme', () => {
  it('finds no WCAG A/AA violation in the light re-binding as well as the dark base', async () => {
    await page.viewport(e2eSettings.viewports.desktop.width, e2eSettings.viewports.desktop.height);
    const summary: HomeSummary = { libraryTotal: NO_TITLES, collectionCount: NO_TITLES, collectionEntries: NO_TITLES, linked: false };
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([{ path: APP_PATHS.home, component: HomeComponent, data: { [ROUTE_DATA_KEYS.summary]: summary } }]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    await resolveTestComponentResources();
    TestBed.inject(AuthService).refresh();
    TestBed.inject(HttpTestingController).expectOne(BFF_USER_RELATIVE_PATH).flush([{ type: CLAIM_TYPES.sub, value: newId() }]);
    const fixture = TestBed.createComponent(AppComponent);
    await TestBed.inject(Router).navigateByUrl(APP_URLS.home);
    fixture.detectChanges();
    await fixture.whenStable();
    await document.fonts.ready;
    expect(matchMedia(COLOR_SCHEME_QUERIES.light).matches, 'this project did not emulate the light scheme').toBe(true);

    const results = await axe.run(document, AXE_WCAG_AA_RUN);

    expect(summarise(results.violations), 'violations').toEqual([]);
    expect(summarise(results.incomplete), 'axe could not evaluate these, which is not the same as passing').toEqual([]);
  });
});
