export const SORT_DIRECTIONS = {
  asc: 'asc',
  desc: 'desc',
} as const;

export type SortDirection = (typeof SORT_DIRECTIONS)[keyof typeof SORT_DIRECTIONS];

export const AAA_TIERS = {
  aaa: 'AAA',
  aa: 'AA',
  indie: 'Indie',
} as const;

export const CONTENT_KINDS = {
  game: 'game',
  mediaApp: 'media_app',
  addOn: 'add_on',
  demo: 'demo',
  soundtrack: 'soundtrack',
  theme: 'theme',
  subscription: 'subscription',
} as const;

export type ContentKind = (typeof CONTENT_KINDS)[keyof typeof CONTENT_KINDS];

export const ALL_CATALOG_KINDS = 'all';

export type CatalogKind = ContentKind | typeof ALL_CATALOG_KINDS;

export const LIBRARY_SORT_FIELDS = {
  title: 'title',
  genre: 'genre',
  rawgRating: 'rawg_rating',
  opencriticRating: 'opencritic_rating',
  psnRating: 'psn_rating',
  percentCompleted: 'percent_completed',
} as const;

export type LibrarySortField = (typeof LIBRARY_SORT_FIELDS)[keyof typeof LIBRARY_SORT_FIELDS];

export const CATALOG_SORT_FIELDS = {
  title: 'title',
  price: 'price',
} as const;

export type CatalogSortField = (typeof CATALOG_SORT_FIELDS)[keyof typeof CATALOG_SORT_FIELDS];

export interface CatalogPriceResponse {
  is_free: boolean | null;
  tied_to_subscription: boolean | null;
  base_cents: number | null;
  discounted_cents: number | null;
  discount_text: string | null;
  fetched_at: string;
}

export interface GameSummaryResponse {
  game_id: string;
  canonical_title: string;
  franchise: string | null;
  genre: string | null;
  aaa_tier: string | null;
  cover_image_url: string | null;
  store_product_id: string | null;
  critical_score: number | null;
  oc_score: number | null;
  psn_rating: number | null;
  percent_completed: number | null;
  content_kind: ContentKind | null;
  price: CatalogPriceResponse | null;
}

export interface PublicCollectionSummaryResponse {
  definition_id: string;
  name: string;
  share_slug: string;
  item_count: number;
  updated_at: string;
}

export interface GameCollectionsResponse {
  collections: PublicCollectionSummaryResponse[];
  total: number;
}

export interface CatalogGamesResponse {
  games: GameSummaryResponse[];
  total: number;
  excluded_owned: number;
}

export interface CatalogGenresResponse {
  genres: string[];
}

export const COLLECTION_KINDS = {
  filterList: 'filter_list',
  capacityFill: 'capacity_fill',
} as const;

export type CollectionKind = (typeof COLLECTION_KINDS)[keyof typeof COLLECTION_KINDS];

export const CONSOLE_PLATFORMS = {
  ps5: 'PS5',
  ps4: 'PS4',
  ps3: 'PS3',
  psvita: 'PSVITA',
  psp: 'PSP',
  ps2: 'PS2',
  ps1: 'PS1',
} as const;

export type ConsolePlatform = (typeof CONSOLE_PLATFORMS)[keyof typeof CONSOLE_PLATFORMS];

export const CONSOLE_PLATFORM_OPTIONS: readonly ConsolePlatform[] = Object.values(CONSOLE_PLATFORMS);

export const STORAGE_KINDS = {
  m2: 'm2',
  usb: 'usb',
} as const;

export type StorageKind = (typeof STORAGE_KINDS)[keyof typeof STORAGE_KINDS];

export interface CollectionSpecRequest {
  kind: string;
  console_id?: string | null;
  genre_filter: string[];
  min_score?: number | null;
  aaa_tier_filter?: string | null;
  filter_predicate?: Record<string, unknown> | null;
  include_inactive?: boolean;
  min_percent_completed?: number | null;
  sort_order?: string | null;
  exclude_installed_on?: string[];
  install_target_console_id?: string | null;
}

export const SIZE_SOURCES = {
  measured: 'measured',
  download: 'download',
  estimated: 'estimated',
  cappedDefault: 'capped_default',
  default: 'default',
} as const;

export type SizeSource = (typeof SIZE_SOURCES)[keyof typeof SIZE_SOURCES];

export interface IgnoredFilterResponse {
  filter: string;
  reason: string;
}

