import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, provideRouter, type Params } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { page } from 'vitest/browser';
import { newId, newText } from '@crgolden/modules/testing';
import { PSN_GENRE_TOKENS } from '../../e2e/psn-constants';
import e2eSettings from '../../e2e/e2e-settings.json';
import { APP_PATHS, ROUTE_DATA_KEYS } from '../app/app-paths';
import type { CatalogGamesResponse, GameSummaryResponse } from '../curator/curator.models';
import { resolveTestComponentResources } from '../test-setup-resources.browser';
import { CatalogComponent } from './catalog.component';

const NO_TITLES = 0;

const UNMEASURED_PX = 0;

function newGame(genre: string): GameSummaryResponse {
  return {
    game_id: newId(),
    canonical_title: newText(),
    franchise: null,
    genre,
    aaa_tier: null,
    cover_image_url: null,
    store_product_id: null,
    critical_score: null,
    oc_score: null,
    psn_rating: null,
    percent_completed: null,
    content_kind: null,
    price: null,
  };
}

function required(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`${selector} is not in the DOM, so it cannot be measured.`);
  }
  return element;
}

describe('The catalog grid in a real browser', () => {
  it('fits a raw genre token inside the narrowest card the grid can produce', async () => {
    const games = [newGame(PSN_GENRE_TOKENS.rolePlayingGames)];
    const catalog: CatalogGamesResponse = { games, total: games.length, excluded_owned: NO_TITLES };
    const queryParams: Params = {};
    await page.viewport(e2eSettings.viewports.xl.width, e2eSettings.viewports.xl.height);
    await TestBed.configureTestingModule({
      imports: [CatalogComponent],
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter([{ path: APP_PATHS.catalog, children: [] }]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: { [ROUTE_DATA_KEYS.catalog]: catalog, [ROUTE_DATA_KEYS.genres]: [] }, queryParams },
            queryParams: new BehaviorSubject<Params>(queryParams).asObservable(),
          },
        },
      ],
    }).compileComponents();
    await resolveTestComponentResources();

    const fixture = TestBed.createComponent(CatalogComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    await document.fonts.ready;

    const label = required('#catalog-genre-0');
    expect(label.getAttribute('data-genre')).toBe(PSN_GENRE_TOKENS.rolePlayingGames);
    const card = label.closest('li');
    expect(card, 'the genre label is not inside a card').not.toBeNull();
    const cardStyle = getComputedStyle(card as HTMLElement);
    const range = document.createRange();
    range.selectNodeContents(label);
    const rendered = range.getBoundingClientRect().width;
    const narrowestContent =
      e2eSettings.catalogGridMinimumTrackPx - Number.parseFloat(cardStyle.paddingLeft) - Number.parseFloat(cardStyle.paddingRight);
    expect(rendered, 'the token measured zero width, so the fit check would pass against nothing').toBeGreaterThan(UNMEASURED_PX);
    expect(rendered, 'the raw token spills out of its tile at the grid floor').toBeLessThanOrEqual(narrowestContent);
  });
});
