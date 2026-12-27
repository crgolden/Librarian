import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import {
  ButtonDangerDirective,
  ButtonGhostDangerDirective,
  ButtonGhostDirective,
  ButtonGhostSmallDirective,
  ButtonPrimaryDirective,
  CardDirective,
  PageSectionDirective,
} from '@crgolden/modules/primitives';
import { Subject, catchError, map, of, switchMap } from 'rxjs';
import { CollectionItemsQuery, CuratorService } from '../curator/curator.service';
import {
  CollectionGameResponse,
  CollectionItemResponse,
  CollectionItemSortField,
  COLLECTION_ITEM_SORT_FIELDS,
  CollectionItemsPageResponse,
  CollectionKind,
  COLLECTION_KINDS,
  CollectionPreviewResponse,
  CollectionRunResponse,
  CollectionSpecRequest,
  COLLECTION_VISIBILITIES,
  CollectionVisibility,
  CONSOLE_PLATFORM_OPTIONS,
  ConsolePlatform,
  CONSOLE_PLATFORMS,
  ConsoleResponse,
  DefinitionDetailResponse,
  DefinitionResponse,
  MeasuredSizeResponse,
  ProfileDefinitionResponse,
  SIZE_SOURCES,
  SizeSource,
  SortDirection,
  SORT_DIRECTIONS,
  StorageDeviceResponse,
} from '../curator/curator.models';
import { BreadcrumbComponent, BreadcrumbItem } from '../app/shared/breadcrumb/breadcrumb.component';
import { nullIfEmpty, trimmedOrNull } from '../shared/control-value';
import { LoadingOverlayComponent } from '../shared/loading-overlay/loading-overlay.component';
import { metaLineOf } from '../shared/meta-line';
import { COLLECTIONS_MODES, installConsoleIdFor, ResolvedCollections, ResolvedInstalls } from './collections.resolver';
import {
  ITEMS_PAGE_SIZE,
  itemsOffsetFrom,
  itemsPageFrom,
  itemsQueryKey,
  itemsSearchFrom,
  itemsSortDirFrom,
  itemsSortFrom,
} from './collection-items.query';
import { APP_URLS, ROUTE_DATA_KEYS, ROUTE_PARAMS, sharedCollectionUrl } from '../app/app-paths';
import {
  CAPACITY_FILL_LABEL,
  COLLECTIONS_FORBIDDEN_MESSAGE,
  COLLECTION_DELETE_ERROR,
  COLLECTION_DETAIL_LOAD_ERROR,
  COLLECTION_NAME_REQUIRED_ERROR,
  COLLECTION_PREVIEW_ERROR,
  COLLECTION_RUN_ERROR,
  COLLECTION_SAVE_ERROR,
  COLLECTION_TITLES_LOAD_ERROR,
  COLLECTION_TITLE_REMOVE_ERROR,
  COLLECTION_UNFOLLOW_ERROR,
  COLLECTION_UPDATE_ERROR,
  CONSOLE_REQUIRED_ERROR,
  FILTER_LIST_LABEL,
  FOLLOWED_COLLECTIONS_LOAD_ERROR,
  FOLLOW_STATE_UPDATE_ERROR,
  INSTALL_STATE_UPDATE_ERROR,
  ITEM_SORT_LABELS,
  LINK_COPY_ERROR,
  MEASURED_SIZES_LOAD_ERROR,
  MEASURED_SIZE_REQUIRED_ERROR,
  MEASURED_SIZE_SAVE_ERROR,
  PROPOSAL_ADOPT_ERROR,
  SAVED_COLLECTIONS_LOAD_ERROR,
  USER_COLLECTIONS_LOAD_ERROR,
  VISIBILITY_UPDATE_ERROR,
  collectionNameTakenError,
} from './collections.messages';
import { PAGE_TITLES } from '../shared/page-title';
import { PROVIDER_NAMES } from '../shared/provider-names';
import { ARIA_ROLES } from '../shared/aria-roles';
import {
  CatalogMetaDirective,
  CatalogTitleDirective,
  SpineLabelDirective,
  StampLabelDirective,
} from '../shared/primitives/typography';
import { statusCodeOf } from '../shared/http-status';
import { KEEP_OTHER_QUERY_PARAMS } from '../shared/query-params-handling';

const VIEWS = {
  list: 'list',
  create: 'create',
  detail: 'detail',
  followed: 'followed',
} as const;

type View = (typeof VIEWS)[keyof typeof VIEWS];

const VIEWER_MODES: ReadonlySet<string> = new Set([COLLECTIONS_MODES.viewer, COLLECTIONS_MODES.viewerForbidden, COLLECTIONS_MODES.viewerError]);