export interface CollectionGameResponse {
  game_id: string;
  title: string;
  genre: string | null;
  aaa_tier: string | null;
  franchise: string | null;
  composite_score: number | null;
  rank_score: number;
  size_gb: number;
  size_source: SizeSource;
  percent_completed: number | null;
}

export interface CollectionPreviewResponse {
  included: CollectionGameResponse[];
  excluded: CollectionGameResponse[];
  included_total: number;
  excluded_total: number;
  included_game_ids: string[];
  used_gb: number | null;
  ignored_filters: IgnoredFilterResponse[];
  excluded_for_missing_trophy_data: number;
}

export interface SaveDefinitionRequest extends CollectionSpecRequest {
  name: string;
  description?: string | null;
  game_ids?: string[];
}

export interface UpdateDefinitionRequest {
  name?: string;
  description?: string | null;
  game_ids?: string[];
}

export const COLLECTION_VISIBILITIES = {
  private: 'private',
  unlisted: 'unlisted',
  public: 'public',
} as const;

export type CollectionVisibility = (typeof COLLECTION_VISIBILITIES)[keyof typeof COLLECTION_VISIBILITIES];

export interface VisibilityUpdateRequest {
  visibility: CollectionVisibility;
}

export interface DefinitionResponse {
  definition_id: string;
  name: string;
  description: string | null;
  kind: string;
  console_id: string | null;
  genre_filter: string[];
  min_score: number | null;
  aaa_tier_filter: string | null;
  filter_predicate?: Record<string, unknown> | null;
  include_inactive: boolean;
  min_percent_completed: number | null;
  sort_order: string | null;
  exclude_installed_on: string[];
  install_target_console_id: string | null;
  visibility: CollectionVisibility;
  share_slug: string | null;
  item_count: number;
}

export interface CollectionItemResponse {
  game_id: string;
  rank: number;
  title: string;
  franchise: string | null;
  genre: string | null;
  aaa_tier: string | null;
  critical_score: number | null;
  oc_score: number | null;
  psn_rating: number | null;
  cover_image_url: string | null;
  owner_has_access: boolean;
  installed_on_target: boolean | null;
}

export interface DefinitionDetailResponse extends DefinitionResponse {
  items: CollectionItemResponse[];
}

export const COLLECTION_ITEM_SORT_FIELDS = {
  rank: 'rank',
  title: 'title',
  criticalScore: 'critical_score',
  ocScore: 'oc_score',
  psnRating: 'psn_rating',
} as const;

export type CollectionItemSortField = (typeof COLLECTION_ITEM_SORT_FIELDS)[keyof typeof COLLECTION_ITEM_SORT_FIELDS];

export interface CollectionItemsPageResponse {
  items: CollectionItemResponse[];
  total: number;
}

export interface PublicCollectionResponse {
  definition_id: string;
  name: string;
  description: string | null;
  visibility: CollectionVisibility;
  items: CollectionItemResponse[];
}

export interface CollectionRunResponse {
  run_id: string;
  included: CollectionGameResponse[];
  excluded: CollectionGameResponse[];
  included_total: number;
  excluded_total: number;
  included_game_ids: string[];
  used_gb: number | null;
  ignored_filters: IgnoredFilterResponse[];
  excluded_for_missing_trophy_data: number;
}

export interface ConsoleInstallResponse {
  console_id: string;
  game_id: string;
  installed: boolean;
}

export interface LibraryRefreshResponse {
  run_id: string;
}

export interface LibraryRefreshResultSummary {
  rawg_enriched_titles: string[];
  opencritic_enriched_titles: string[];
  opencritic_topup_incomplete: boolean;
  rejected_providers?: string[];
  unavailable_providers?: string[];
  stopped_reason?: string;
  rate_limited_provider?: string;
  retry_after_seconds?: number;
  remaining_count?: number;
}

export interface LibraryRefreshStatusResponse {
  run_id: string;
  status: string;
  error: string | null;
  result_summary: LibraryRefreshResultSummary | null;
}

export const LIBRARY_ENTRY_SOURCES = {
  psn: 'psn',
  manual: 'manual',
} as const;

export type LibraryEntrySource = (typeof LIBRARY_ENTRY_SOURCES)[keyof typeof LIBRARY_ENTRY_SOURCES];

export const TROPHY_MATCHES = {
  matched: 'matched',
  unmatched: 'unmatched',
  notAttempted: 'not_attempted',
} as const;

export type TrophyMatch = (typeof TROPHY_MATCHES)[keyof typeof TROPHY_MATCHES];

export const TROPHY_PROGRESS_STATES = {
  off: 'off',
  pending: 'pending',
  on: 'on',
} as const;

