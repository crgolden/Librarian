import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CURATOR_API } from '../curator/curator-api';
import { ActivatedRoute, Router, convertToParamMap, provideRouter, type Params } from '@angular/router';
import { AppComponent } from '../app/app.component';
import { AuthService } from '../auth/auth.service';
import { BFF_USER_RELATIVE_PATH, CLAIM_TYPES } from '../shared/bff-contract';
import { BehaviorSubject } from 'rxjs';
import { page, userEvent } from 'vitest/browser';
import { LARGEST_PERCENT, lowercaseToken, newDisplayName, newId, newPositiveBelow, newText } from '@crgolden/modules/testing';
import { CSS_VALUES } from '../../e2e/css-constants';
import { PSN_GENRE_TOKENS, PSN_STAR_RATINGS } from '../../e2e/psn-constants';
import e2eSettings from '../../e2e/e2e-settings.json';
import { APP_PATHS, APP_URLS, ROUTE_DATA_KEYS } from '../app/app-paths';
import {
  CONSOLE_PLATFORMS,
  LIBRARY_ENTRY_SOURCES,
  LIBRARY_SORT_FIELDS,
  TROPHY_MATCHES,
  type LibraryGameResponse,
  type ManualCandidatesResponse,
  type StoreSearchResultResponse,
} from '../curator/curator.models';
import { RESOLVED_STATUSES } from '../shared/resolved-status';
import { resolveTestComponentResources } from '../test-setup-resources.browser';
import { LibraryComponent } from './library.component';
import { libraryHeaderId, librarySortArrowId, librarySortId } from './library-ids';
import { LIBRARY_PAGE_SIZE, LIBRARY_QUERY_PARAMS } from './library.query';
import type { ResolvedLibrary } from './library.resolver';

const NO_TITLES = 0;

const SINGLE_TITLE = 1;

const UNMEASURED_PX = 0;

const SINGLE_LINE = 1;

const SUB_PIXEL_ROUNDING_TOLERANCE_PX = 1;

const NO_OVERFLOW_PX = 0;

function newRow(title: string = newText()): LibraryGameResponse {
  return {
    game_id: newId(),
    title,
    genre: newText(),
    rawg_rating: null,
    opencritic_rating: null,
    psn_rating: null,
    psn_product_id: null,
    rawg_enriched: false,
    opencritic_enriched: false,
    percent_completed: null,
    source: LIBRARY_ENTRY_SOURCES.psn,
    cover_image_url: null,
    platforms: [],
    trophy_match: TROPHY_MATCHES.notAttempted,
  };
}

function newLongTitle(): string {
  return Array.from({ length: e2eSettings.layout.longTitleWordPairs }, newDisplayName).join(' ');
}

function widestRow(title: string): LibraryGameResponse {
  return {
    ...newRow(title),
    genre: PSN_GENRE_TOKENS.rolePlayingGames,
    rawg_rating: LARGEST_PERCENT,
    opencritic_rating: LARGEST_PERCENT,
    psn_rating: PSN_STAR_RATINGS.largestTwoDecimalValue,
    platforms: [CONSOLE_PLATFORMS.ps3, CONSOLE_PLATFORMS.ps4, CONSOLE_PLATFORMS.ps5],
    rawg_enriched: true,
    opencritic_enriched: true,
  };
}

function resolvedLibrary(games: LibraryGameResponse[], extras: Partial<{ total: number; hiddenCount: number }> = {}): ResolvedLibrary {
  return {
    status: RESOLVED_STATUSES.ok,
    games,
    total: extras.total ?? games.length,
    genres: [...new Set(games.map((game) => game.genre).filter((genre): genre is string => genre !== null))],
    schedule: null,
    trophyProgress: null,
    hiddenCount: extras.hiddenCount ?? NO_TITLES,
    psPlus: null,
  };
}

async function renderLibrary(
  resolved: ResolvedLibrary,
  viewport: { width: number; height: number },
  queryParams: Params = {},
): Promise<ComponentFixture<LibraryComponent>> {
  await page.viewport(viewport.width, viewport.height);
  await TestBed.configureTestingModule({
    imports: [LibraryComponent],
    providers: [
      provideHttpClient(withXhr()),
      provideHttpClientTesting(),
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: { paramMap: convertToParamMap({}), data: { [ROUTE_DATA_KEYS.library]: resolved }, queryParams },
          queryParams: new BehaviorSubject<Params>(queryParams).asObservable(),
        },
      },
    ],
  }).compileComponents();
  await resolveTestComponentResources();
  const fixture = TestBed.createComponent(LibraryComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  await document.fonts.ready;
  return fixture;
}

