import { ChangeDetectionStrategy, Component, ElementRef, WritableSignal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { ButtonGhostDirective, ButtonPrimaryDirective, CardDirective, PageSectionDirective } from '@crgolden/modules/primitives';
import { Subject, catchError, map, of, switchMap } from 'rxjs';
import { CatalogGamesQuery, CuratorService } from '../curator/curator.service';
import { AAA_TIERS, CatalogGamesResponse, CatalogKind, CatalogPriceResponse, GameSummaryResponse } from '../curator/curator.models';
import { RawgAttributionComponent } from '../app/shared/attribution/rawg-attribution.component';
import { LoadingOverlayComponent } from '../shared/loading-overlay/loading-overlay.component';
import { PageSizeComponent } from '../shared/page-size/page-size.component';
import { CatalogMetaDirective, CatalogTitleDirective, SpineLabelDirective } from '../shared/primitives/typography';
import { pageSizeChoicesUpTo, readPageSize, writePageSize } from '../shared/page-size/page-size.preference';
import {
  CATALOG_KIND_OPTIONS,
  CATALOG_PAGE_SIZE,
  CATALOG_PAGE_SIZE_CEILING,
  CATALOG_PAGE_SIZE_KEY,
  CATALOG_SORT_OPTIONS,
  CATALOG_QUERY_PARAMS,
  catalogFranchiseFrom,
  catalogGenreFrom,
  catalogKindFrom,
  catalogPageFrom,
  catalogPageSizeFrom,
  catalogQueryFromParams,
  catalogQueryKey,
  catalogSearchFrom,
  catalogSortValueFrom,
  catalogTierFrom,
} from './catalog.query';
import { nullIfEmpty, trimmedOrNull } from '../shared/control-value';
import { metaLineOf } from '../shared/meta-line';
import { storeProductUrl } from './store-links';

export {
  CATALOG_KIND_OPTIONS,
  CATALOG_PAGE_SIZE_CEILING,
  CATALOG_PAGE_SIZE_KEY,
  CATALOG_SORT_OPTIONS,
  DEFAULT_CATALOG_SORT,
} from './catalog.query';
import { contentKindLabel } from './content-kind-labels';
import {
  ANY_OPTION_INDEX,
  CATALOG_FRANCHISE_CONTROL_ID,
  CATALOG_GENRE_CONTROL_ID,
  CATALOG_KIND_CONTROL_ID,
  CATALOG_SEARCH_CONTROL_ID,
  CATALOG_SORT_CONTROL_ID,
  CATALOG_TIER_CONTROL_ID,
  catalogTitleId,
} from './catalog-ids';
import { APP_URLS, ROUTE_DATA_KEYS } from '../app/app-paths';
import {
  ANY_OPTION_LABEL,
  CATALOG_EMPTY_MESSAGE,
  CATALOG_LOAD_ERROR,
  EMPTY_PAGE_RANGE,
  FREE_LABEL,
  FREE_WITH_PS_PLUS_LABEL,
} from './catalog.messages';
import { KEEP_OTHER_QUERY_PARAMS } from '../shared/query-params-handling';

export const CENTS_PER_DOLLAR = 100;
export const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function priceLine(price: CatalogPriceResponse | null | undefined): string | null {
  if (!price) {
    return null;
  }
  if (price.is_free) {
    return price.tied_to_subscription ? FREE_WITH_PS_PLUS_LABEL : FREE_LABEL;
  }
  const base = price.base_cents === null ? null : USD.format(price.base_cents / CENTS_PER_DOLLAR);
  const discounted = price.discounted_cents === null ? null : USD.format(price.discounted_cents / CENTS_PER_DOLLAR);
  if (discounted !== null && base !== null && price.discounted_cents !== price.base_cents) {
    return price.discount_text
      ? `${discounted}, was ${base} (${price.discount_text})`
      : `${discounted}, was ${base}`;
  }
  return discounted ?? base;
}

const TEMPLATE_URL = './catalog.component.html';

@Component({
  selector: 'app-catalog',
  imports: [
    FormsModule,
    LoadingOverlayComponent,
    PageSizeComponent,
    RawgAttributionComponent,
    RouterLink,
    ButtonGhostDirective,
    ButtonPrimaryDirective,
    CardDirective,
    PageSectionDirective,
    CatalogMetaDirective,
    CatalogTitleDirective,
    SpineLabelDirective,
  ],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogComponent {
  protected readonly appUrls = APP_URLS;
  protected readonly catalogTitleId = catalogTitleId;
  protected readonly kindControlId = CATALOG_KIND_CONTROL_ID;
  protected readonly sortControlId = CATALOG_SORT_CONTROL_ID;
  protected readonly searchControlId = CATALOG_SEARCH_CONTROL_ID;
  protected readonly franchiseControlId = CATALOG_FRANCHISE_CONTROL_ID;
  protected readonly genreControlId = CATALOG_GENRE_CONTROL_ID;
  protected readonly tierControlId = CATALOG_TIER_CONTROL_ID;
  protected readonly accentedTier = AAA_TIERS.aaa;
  protected readonly emptyMessage = CATALOG_EMPTY_MESSAGE;
  protected readonly emptyPageRange = EMPTY_PAGE_RANGE;
  protected readonly anyOptionLabel = ANY_OPTION_LABEL;

  private readonly curator = inject(CuratorService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly pageRequests = new Subject<CatalogGamesQuery>();

  protected readonly games = signal<GameSummaryResponse[]>([]);
  protected readonly showsRawgData = computed(() => this.games().some((game) => game.critical_score !== null));
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly search = signal<string | null>(null);
  protected readonly franchise = signal<string | null>(null);
  protected readonly genre = signal<string | null>(null);
  protected readonly aaaTier = signal<string | null>(null);
  protected readonly kind = signal<CatalogKind>(catalogKindFrom({}));
  protected readonly sortValue = signal(catalogSortValueFrom({}));
  protected readonly kindOptions = CATALOG_KIND_OPTIONS;
  protected readonly sortOptions = CATALOG_SORT_OPTIONS;
  protected readonly genreOptions = signal<string[]>([]);
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  protected readonly pageSize = signal(CATALOG_PAGE_SIZE);
  protected readonly offset = computed(() => (this.page() - 1) * this.pageSize());
  protected readonly pageSizeChoices = pageSizeChoicesUpTo(CATALOG_PAGE_SIZE_CEILING, CATALOG_PAGE_SIZE);

  protected readonly hasNextPage = signal(false);
  protected readonly hasPrevPage = signal(false);

  private loadedKey: string;

  constructor() {
    this.pageRequests
      .pipe(
        switchMap((query) =>
          this.curator.listCatalogGames(query).pipe(
            map((response): CatalogGamesResponse | null => response),
            catchError(() => of(null)),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((response) => {
        this.loading.set(false);
        if (response === null) {
          this.error.set(CATALOG_LOAD_ERROR);
          return;
        }
        this.applyPage(response);
      });

    this.genreOptions.set((this.route.snapshot.data[ROUTE_DATA_KEYS.genres] as string[] | undefined) ?? []);

    this.loadedKey = catalogQueryKey(catalogQueryFromParams(this.route.snapshot.queryParams));
    this.readControlsFrom(this.route.snapshot.queryParams);

    const resolved = this.route.snapshot.data[ROUTE_DATA_KEYS.catalog] as CatalogGamesResponse | null;
    if (resolved === null) {
      this.error.set(CATALOG_LOAD_ERROR);
    } else {
      this.applyPage(resolved);
    }

    this.route.queryParams.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.readControlsFrom(params);
      const query = catalogQueryFromParams(params);
      const key = catalogQueryKey(query);
      if (key === this.loadedKey) {
        return;
      }
      this.loadedKey = key;
      this.load(query);
    });

    this.keepChoicesMadeBeforeHydration();
    this.keepFiltersEnteredBeforeHydration();
    this.seedPageSizeFromPreference();
  }

  protected metaLine(game: GameSummaryResponse): string | null {
    return metaLineOf(game.franchise, game.aaa_tier);
  }

  protected storeUrl(game: GameSummaryResponse): string | null {
    return storeProductUrl(game.store_product_id);
  }

  protected priceLine(game: GameSummaryResponse): string | null {
    return priceLine(game.price);
  }

  protected kindLabel(game: GameSummaryResponse): string | null {
    return contentKindLabel(game.content_kind);
  }

  protected pageParams(page: number): Params {
    return { page: page === 1 ? null : page };
  }

  protected onKindChange(value: CatalogKind): void {
    this.writeListStateToUrl({ kind: value });
  }

  protected onSortChange(value: string): void {
    const [sort, sortDir] = value.split(':');
    this.writeListStateToUrl({ sort, sortDir });
  }

  protected applyFilters(): void {
    this.writeListStateToUrl({
      q: trimmedOrNull(this.search()),
      franchise: trimmedOrNull(this.franchise()),
      genre: this.genre(),
      aaaTier: this.aaaTier(),
    });
  }

  protected setPageSize(size: number): void {
    writePageSize(CATALOG_PAGE_SIZE_KEY, size);
    this.writeListStateToUrl({ pageSize: size === CATALOG_PAGE_SIZE ? null : size });
  }

  private writeListStateToUrl(queryParams: Params): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...queryParams, page: null },
      queryParamsHandling: KEEP_OTHER_QUERY_PARAMS,
    });
  }

  private readControlsFrom(params: Params): void {
    this.search.set(catalogSearchFrom(params));
    this.franchise.set(catalogFranchiseFrom(params));
    this.genre.set(catalogGenreFrom(params));
    this.aaaTier.set(catalogTierFrom(params));
    this.kind.set(catalogKindFrom(params));
    this.sortValue.set(catalogSortValueFrom(params));
    this.page.set(catalogPageFrom(params));
    this.pageSize.set(catalogPageSizeFrom(params));
  }

  private keepChoicesMadeBeforeHydration(): void {
    const renderedKind = this.serverRenderedSelectValue(CATALOG_KIND_CONTROL_ID);
    const chosenKind = catalogKindFrom({ [CATALOG_QUERY_PARAMS.kind]: renderedKind });
    if (renderedKind === chosenKind && chosenKind !== this.kind()) {
      this.kind.set(chosenKind);
      this.onKindChange(chosenKind);
    }
    const renderedSort = this.serverRenderedSelectValue(CATALOG_SORT_CONTROL_ID);
    const [sort, sortDir] = (renderedSort ?? this.sortValue()).split(':');
    const chosenSort = catalogSortValueFrom({ [CATALOG_QUERY_PARAMS.sort]: sort, [CATALOG_QUERY_PARAMS.sortDir]: sortDir });
    if (renderedSort === chosenSort && chosenSort !== this.sortValue()) {
      this.sortValue.set(chosenSort);
      this.onSortChange(chosenSort);
    }
  }

  private keepFiltersEnteredBeforeHydration(): void {
    this.keepRenderedText(CATALOG_SEARCH_CONTROL_ID, this.search);
    this.keepRenderedText(CATALOG_FRANCHISE_CONTROL_ID, this.franchise);
    this.keepRenderedChoice(CATALOG_GENRE_CONTROL_ID, this.genre);
    this.keepRenderedChoice(CATALOG_TIER_CONTROL_ID, this.aaaTier);
  }

  private keepRenderedText(id: string, control: WritableSignal<string | null>): void {
    const rendered = this.host.nativeElement.querySelector<HTMLInputElement>(`#${id}`)?.value;
    if (rendered !== undefined) {
      control.set(nullIfEmpty(rendered));
    }
  }

  private keepRenderedChoice(id: string, control: WritableSignal<string | null>): void {
    const select = this.host.nativeElement.querySelector<HTMLSelectElement>(`#${id}`);
    if (select?.value !== undefined) {
      control.set(select.selectedIndex === ANY_OPTION_INDEX ? null : select.value);
    }
  }

  private serverRenderedSelectValue(id: string): string | null {
    return this.host.nativeElement.querySelector<HTMLSelectElement>(`#${id}`)?.value ?? null;
  }

  private seedPageSizeFromPreference(): void {
    if (this.route.snapshot.queryParams['pageSize'] !== undefined) {
      return;
    }
    const preferred = readPageSize(CATALOG_PAGE_SIZE_KEY, this.pageSizeChoices, CATALOG_PAGE_SIZE);
    if (preferred === CATALOG_PAGE_SIZE) {
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { pageSize: preferred },
      queryParamsHandling: KEEP_OTHER_QUERY_PARAMS,
      replaceUrl: true,
    });
  }

  private applyPage(response: CatalogGamesResponse): void {
    this.games.set(response.games);
    this.total.set(response.total);
    this.hasNextPage.set(this.offset() + response.games.length < response.total);
    this.hasPrevPage.set(this.offset() > 0);
  }

  private load(query: CatalogGamesQuery): void {
    this.loading.set(true);
    this.error.set(null);
    this.pageRequests.next(query);
  }
}