export type TrophyProgressState = (typeof TROPHY_PROGRESS_STATES)[keyof typeof TROPHY_PROGRESS_STATES];

export const TROPHY_PROGRESS_REASONS = {
  noLink: 'no_link',
  harvestOff: 'harvest_off',
  neverRefreshed: 'never_refreshed',
} as const;

export type TrophyProgressReason = (typeof TROPHY_PROGRESS_REASONS)[keyof typeof TROPHY_PROGRESS_REASONS];

export interface TrophyProgressResponse {
  state: TrophyProgressState;
  reason: TrophyProgressReason | null;
}

export const LIBRARY_HIDDEN_FILTERS = {
  exclude: 'exclude',
  only: 'only',
} as const;

export type LibraryHiddenFilter = (typeof LIBRARY_HIDDEN_FILTERS)[keyof typeof LIBRARY_HIDDEN_FILTERS];

export interface LibraryGameResponse {
  game_id: string;
  title: string;
  genre: string | null;
  rawg_rating: number | null;
  opencritic_rating: number | null;
  psn_rating: number | null;
  psn_product_id: string | null;
  rawg_enriched: boolean;
  opencritic_enriched: boolean;
  percent_completed: number | null;
  source: LibraryEntrySource;
  cover_image_url: string | null;
  platforms: string[];
  trophy_match: TrophyMatch;
}

export interface LibraryPageResponse {
  games: LibraryGameResponse[];
  total: number;
  trophy_progress: TrophyProgressResponse;
  hidden_count: number;
}

export interface StoreSearchResultResponse {
  id: string | null;
  kind: string | null;
  game_id: string | null;
  default_product_id: string | null;
  name: string | null;
  platforms: string[];
  cover_image_url: string | null;
  classification: string | null;
  price: string | null;
  discounted_price: string | null;
  is_free: boolean | null;
}

export const STORE_UNAVAILABLE_REASONS = {
  noPsnLink: 'no_psn_link',
  psnAuthFailed: 'psn_auth_failed',
} as const;

export type StoreUnavailableReason = (typeof STORE_UNAVAILABLE_REASONS)[keyof typeof STORE_UNAVAILABLE_REASONS];

export interface ManualCandidatesResponse {
  catalog: GameSummaryResponse[];
  store: StoreSearchResultResponse[];
  already_owned: number;
  store_consulted: boolean;
  store_unavailable: StoreUnavailableReason | null;
}

export interface ManualStoreHit {
  query: string;
  id: string;
}

export interface ManualGameOptions {
  native_ps5?: boolean;
  ps4_eligible?: boolean;
  owned_edition?: string | null;
}

export type ManualGameRequest = ManualGameOptions &
  ({ game_id: string; store_hit?: never } | { store_hit: ManualStoreHit; game_id?: never });

export interface LibraryGenresResponse {
  genres: string[];
}

export interface PsnSummary {
  access_token_expires_at: string | null;
  refresh_token_expires_at: string | null;
}

export interface MeResponse {
  sub: string;
  email: string | null;
  linked: boolean;
  psn: PsnSummary | null;
  is_admin: boolean;
}

export interface EnrichmentRunResponse {
  run_id: string;
}

export interface EnrichmentPassSummary {
  status?: string;
  [key: string]: unknown;
}

export interface EnrichmentRunResultSummary {
  opencritic_cache_refresh?: EnrichmentPassSummary;
  franchise_reclassification?: EnrichmentPassSummary;
  tier_reclassification?: EnrichmentPassSummary;
  enrichment?: EnrichmentPassSummary;
}

export interface EnrichmentRunStatusResponse {
  run_id: string;
  status: string;
  error: string | null;
  result_summary: EnrichmentRunResultSummary | null;
}

export interface EnrichmentKeyStatusResponse {
  rawg_configured: boolean;
  opencritic_configured: boolean;
  rawg_added_at: string | null;
  opencritic_added_at: string | null;
  rawg_key_rejected_at: string | null;
  opencritic_key_rejected_at: string | null;
}

export interface SetEnrichmentKeyRequest {
  api_key: string;
}

export interface PsnPreferencesResponse {
  harvest_trophies: boolean;
  harvest_identity: boolean;
  harvest_presence: boolean;
  harvest_devices: boolean;
  allow_friend_writes: boolean;
  allow_chat_writes: boolean;
}