function tokenPx(token: string): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token));
}

function brokeOntoASecondLine(header: { lines: number; drop: number }): boolean {
  return header.lines > SINGLE_LINE || header.drop > e2eSettings.library.tolerancesPx.sameLineTop;
}

function clearTheGenreCap(): void {
  for (const cell of document.querySelectorAll<HTMLElement>('[id^="library-genre-"]')) {
    cell.style.maxWidth = CSS_VALUES.none;
  }
}

function moreThanOnePage(): number {
  return LIBRARY_PAGE_SIZE + newPositiveBelow(LIBRARY_PAGE_SIZE);
}

function required(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`${selector} is not in the DOM, so it cannot be measured.`);
  }
  return element;
}

function ownHeight(selector: string): number {
  const range = document.createRange();
  range.selectNodeContents(required(selector));
  return range.getBoundingClientRect().height;
}

function newStoreHit(): StoreSearchResultResponse {
  return {
    id: newId(),
    kind: null,
    game_id: null,
    default_product_id: newId(),
    name: newText(),
    platforms: [CONSOLE_PLATFORMS.ps5],
    cover_image_url: null,
    classification: null,
    price: null,
    discounted_price: null,
    is_free: null,
  };
}

async function openTheStoreMatchDialog(viewport: { width: number; height: number }, hitCount: number): Promise<DOMRect> {
  await renderLibrary(resolvedLibrary([]), viewport);
  await userEvent.click(required('#library-add-manual-toggle'));
  await userEvent.fill(required('#library-manual-search'), newText());
  await userEvent.click(required('#library-manual-search-submit'));
  const candidates: ManualCandidatesResponse = {
    catalog: [],
    store: Array.from({ length: hitCount }, newStoreHit),
    already_owned: NO_TITLES,
    store_consulted: true,
    store_unavailable: null,
  };
  TestBed.inject(HttpTestingController)
    .expectOne((request) => request.url.includes(CURATOR_API.libraryManualCandidates))
    .flush(candidates);
  await expect.poll(() => required('#library-store-match').checkVisibility()).toBe(true);
  await expect.poll(() => document.querySelectorAll('[id^="library-store-candidate-name-"]')).toHaveLength(hitCount);
  return required('#library-store-match').getBoundingClientRect();
}