interface ItemSortOption {
  id: string;
  field: CollectionItemSortField;
  label: string;
}

const ITEM_SORT_OPTIONS: readonly ItemSortOption[] = [
  { id: 'rank', field: COLLECTION_ITEM_SORT_FIELDS.rank, label: ITEM_SORT_LABELS.rank },
  { id: 'title', field: COLLECTION_ITEM_SORT_FIELDS.title, label: ITEM_SORT_LABELS.title },
  { id: 'oc', field: COLLECTION_ITEM_SORT_FIELDS.ocScore, label: PROVIDER_NAMES.openCritic },
  { id: 'psn', field: COLLECTION_ITEM_SORT_FIELDS.psnRating, label: ITEM_SORT_LABELS.psn },
];

export const RESULT_PAGE_SIZE = 50;

export const SIZE_SOURCE_LABELS: Record<SizeSource, string> = {
  measured: 'measured',
  download: 'download size',
  estimated: 'estimated',
  capped_default: 'media ceiling',
  default: 'not measured',
};

export function sizeInGb(sizeGb: number): string {
  return `${sizeGb} GB`;
}

const TEMPLATE_URL = './collections.component.html';

@Component({
  selector: 'app-collections',
  imports: [
    FormsModule,
    RouterLink,
    BreadcrumbComponent,
    LoadingOverlayComponent,
    PageSectionDirective,
    CardDirective,
    ButtonPrimaryDirective,
    ButtonGhostDirective,
    ButtonGhostSmallDirective,
    ButtonGhostDangerDirective,
    ButtonDangerDirective,
    CatalogMetaDirective,
    CatalogTitleDirective,
    SpineLabelDirective,
    StampLabelDirective,
  ],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CollectionsComponent implements OnInit {
  protected readonly ariaRoles = ARIA_ROLES;

  protected readonly appUrls = APP_URLS;
  protected readonly forbiddenMessage = COLLECTIONS_FORBIDDEN_MESSAGE;
  protected readonly collectionKinds = COLLECTION_KINDS;
  protected readonly collectionVisibilities = COLLECTION_VISIBILITIES;
  protected readonly consolePlatformOptions = CONSOLE_PLATFORM_OPTIONS;
  protected readonly sortDirections = SORT_DIRECTIONS;
  protected readonly capacityFillLabel = CAPACITY_FILL_LABEL;
  protected readonly filterListLabel = FILTER_LIST_LABEL;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly curator = inject(CuratorService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);
  private readonly itemRequests = new Subject<{ definitionId: string; query: CollectionItemsQuery }>();

  constructor() {
    this.itemRequests
      .pipe(
        switchMap(({ definitionId, query }) =>
          this.curator.getDefinitionItems(definitionId, query).pipe(
            map((page): CollectionItemsPageResponse | null => page),
            catchError(() => of(null)),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((page) => {
        this.itemsLoading.set(false);
        if (page === null) {
          this.itemsError.set(COLLECTION_TITLES_LOAD_ERROR);
          return;
        }
        this.items.set(page.items);
        this.itemsTotal.set(page.total);
      });
  }

  protected readonly viewerMode = signal(false);
  protected readonly breadcrumbItems = signal<BreadcrumbItem[]>([]);
  protected readonly viewerForbidden = signal(false);
  protected readonly viewerDefinitions = signal<ProfileDefinitionResponse[]>([]);
  protected readonly viewerDefinitionsError = signal<string | null>(null);
  protected readonly viewerFollowedIds = signal<ReadonlySet<string>>(new Set());
  protected readonly viewerFollowPending = signal<ReadonlySet<string>>(new Set());

  protected readonly view = signal<View>(VIEWS.list);

  protected readonly definitions = signal<DefinitionResponse[]>([]);
  protected readonly definitionsError = signal<string | null>(null);

  protected readonly followedDefinitions = signal<DefinitionResponse[]>([]);
  protected readonly loadingFollowed = signal(false);
  protected readonly followedError = signal<string | null>(null);
  protected readonly unfollowingIds = signal<ReadonlySet<string>>(new Set());

  protected readonly kind = signal<CollectionKind>(COLLECTION_KINDS.filterList);
  protected readonly consoleId = signal<string | null>(null);
  protected readonly consoles = signal<ConsoleResponse[]>([]);
  protected readonly genreFilter = signal<string[]>([]);
  protected readonly genreOptions = signal<string[]>([]);
  protected readonly minScore = signal<number | null>(null);
  protected readonly aaaTierFilter = signal<string | null>(null);
  protected readonly includeInactive = signal(false);
  protected readonly minPercentCompleted = signal<number | null>(null);
  protected readonly createError = signal<string | null>(null);
  protected readonly previewing = signal(false);
  protected readonly previewResult = signal<CollectionPreviewResponse | null>(null);
  protected readonly previewOffset = signal(0);
  protected readonly resultPageSize = RESULT_PAGE_SIZE;

  protected readonly previewPageableTotal = computed(() => {
    const result = this.previewResult();
    return result ? Math.max(result.included_total, result.excluded_total) : 0;
  });
  protected readonly previewPageEnd = computed(() =>
    Math.min(this.previewOffset() + RESULT_PAGE_SIZE, this.previewPageableTotal()),
  );
  protected readonly sizeSourceLabels = SIZE_SOURCE_LABELS;
  protected readonly name = signal<string | null>(null);
  protected readonly description = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

  protected readonly selectedDefinition = signal<DefinitionDetailResponse | null>(null);
  protected readonly detailError = signal<string | null>(null);

  protected readonly editingMeta = signal(false);
  protected readonly editName = signal<string | null>(null);
  protected readonly editDescription = signal<string | null>(null);
  protected readonly savingMeta = signal(false);
  protected readonly metaError = signal<string | null>(null);

  protected readonly visibilitySaving = signal(false);
  protected readonly visibilityError = signal<string | null>(null);
  protected readonly shareLinkCopied = signal(false);

  protected readonly removingGameIds = signal<ReadonlySet<string>>(new Set());
  protected readonly itemsError = signal<string | null>(null);

  protected readonly items = signal<CollectionItemResponse[]>([]);
  protected readonly itemsTotal = signal(0);
  protected readonly itemsLoading = signal(false);
  protected readonly itemSearch = signal<string | null>(null);
  protected readonly itemSort = signal<CollectionItemSortField>(COLLECTION_ITEM_SORT_FIELDS.rank);
  protected readonly itemSortDir = signal<SortDirection>(SORT_DIRECTIONS.asc);

  protected readonly itemSortOptions = ITEM_SORT_OPTIONS;
  protected readonly itemOffset = signal(0);
  protected readonly itemPage = signal(1);
  protected readonly itemsPageSize = ITEMS_PAGE_SIZE;
  protected readonly hasNextItemPage = computed(() => this.itemOffset() + ITEMS_PAGE_SIZE < this.itemsTotal());

  private loadedItemsKey = itemsQueryKey({});

  protected readonly confirmingDelete = signal(false);
  protected readonly deleting = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  protected readonly running = signal(false);
  protected readonly runError = signal<string | null>(null);
  protected readonly runResult = signal<CollectionRunResponse | null>(null);

  protected readonly runPageableTotal = computed(() => {
    const result = this.runResult();
    return result ? Math.max(result.included_total, result.excluded_total) : 0;
  });
  protected readonly adopting = signal(false);
  protected readonly adoptError = signal<string | null>(null);

  protected readonly installedGameIds = signal<ReadonlySet<string>>(new Set());
  protected readonly installErrors = signal<ReadonlyMap<string, string>>(new Map());
  protected readonly installingGameIds = signal<ReadonlySet<string>>(new Set());
  protected readonly installsLoading = signal(false);

  protected readonly attachedDevices = signal<StorageDeviceResponse[]>([]);
  protected readonly deviceInstalledKeys = signal<ReadonlySet<string>>(new Set());
  protected readonly deviceInstallErrors = signal<ReadonlyMap<string, string>>(new Map());
  protected readonly deviceInstallingKeys = signal<ReadonlySet<string>>(new Set());

  protected readonly expandedSizeGameId = signal<string | null>(null);
  protected readonly measuredSizesByGame = signal<ReadonlyMap<string, MeasuredSizeResponse[]>>(new Map());
  protected readonly measuredSizesLoading = signal(false);
  protected readonly measuredSizePlatform = signal<ConsolePlatform>(CONSOLE_PLATFORMS.ps5);
  protected readonly measuredSizeValue = signal<number | null>(null);
  protected readonly measuredSizeSaving = signal(false);
  protected readonly measuredSizeError = signal<string | null>(null);

  protected readonly reloadingDefinitions = signal(false);

  protected readonly loading = computed(
    () =>
      this.reloadingDefinitions() ||
      this.loadingFollowed() ||
      this.itemsLoading() ||
      this.installsLoading() ||
      this.measuredSizesLoading(),
  );

  ngOnInit(): void {
    this.genreOptions.set((this.route.snapshot.data[ROUTE_DATA_KEYS.genres] as string[] | undefined) ?? []);
    const resolved = this.route.snapshot.data[ROUTE_DATA_KEYS.collections] as ResolvedCollections;

    if (VIEWER_MODES.has(resolved.mode)) {
      const sub = this.route.snapshot.paramMap.get(ROUTE_PARAMS.sub);
      this.viewerMode.set(true);
      if (sub !== null) {
        this.breadcrumbItems.set([{ label: PAGE_TITLES.profile, link: [APP_URLS.users, sub] }, { label: PAGE_TITLES.collections }]);
      }
    }

    switch (resolved.mode) {
      case COLLECTIONS_MODES.viewer:
        this.viewerDefinitions.set(resolved.definitions);
        this.viewerFollowedIds.set(new Set(resolved.followedIds));
        return;
      case COLLECTIONS_MODES.viewerForbidden:
        this.viewerForbidden.set(true);
        return;
      case COLLECTIONS_MODES.viewerError:
        this.viewerDefinitionsError.set(USER_COLLECTIONS_LOAD_ERROR);
        return;
      case COLLECTIONS_MODES.list:
        this.consoles.set(resolved.consoles);
        this.definitions.set(resolved.definitions);
        return;
      case COLLECTIONS_MODES.listError:
        this.consoles.set(resolved.consoles);
        this.definitionsError.set(SAVED_COLLECTIONS_LOAD_ERROR);
        return;
      case COLLECTIONS_MODES.detail: {
        this.consoles.set(resolved.consoles);
        this.view.set(VIEWS.detail);
        this.applyDefinition(resolved.definition);
        this.editName.set(resolved.definition.name);
        this.editDescription.set(resolved.definition.description);
        this.applyInstalls(resolved.installs);
        this.watchItemQueryParams(resolved.definition.definition_id);
        return;
      }
      case COLLECTIONS_MODES.detailError:
        this.consoles.set(resolved.consoles);
        this.view.set(VIEWS.detail);
        this.detailError.set(COLLECTION_DETAIL_LOAD_ERROR);
        return;
    }
  }

  private applyInstalls(installs: ResolvedInstalls): void {
    this.installedGameIds.set(new Set(installs.installedGameIds));
    this.attachedDevices.set(installs.attachedDevices);
    this.deviceInstalledKeys.set(
      new Set(
        installs.deviceInstalls.flatMap((install) =>
          install.gameIds.map((gameId) => this.deviceInstallKey(install.deviceId, gameId)),
        ),
      ),
    );
  }

  protected isFollowingViewerDefinition(definitionId: string): boolean {
    return this.viewerFollowedIds().has(definitionId);
  }

  protected isFollowPending(definitionId: string): boolean {
    return this.viewerFollowPending().has(definitionId);
  }

  protected kindLabel(kind: string): string {
    if (kind === COLLECTION_KINDS.capacityFill) {
      return CAPACITY_FILL_LABEL;
    }
    if (kind === COLLECTION_KINDS.filterList) {
      return FILTER_LIST_LABEL;
    }
    return kind;
  }

  protected metaLine(game: CollectionGameResponse | CollectionItemResponse): string | null {
    return metaLineOf(game.franchise, game.aaa_tier);
  }

  protected sizedMetaLine(game: CollectionGameResponse): string | null {
    return metaLineOf(game.franchise, game.aaa_tier, sizeInGb(game.size_gb));
  }

  protected consoleName(consoleId: string): string {
    return this.consoles().find((console) => console.console_id === consoleId)?.name ?? consoleId;
  }

  protected toggleFollowViewerDefinition(definitionId: string): void {
    const currentlyFollowing = this.viewerFollowedIds().has(definitionId);
    this.viewerFollowPending.update((ids) => new Set(ids).add(definitionId));
    this.viewerDefinitionsError.set(null);

    const request = currentlyFollowing
      ? this.curator.unfollowDefinition(definitionId)
      : this.curator.followDefinition(definitionId);

    request.subscribe({
      next: () => {
        this.viewerFollowPending.update((ids) => {
          const next = new Set(ids);
          next.delete(definitionId);
          return next;
        });
        this.viewerFollowedIds.update((ids) => {
          const next = new Set(ids);
          if (currentlyFollowing) {
            next.delete(definitionId);
          } else {
            next.add(definitionId);
          }
          return next;
        });
      },
      error: () => {
        this.viewerFollowPending.update((ids) => {
          const next = new Set(ids);
          next.delete(definitionId);
          return next;
        });
        this.viewerDefinitionsError.set(FOLLOW_STATE_UPDATE_ERROR);
      },
    });
  }

  private loadDefinitions(): void {
    this.reloadingDefinitions.set(true);
    this.definitionsError.set(null);
    this.curator.listDefinitions().subscribe({
      next: (definitions) => {
        this.definitions.set(definitions);
        this.reloadingDefinitions.set(false);
      },
      error: () => {
        this.definitionsError.set(SAVED_COLLECTIONS_LOAD_ERROR);
        this.reloadingDefinitions.set(false);
      },
    });
  }

  protected showCreate(): void {
    this.kind.set(COLLECTION_KINDS.filterList);
    this.consoleId.set(null);
    this.genreFilter.set([]);
    this.minScore.set(null);
    this.aaaTierFilter.set(null);
    this.includeInactive.set(false);
    this.minPercentCompleted.set(null);
    this.createError.set(null);
    this.previewResult.set(null);
    this.name.set(null);
    this.description.set(null);
    this.saveError.set(null);
    this.view.set(VIEWS.create);
  }

  protected showFollowed(): void {
    this.view.set(VIEWS.followed);
    this.loadFollowed();
  }

  private loadFollowed(): void {
    this.loadingFollowed.set(true);
    this.followedError.set(null);
    this.curator.listFollowedCollections().subscribe({
      next: (definitions) => {
        this.followedDefinitions.set(definitions);
        this.loadingFollowed.set(false);
      },
      error: () => {
        this.followedError.set(FOLLOWED_COLLECTIONS_LOAD_ERROR);
        this.loadingFollowed.set(false);
      },
    });
  }

  protected unfollow(definitionId: string): void {
    this.unfollowingIds.update((ids) => new Set(ids).add(definitionId));
    this.curator.unfollowDefinition(definitionId).subscribe({
      next: () => {
        this.unfollowingIds.update((ids) => {
          const next = new Set(ids);
          next.delete(definitionId);
          return next;
        });
        this.followedDefinitions.update((defs) => defs.filter((d) => d.definition_id !== definitionId));
      },
      error: () => {
        this.unfollowingIds.update((ids) => {
          const next = new Set(ids);
          next.delete(definitionId);
          return next;
        });
        this.followedError.set(COLLECTION_UNFOLLOW_ERROR);
      },
    });
  }

  protected shareUrlFor(shareSlug: string): string | null {
    return this.isBrowser ? `${window.location.origin}${sharedCollectionUrl(shareSlug)}` : null;
  }

  private buildSpec(): CollectionSpecRequest | null {
    if (this.kind() === COLLECTION_KINDS.capacityFill && this.consoleId() === null) {
      this.createError.set(CONSOLE_REQUIRED_ERROR);
      return null;
    }

    return {
      kind: this.kind(),
      console_id: this.kind() === COLLECTION_KINDS.capacityFill ? this.consoleId() : null,
      genre_filter: this.genreFilter(),
      min_score: this.minScore(),
      aaa_tier_filter: this.aaaTierFilter(),
      include_inactive: this.includeInactive(),
      min_percent_completed: this.minPercentCompleted(),
    };
  }

  protected preview(): void {
    this.previewOffset.set(0);
    this.loadPreview();
  }

  protected pagePreview(delta: number): void {
    const next = this.previewOffset() + delta * RESULT_PAGE_SIZE;
    if (next < 0 || next >= this.previewPageableTotal()) {
      return;
    }
    this.previewOffset.set(next);
    this.loadPreview();
  }

  private loadPreview(): void {
    this.createError.set(null);
    const spec = this.buildSpec();
    if (!spec) {
      return;
    }

    this.previewing.set(true);
    this.curator.previewCollection(spec, { limit: RESULT_PAGE_SIZE, offset: this.previewOffset() }).subscribe({
      next: (result) => {
        this.previewing.set(false);
        this.previewResult.set(result);
      },
      error: () => {
        this.previewing.set(false);
        this.previewResult.set(null);
        this.createError.set(COLLECTION_PREVIEW_ERROR);
      },
    });
  }

  protected saveDefinition(): void {
    const trimmedName = trimmedOrNull(this.name());
    if (trimmedName === null) {
      this.saveError.set(COLLECTION_NAME_REQUIRED_ERROR);
      return;
    }

    const spec = this.buildSpec();
    if (!spec) {
      return;
    }

    const gameIds = this.previewResult()?.included_game_ids ?? [];

    this.saving.set(true);
    this.saveError.set(null);
    this.curator
      .saveDefinition({ ...spec, name: trimmedName, description: trimmedOrNull(this.description()), game_ids: gameIds })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.view.set(VIEWS.list);
          this.loadDefinitions();
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.saveError.set(
            statusCodeOf(err) === HttpStatusCode.Conflict ? collectionNameTakenError(trimmedName) : COLLECTION_SAVE_ERROR,
          );
        },
      });
  }

  private applyDefinition(definition: DefinitionDetailResponse): void {
    this.selectedDefinition.set(definition);
    this.items.set(definition.items);
    this.itemsTotal.set(definition.item_count);
  }

  private watchItemQueryParams(definitionId: string): void {
    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.readItemControlsFrom(params);
      const key = itemsQueryKey(params);
      if (key === this.loadedItemsKey) {
        return;
      }
      this.loadedItemsKey = key;
      this.loadItems(definitionId);
    });
  }

  private loadItems(definitionId: string): void {
    this.itemsLoading.set(true);
    this.itemRequests.next({
      definitionId,
      query: {
        q: this.itemSearch() ?? undefined,
        sort: this.itemSort(),
        sortDir: this.itemSortDir(),
        limit: ITEMS_PAGE_SIZE,
        offset: this.itemOffset(),
      },
    });
  }

  protected searchItems(term: string): void {
    this.writeItemStateToUrl({ itemQ: nullIfEmpty(term) }, true);
  }

  protected itemSortParams(field: CollectionItemSortField): Params {
    const sortDir = this.itemSort() === field && this.itemSortDir() === SORT_DIRECTIONS.asc ? SORT_DIRECTIONS.desc : SORT_DIRECTIONS.asc;
    return {
      itemSort: field === COLLECTION_ITEM_SORT_FIELDS.rank ? null : field,
      itemSortDir: sortDir === SORT_DIRECTIONS.asc ? null : sortDir,
      itemPage: null,
    };
  }

  protected itemPageParams(page: number): Params {
    return { itemPage: page <= 1 ? null : page };
  }

  private writeItemStateToUrl(queryParams: Params, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...queryParams, itemPage: null },
      queryParamsHandling: KEEP_OTHER_QUERY_PARAMS,
      replaceUrl,
    });
  }

  private readItemControlsFrom(params: Params): void {
    this.itemSearch.set(itemsSearchFrom(params));
    this.itemSort.set(itemsSortFrom(params));
    this.itemSortDir.set(itemsSortDirFrom(params));
    this.itemOffset.set(itemsOffsetFrom(params));
    this.itemPage.set(itemsPageFrom(params));
  }

  private reloadItems(): void {
    const definition = this.selectedDefinition();
    if (definition) {
      this.loadItems(definition.definition_id);
    }
  }

  private installConsoleId(definition: DefinitionDetailResponse | null): string | null {
    return installConsoleIdFor(definition);
  }

  private deviceInstallKey(deviceId: string, gameId: string): string {
    return `${deviceId} ${gameId}`;
  }

  protected startEditingMeta(): void {
    const definition = this.selectedDefinition();
    if (!definition) {
      return;
    }
    this.editName.set(definition.name);
    this.editDescription.set(definition.description);
    this.metaError.set(null);
    this.editingMeta.set(true);
  }

  protected cancelEditingMeta(): void {
    this.editingMeta.set(false);
  }

  protected saveMeta(): void {
    const definition = this.selectedDefinition();
    if (!definition) {
      return;
    }
    const trimmedName = trimmedOrNull(this.editName());
    if (trimmedName === null) {
      this.metaError.set(COLLECTION_NAME_REQUIRED_ERROR);
      return;
    }

    this.savingMeta.set(true);
    this.metaError.set(null);
    const description = trimmedOrNull(this.editDescription());
    this.curator
      .updateDefinition(definition.definition_id, { name: trimmedName, description })
      .subscribe({
        next: (updated) => {
          this.savingMeta.set(false);
          this.editingMeta.set(false);
          this.applyDefinition(updated);
        },
        error: (err: HttpErrorResponse) => {
          this.savingMeta.set(false);
          this.metaError.set(
            statusCodeOf(err) === HttpStatusCode.Conflict ? collectionNameTakenError(trimmedName) : COLLECTION_UPDATE_ERROR,
          );
        },
      });
  }

  protected removeItem(gameId: string): void {
    const definition = this.selectedDefinition();
    if (!definition) {
      return;
    }
    this.removingGameIds.update((ids) => new Set(ids).add(gameId));
    this.itemsError.set(null);
    this.curator.removeDefinitionItem(definition.definition_id, gameId).subscribe({
      next: () => {
        this.removingGameIds.update((ids) => {
          const next = new Set(ids);
          next.delete(gameId);
          return next;
        });
        this.loadItems(definition.definition_id);
      },
      error: () => {
        this.removingGameIds.update((ids) => {
          const next = new Set(ids);
          next.delete(gameId);
          return next;
        });
        this.itemsError.set(COLLECTION_TITLE_REMOVE_ERROR);
      },
    });
  }

  protected setVisibility(visibility: CollectionVisibility): void {
    const definition = this.selectedDefinition();
    if (!definition || definition.visibility === visibility) {
      return;
    }
    this.visibilitySaving.set(true);
    this.visibilityError.set(null);
    this.shareLinkCopied.set(false);
    this.curator.setDefinitionVisibility(definition.definition_id, visibility).subscribe({
      next: (updated) => {
        this.visibilitySaving.set(false);
        this.selectedDefinition.update((current) =>
          current ? { ...current, visibility: updated.visibility, share_slug: updated.share_slug } : current,
        );
      },
      error: () => {
        this.visibilitySaving.set(false);
        this.visibilityError.set(VISIBILITY_UPDATE_ERROR);
      },
    });
  }

  protected copyShareLink(): void {
    const definition = this.selectedDefinition();
    if (!definition?.share_slug || definition.visibility === COLLECTION_VISIBILITIES.private || !this.isBrowser) {
      return;
    }
    const url = this.shareUrlFor(definition.share_slug);
    if (!url) {
      return;
    }
    navigator.clipboard.writeText(url).then(
      () => this.shareLinkCopied.set(true),
      () => this.visibilityError.set(LINK_COPY_ERROR),
    );
  }

  protected confirmDelete(): void {
    this.confirmingDelete.set(true);
  }

  protected cancelDelete(): void {
    this.confirmingDelete.set(false);
  }

  protected deleteDefinition(): void {
    const definition = this.selectedDefinition();
    if (!definition) {
      return;
    }
    this.deleting.set(true);
    this.deleteError.set(null);
    this.curator.deleteDefinition(definition.definition_id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmingDelete.set(false);
        void this.router.navigate([APP_URLS.collections]);
      },
      error: () => {
        this.deleting.set(false);
        this.deleteError.set(COLLECTION_DELETE_ERROR);
      },
    });
  }

  protected runSelected(): void {
    this.executeRun();
  }

  private executeRun(): void {
    const definition = this.selectedDefinition();
    if (!definition) {
      return;
    }

    this.running.set(true);
    this.runError.set(null);
    this.adoptError.set(null);
    this.curator
      .runDefinition(definition.definition_id, { limit: RESULT_PAGE_SIZE, offset: 0 })
      .subscribe({
        next: (result) => {
          this.running.set(false);
          this.runResult.set(result);
        },
        error: () => {
          this.running.set(false);
          this.runError.set(COLLECTION_RUN_ERROR);
        },
      });
  }

  protected adoptRunResult(): void {
    const definition = this.selectedDefinition();
    const result = this.runResult();
    if (!definition || !result) {
      return;
    }
    this.adopting.set(true);
    this.adoptError.set(null);
    this.curator
      .updateDefinition(definition.definition_id, { game_ids: [...result.included_game_ids] })
      .subscribe({
        next: (updated) => {
          this.adopting.set(false);
          this.applyDefinition(updated);
          this.runResult.set(null);
        },
        error: () => {
          this.adopting.set(false);
          this.adoptError.set(PROPOSAL_ADOPT_ERROR);
        },
      });
  }

  protected canToggleInstall(): boolean {
    return this.installConsoleId(this.selectedDefinition()) !== null;
  }

  protected toggleInstall(gameId: string): void {
    const consoleId = this.installConsoleId(this.selectedDefinition());
    if (consoleId === null) {
      return;
    }

    const nextInstalled = !this.installedGameIds().has(gameId);

    this.installingGameIds.update((ids) => new Set(ids).add(gameId));
    const errors = new Map(this.installErrors());
    errors.delete(gameId);
    this.installErrors.set(errors);

    this.curator.setConsoleInstall(consoleId, gameId, nextInstalled).subscribe({
      next: () => {
        this.installingGameIds.update((ids) => {
          const next = new Set(ids);
          next.delete(gameId);
          return next;
        });
        this.installedGameIds.update((ids) => {
          const next = new Set(ids);
          if (nextInstalled) {
            next.add(gameId);
          } else {
            next.delete(gameId);
          }
          return next;
        });
      },
      error: (response: { status: number }) => {
        this.installingGameIds.update((ids) => {
          const next = new Set(ids);
          next.delete(gameId);
          return next;
        });
        const message =
          statusCodeOf(response) === HttpStatusCode.NotFound
            ? `Console '${consoleId}' not found — install state can only be set for a console Curator already knows about.`
            : INSTALL_STATE_UPDATE_ERROR;
        const next = new Map(this.installErrors());
        next.set(gameId, message);
        this.installErrors.set(next);
      },
    });
  }

  protected isDeviceInstalled(deviceId: string, gameId: string): boolean {
    return this.deviceInstalledKeys().has(this.deviceInstallKey(deviceId, gameId));
  }

  protected isDeviceInstallPending(deviceId: string, gameId: string): boolean {
    return this.deviceInstallingKeys().has(this.deviceInstallKey(deviceId, gameId));
  }

  protected deviceInstallError(deviceId: string, gameId: string): string | undefined {
    return this.deviceInstallErrors().get(this.deviceInstallKey(deviceId, gameId));
  }

  protected toggleDeviceInstall(deviceId: string, gameId: string): void {
    const key = this.deviceInstallKey(deviceId, gameId);
    const nextInstalled = !this.deviceInstalledKeys().has(key);

    this.deviceInstallingKeys.update((keys) => new Set(keys).add(key));
    const errors = new Map(this.deviceInstallErrors());
    errors.delete(key);
    this.deviceInstallErrors.set(errors);

    this.curator.setStorageDeviceInstall(deviceId, gameId, nextInstalled).subscribe({
      next: () => {
        this.deviceInstallingKeys.update((keys) => {
          const next = new Set(keys);
          next.delete(key);
          return next;
        });
        this.deviceInstalledKeys.update((keys) => {
          const next = new Set(keys);
          if (nextInstalled) {
            next.add(key);
          } else {
            next.delete(key);
          }
          return next;
        });
      },
      error: (response: { status: number }) => {
        this.deviceInstallingKeys.update((keys) => {
          const next = new Set(keys);
          next.delete(key);
          return next;
        });
        const message =
          statusCodeOf(response) === HttpStatusCode.NotFound
            ? `Storage device '${deviceId}' not found — install state can only be set for a device Curator already knows about.`
            : INSTALL_STATE_UPDATE_ERROR;
        const next = new Map(this.deviceInstallErrors());
        next.set(key, message);
        this.deviceInstallErrors.set(next);
      },
    });
  }

  protected measuredSizesFor(gameId: string): MeasuredSizeResponse[] {
    return this.measuredSizesByGame().get(gameId) ?? [];
  }

  protected unmeasuredSizeCount(games: readonly CollectionGameResponse[]): number {
    return games.filter((game) => game.size_source === SIZE_SOURCES.default).length;
  }

  protected toggleMeasuredSizePanel(gameId: string): void {
    if (this.expandedSizeGameId() === gameId) {
      this.expandedSizeGameId.set(null);
      return;
    }

    this.expandedSizeGameId.set(gameId);
    this.measuredSizePlatform.set(CONSOLE_PLATFORMS.ps5);
    this.measuredSizeValue.set(null);
    this.measuredSizeError.set(null);

    if (this.measuredSizesByGame().has(gameId)) {
      return;
    }
    this.measuredSizesLoading.set(true);
    this.curator.getMeasuredSizes(gameId).subscribe({
      next: (sizes) => {
        this.measuredSizesLoading.set(false);
        this.measuredSizesByGame.update((byGame) => new Map(byGame).set(gameId, sizes));
      },
      error: () => {
        this.measuredSizesLoading.set(false);
        this.measuredSizeError.set(MEASURED_SIZES_LOAD_ERROR);
      },
    });
  }

  protected submitMeasuredSize(gameId: string): void {
    const sizeGb = this.measuredSizeValue();
    if (sizeGb === null || sizeGb <= 0) {
      this.measuredSizeError.set(MEASURED_SIZE_REQUIRED_ERROR);
      return;
    }

    const platform = this.measuredSizePlatform();
    this.measuredSizeSaving.set(true);
    this.measuredSizeError.set(null);
    this.curator.setMeasuredSize(gameId, platform, sizeGb).subscribe({
      next: (saved) => {
        this.measuredSizeSaving.set(false);
        this.measuredSizeValue.set(null);
        this.measuredSizesByGame.update((byGame) => {
          const next = new Map(byGame);
          const existing = (next.get(gameId) ?? []).filter((size) => size.platform !== platform);
          next.set(gameId, [...existing, saved].sort((a, b) => a.platform.localeCompare(b.platform)));
          return next;
        });
      },
      error: () => {
        this.measuredSizeSaving.set(false);
        this.measuredSizeError.set(MEASURED_SIZE_SAVE_ERROR);
      },
    });
  }
}