export const PSN_PREFERENCE_KEYS = {
  harvestTrophies: 'harvest_trophies',
  harvestIdentity: 'harvest_identity',
  harvestPresence: 'harvest_presence',
  harvestDevices: 'harvest_devices',
  allowFriendWrites: 'allow_friend_writes',
  allowChatWrites: 'allow_chat_writes',
} as const satisfies Record<string, keyof PsnPreferencesResponse>;

export interface PsnPreferencesRequest {
  harvest_trophies: boolean;
  harvest_identity: boolean;
  harvest_presence: boolean;
  harvest_devices: boolean;
  allow_friend_writes: boolean;
  allow_chat_writes: boolean;
}

export interface TrophyCountsResponse {
  bronze: number;
  silver: number;
  gold: number;
  platinum: number;
}

export interface TrophySummaryResponse {
  level: number;
  progress: number;
  tier: number;
  earned: TrophyCountsResponse;
  account_id: string | null;
}

export interface IdentityResponse {
  account_id: string;
  online_id: string;
  region: string | null;
}

export interface PresenceResponse {
  online_status: string;
  platform: string | null;
  last_online_date: string | null;
  game_title: string | null;
}

export interface DeviceResponse {
  device_id: string;
  device_type: string;
  device_name: string;
  activation_type: string;
  activation_date: string | null;
  deactivation_date: string | null;
  linked_console_id: string | null;
}

export interface DeviceLinkRequest {
  device_id: string;
}

export interface DevicesResponse {
  devices: DeviceResponse[];
}

export const ACCOUNT_ACTION_OUTCOMES = {
  started: 'started',
  completed: 'completed',
  failed: 'failed',
} as const;

export type AccountActionOutcome = (typeof ACCOUNT_ACTION_OUTCOMES)[keyof typeof ACCOUNT_ACTION_OUTCOMES];

export interface AccountActionResponse {
  action: string;
  detail: string | null;
  occurred_at: string;
  outcome: AccountActionOutcome;
}

export interface AccountActionsResponse {
  actions: AccountActionResponse[];
}

export interface ProfileSettingsResponse {
  is_public: boolean;
  show_library: boolean;
  show_collections: boolean;
  show_trophies: boolean;
  show_identity: boolean;
}

export const PROFILE_SETTING_KEYS = {
  isPublic: 'is_public',
  showLibrary: 'show_library',
  showCollections: 'show_collections',
  showTrophies: 'show_trophies',
  showIdentity: 'show_identity',
} as const satisfies Record<string, keyof ProfileSettingsResponse>;

export type ProfileSettingsRequest = ProfileSettingsResponse;

export const REFRESH_CADENCES = {
  daily: 'daily',
  weekly: 'weekly',
  monthly: 'monthly',
} as const;

export const JOB_STATUSES = {
  queued: 'queued',
  running: 'running',
  succeeded: 'succeeded',
  failed: 'failed',
  cancelled: 'cancelled',
  rateLimited: 'rate_limited',
} as const;

export type JobStatus = (typeof JOB_STATUSES)[keyof typeof JOB_STATUSES];

export const SCHEDULE_PAUSED_REASONS = {
  psnLinkExpired: 'psn-link-expired',
  tooManyConsecutiveFailures: 'too-many-consecutive-failures',
} as const;

export type RefreshCadence =(typeof REFRESH_CADENCES)[keyof typeof REFRESH_CADENCES];

export interface RefreshScheduleResponse {
  cadence: RefreshCadence;
  ps_plus_watch: boolean;
  next_run_at: string;
  last_run_at: string | null;
  consecutive_failures: number;
  paused_reason: string | null;
}

export interface RefreshScheduleRequest {
  cadence: RefreshCadence;
  ps_plus_watch: boolean;
}

export const PS_PLUS_TIERS = {
  extra: 'extra',
  premium: 'premium',
} as const;

export type PsPlusTier = (typeof PS_PLUS_TIERS)[keyof typeof PS_PLUS_TIERS];

export interface PsPlusTitleResponse {
  title_id: string;
  game_id: string | null;
  title: string | null;
  tier: PsPlusTier | null;
  platforms: string[];
  cover_image_url: string | null;
  store_product_id: string | null;
  since_at: string | null;
}

export interface PsPlusCategoryResponse {
  tier: PsPlusTier;
  walked_at: string | null;
  total: number;
}

export interface PsPlusRotationResponse {
  catalog_walked_at: string | null;
  since: string | null;
  added: PsPlusTitleResponse[];
  leaving: PsPlusTitleResponse[];
  unclaimed: PsPlusTitleResponse[];
  lapsed: PsPlusTitleResponse[];
  categories: PsPlusCategoryResponse[];
}