describe('The library page in the app shell', () => {
  it('holds the data measure that the profile holds', async () => {
    await page.viewport(e2eSettings.viewports.desktop.width, e2eSettings.viewports.desktop.height);
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([{ path: APP_PATHS.library, component: LibraryComponent, data: { [ROUTE_DATA_KEYS.library]: resolvedLibrary([]) } }]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    await resolveTestComponentResources();
    TestBed.inject(AuthService).refresh();
    TestBed.inject(HttpTestingController).expectOne(BFF_USER_RELATIVE_PATH).flush([{ type: CLAIM_TYPES.sub, value: newId() }]);
    const fixture = TestBed.createComponent(AppComponent);

    await TestBed.inject(Router).navigateByUrl(APP_URLS.library);
    fixture.detectChanges();
    await fixture.whenStable();

    const dataMeasure = tokenPx('--container-data');
    expect(dataMeasure).toBeGreaterThan(UNMEASURED_PX);
    expect(Math.abs(required('#library-page').getBoundingClientRect().width - dataMeasure)).toBeLessThanOrEqual(SUB_PIXEL_ROUNDING_TOLERANCE_PX);
  });
});

describe('The Store-match dialog in a real browser', () => {
  it('takes the page’s ink, not the browser’s dialog default', async () => {
    await renderLibrary(resolvedLibrary([]), e2eSettings.viewports.xl);

    expect(getComputedStyle(required('#library-store-match')).color, 'the UA stylesheet colours a dialog CanvasText').toBe(
      getComputedStyle(document.body).color,
    );
  });

  it('is centred and holds the narrow measure on a wide screen', async () => {
    const box = await openTheStoreMatchDialog(e2eSettings.viewports.desktop, e2eSettings.library.shortProposalStoreHitCount);

    const narrowMeasure = tokenPx('--container-narrow');
    expect(narrowMeasure).toBeGreaterThan(UNMEASURED_PX);
    expect(Math.abs(box.left - (document.documentElement.clientWidth - box.right))).toBeLessThanOrEqual(e2eSettings.library.tolerancesPx.dialogCentring);
    expect(box.top).toBeGreaterThan(UNMEASURED_PX);
    expect(Math.abs(box.width - narrowMeasure), 'without its own measure the dialog sizes to its candidates').toBeLessThanOrEqual(
      e2eSettings.library.tolerancesPx.dialogMeasure,
    );
  });

  it('keeps a gutter on both sides of a phone screen', async () => {
    const box = await openTheStoreMatchDialog(e2eSettings.viewports.mobile, e2eSettings.library.shortProposalStoreHitCount);

    const rightGap = document.documentElement.clientWidth - box.right;
    expect(box.left, 'at the narrow measure alone the dialog would overflow a phone').toBeGreaterThan(UNMEASURED_PX);
    expect(rightGap).toBeGreaterThan(UNMEASURED_PX);
    expect(Math.abs(box.left - rightGap)).toBeLessThanOrEqual(e2eSettings.library.tolerancesPx.dialogCentring);
  });

  it('scrolls a proposal longer than the screen inside the dialog', async () => {
    const box = await openTheStoreMatchDialog(e2eSettings.viewports.shortDialog, e2eSettings.library.overflowingStoreHitCount);

    const dialog = required('#library-store-match');
    expect(dialog.scrollHeight, 'the proposal must be longer than the dialog, or the bounds could not fail').toBeGreaterThan(dialog.clientHeight);
    expect(box.top).toBeGreaterThan(UNMEASURED_PX);
    expect(document.documentElement.clientHeight - box.bottom, 'a long proposal runs past the bottom edge').toBeGreaterThan(UNMEASURED_PX);
  });
});

describe('The library table in a real browser', () => {
  it('sits the page count on the pager buttons’ centre line instead of stretching it', async () => {
    await renderLibrary(resolvedLibrary(Array.from({ length: LIBRARY_PAGE_SIZE }, () => newRow()), { total: moreThanOnePage() }), e2eSettings.viewports.xl);

    const countHeight = ownHeight('#library-page-range');
    expect(countHeight).toBeGreaterThan(UNMEASURED_PX);
    expect(countHeight, 'a stretched count reports the row height while its text stays pinned to the top').toBeLessThan(
      required('#library-next').getBoundingClientRect().height,
    );
  });

  it('puts the search and the genre filter on one row', async () => {
    await renderLibrary(resolvedLibrary([newRow()]), e2eSettings.viewports.xl);

    const search = required('#library-search').getBoundingClientRect();
    const filter = required('#library-genre-filter').getBoundingClientRect();
    expect(Math.abs(search.top - filter.top)).toBeLessThan(e2eSettings.layout.sharedRowTopTolerancePx);
    expect(filter.width).toBeLessThan(search.width);
  });

  it('renders the per-page control at the pager’s meta size, not the body size', async () => {
    await renderLibrary(resolvedLibrary(Array.from({ length: LIBRARY_PAGE_SIZE }, () => newRow()), { total: moreThanOnePage() }), e2eSettings.viewports.xl);

    expect(getComputedStyle(required('#library-page-size')).fontSize).toBe(getComputedStyle(required('#library-page-range')).fontSize);
  });

  it('keeps a sorted column’s arrow on its label’s line, which it would not without nowrap', async () => {
    const headerId = `#${libraryHeaderId(LIBRARY_SORT_FIELDS.psnRating)}`;
    const labelId = `#${librarySortId(LIBRARY_SORT_FIELDS.psnRating)}`;
    const arrowId = `#${librarySortArrowId(LIBRARY_SORT_FIELDS.psnRating)}`;
    await renderLibrary(resolvedLibrary([widestRow(newText()), widestRow(newLongTitle())]), e2eSettings.viewports.tableBetweenMdAndData, {
      [LIBRARY_QUERY_PARAMS.sort]: LIBRARY_SORT_FIELDS.psnRating,
    });
    const lines = () => {
      const range = document.createRange();
      range.selectNodeContents(required(labelId));
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
    };
    const drop = () => required(arrowId).getBoundingClientRect().top - required(labelId).getBoundingClientRect().top;
    const renderedWhiteSpace = required(headerId).style.whiteSpace;
    required(headerId).style.whiteSpace = CSS_VALUES.normal;
    const withoutNowrap = { lines: lines(), drop: drop() };
    required(headerId).style.whiteSpace = renderedWhiteSpace;

    const asRendered = { lines: lines(), drop: drop() };

    expect(brokeOntoASecondLine(withoutNowrap), 'with white-space cleared this column must break, or nothing here could fail').toBe(true);
    expect(asRendered.lines).toBe(SINGLE_LINE);
    expect(Math.abs(asRendered.drop)).toBeLessThanOrEqual(e2eSettings.library.tolerancesPx.sameLineTop);
  });

  it('fits the table in its card at the xl measure with every column at its widest', async () => {
    await renderLibrary(resolvedLibrary([widestRow(newText()), widestRow(newLongTitle())], { hiddenCount: SINGLE_TITLE }), e2eSettings.viewports.xl);

    const scroll = required('#library-table-scroll');
    expect(scroll.clientWidth).toBeGreaterThan(UNMEASURED_PX);
    expect(scroll.scrollWidth, 'the table scrolls sideways inside its card and hides a column').toBeLessThanOrEqual(scroll.clientWidth);
  });

  it('puts the Hide control on its own line under the title, whatever the title’s length', async () => {
    const shortRow = widestRow(newText());
    const longRow = widestRow(newLongTitle());
    await renderLibrary(resolvedLibrary([shortRow, longRow]), e2eSettings.viewports.xl);
    const gapUnder = (row: LibraryGameResponse): number => {
      const title = `#library-row-${row.game_id} [id^="library-title-"]`;
      return required(`#library-hide-${row.game_id}`).getBoundingClientRect().top - (required(title).getBoundingClientRect().top + ownHeight(title));
    };

    const shortGap = gapUnder(shortRow);
    const longGap = gapUnder(longRow);

    expect(shortGap).toBeGreaterThanOrEqual(UNMEASURED_PX);
    expect(longGap).toBeGreaterThanOrEqual(UNMEASURED_PX);
    expect(Math.round(shortGap), 'the gap under a title differs with its length').toBe(Math.round(longGap));
  });

  it('sizes the hidden-games toggle to its content, not to the card', async () => {
    await renderLibrary(resolvedLibrary([widestRow(newText())], { hiddenCount: SINGLE_TITLE }), e2eSettings.viewports.xl);

    expect(required('#library-show-hidden').getBoundingClientRect().width).toBeLessThan(
      required('#library-table-card').getBoundingClientRect().width * e2eSettings.layout.contentSizedWidthFraction,
    );
  });

  it('ellipsises a raw genre token in the Genre column while the cell keeps the whole token', async () => {
    const titles = [newText(), newText()].sort((left, right) => left.localeCompare(right));
    await renderLibrary(
      resolvedLibrary([
        { ...newRow(titles[0]), genre: PSN_GENRE_TOKENS.rolePlayingGames },
        { ...newRow(titles[1]), genre: lowercaseToken(newPositiveBelow(e2eSettings.library.ordinaryGenreLengthCeiling)) },
      ]),
      e2eSettings.viewports.xl,
    );
    const rawToken = required('#library-genre-0');
    const ordinary = required('#library-genre-1');
    const rawOverflow = rawToken.scrollWidth - rawToken.clientWidth;
    const ordinaryOverflow = ordinary.scrollWidth - ordinary.clientWidth;
    const capped = required('#library-header-genre').getBoundingClientRect().width;

    clearTheGenreCap();

    expect(rawToken.getAttribute('title')).toBe(PSN_GENRE_TOKENS.rolePlayingGames);
    expect(rawOverflow, 'the raw token is not clipped, so the column is sized by the widest vocabulary token again').toBeGreaterThan(UNMEASURED_PX);
    expect(ordinaryOverflow, 'the cap also clips an ordinary genre').toBe(NO_OVERFLOW_PX);
    expect(capped, 'clearing the cap left the column the same width, so the cap measures nothing').toBeLessThan(
      required('#library-header-genre').getBoundingClientRect().width,
    );
  });

  it('keeps the manual-add search field and its button on one row with a gap', async () => {
    await renderLibrary(resolvedLibrary([]), e2eSettings.viewports.xl);

    await userEvent.click(required('#library-add-manual-toggle'));

    const input = required('#library-manual-search').getBoundingClientRect();
    const button = required('#library-manual-search-submit').getBoundingClientRect();
    const midline = (box: DOMRect): number => box.top + box.height * e2eSettings.layout.midlineFraction;
    expect(Math.abs(midline(input) - midline(button))).toBeLessThan(
      e2eSettings.library.tolerancesPx.searchRowCentre,
    );
    expect(button.left - input.right).toBeGreaterThanOrEqual(e2eSettings.library.tolerancesPx.searchButtonMinimumGap);
  });
});