export interface PsPlusRotationSummaryResponse {
  catalog_walked_at: string | null;
  unclaimed: number;
  leaving: number;
}

export interface FriendRequestResponse {
  online_id: string | null;
  account_id: string;
}

export interface FriendRequestsResponse {
  requests: FriendRequestResponse[];
}

export interface ProfileTrophySummaryResponse {
  level: number;
  tier: number;
  earned: TrophyCountsResponse;
}

export interface ProfileIdentityResponse {
  online_id: string;
}

export interface PublicProfileResponse {
  sub: string;
  psn_account_id: string | null;
  is_public: boolean;
  viewer_is_owner: boolean;
  viewer_is_following: boolean;
  follower_count: number;
  following_count: number;
  library_visible: boolean;
  collections_visible: boolean;
  trophies: ProfileTrophySummaryResponse | null;
  identity: ProfileIdentityResponse | null;
  created_at: string | null;
  library_count: number | null;
  collections_count: number | null;
  trophies_hidden_by_owner_setting: boolean;
  profile_links: ProfileLinkResponse[];
}

export interface ProfileLinkSiteResponse {
  site_key: string;
  display_name: string;
}

export interface ProfileLinkResponse {
  site_key: string;
  display_name: string;
  handle: string;
  url: string;
}

export interface FollowListEntryResponse {
  sub: string;
  psn_account_id: string | null;
  followed_at: string;
}

export interface FollowListResponse {
  entries: FollowListEntryResponse[];
  total: number;
}

export interface ProfileLibraryGameResponse {
  game_id: string;
  title: string;
  genre: string | null;
  rawg_rating: number | null;
  opencritic_rating: number | null;
  psn_rating: number | null;
  psn_product_id: string | null;
  rawg_enriched: boolean;
  opencritic_enriched: boolean;
  percent_completed: number | null;
  cover_image_url: string | null;
  platforms: string[];
}

export interface ProfileLibraryPageResponse {
  games: ProfileLibraryGameResponse[];
  total: number;
}

export interface ProfileDefinitionResponse {
  definition_id: string;
  name: string;
  kind: string;
  console_id: string | null;
  item_count: number;
}

export interface ConsoleRequest {
  name: string;
  platform: string;
  raw_capacity_gb?: number | null;
  model?: string | null;
  update_buffer_gb?: number;
  routing_genres?: string[];
  fill_order?: number;
}

export interface ConsoleUpdateRequest {
  name?: string;
  raw_capacity_gb?: number;
  update_buffer_gb?: number;
  routing_genres?: string[];
  fill_order?: number;
}

export interface ConsoleResponse {
  console_id: string;
  name: string;
  platform: string;
  raw_capacity_gb: number;
  model: string | null;
  update_buffer_gb: number;
  effective_capacity_gb: number;
  routing_genres: string[];
  fill_order: number;
  capacity_is_default: boolean;
  device_link: ConsoleDeviceLinkResponse | null;
}

export const CONSOLE_DEVICE_LINK_STATES = {
  linked: 'linked',
  deviceDeactivated: 'device_deactivated',
  deviceMissing: 'device_missing',
  notChecked: 'not_checked',
} as const;

export type ConsoleDeviceLinkState = (typeof CONSOLE_DEVICE_LINK_STATES)[keyof typeof CONSOLE_DEVICE_LINK_STATES];

export interface ConsoleDeviceLinkResponse {
  device_id: string;
  state: ConsoleDeviceLinkState;
}

export interface AttachedStorageDeviceInstalls {
  device: StorageDeviceResponse;
  game_ids: string[];
}

export interface ConsoleInstallMapResponse {
  game_ids: string[];
  attached_devices: AttachedStorageDeviceInstalls[];
}

export interface StorageDeviceRequest {
  name: string;
  kind: string;
  capacity_gb: number;
  buffer_gb?: number;
  console_id?: string | null;
}

export interface StorageDeviceUpdateRequest {
  name?: string;
  capacity_gb?: number;
  buffer_gb?: number;
}

export interface StorageDeviceResponse {
  device_id: string;
  console_id: string | null;
  name: string;
  kind: string;
  capacity_gb: number;
  buffer_gb: number;
  effective_capacity_gb: number;
}

export interface StorageDeviceInstallResponse {
  device_id: string;
  game_id: string;
  installed: boolean;
}

export interface MeasuredSizeResponse {
  game_id: string;
  platform: string;
  size_gb: number;
  recorded_by: string | null;
  recorded_at: string;
}
