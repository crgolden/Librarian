import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ENVIRONMENT } from '../environments/environment';
import { CURATOR_API, CURATOR_QUERY_PARAMS } from './curator-api';
import {
  AccountActionsResponse,
  CatalogGamesResponse,
  CatalogGenresResponse,
  CatalogKind,
  CatalogSortField,
  FriendRequestsResponse,
  GameCollectionsResponse,
  LibraryHiddenFilter,
  PsPlusRotationResponse,
  PsPlusRotationSummaryResponse,
  CollectionPreviewResponse,
  CollectionRunResponse,
  CollectionSpecRequest,
  CollectionVisibility,
  ConsoleInstallMapResponse,
  ConsoleInstallResponse,
  ConsoleRequest,
  ConsoleResponse,
  ConsoleUpdateRequest,
  CollectionItemSortField,
  CollectionItemsPageResponse,
  DefinitionDetailResponse,
  DefinitionResponse,
  DeviceLinkRequest,
  DevicesResponse,
  EnrichmentKeyStatusResponse,
  EnrichmentRunResponse,
  EnrichmentRunStatusResponse,
  FollowListResponse,
  GameSummaryResponse,
  IdentityResponse,
  LibraryGenresResponse,
  LibraryPageResponse,
  LibraryRefreshResponse,
  LibraryRefreshStatusResponse,
  LibrarySortField,
  ManualCandidatesResponse,
  ManualGameRequest,
  MeasuredSizeResponse,
  MeResponse,
  PresenceResponse,
  ProfileDefinitionResponse,
  ProfileLibraryPageResponse,
  ProfileLinkResponse,
  ProfileLinkSiteResponse,
  ProfileSettingsRequest,
  ProfileSettingsResponse,
  PsnPreferencesRequest,
  PsnPreferencesResponse,
  PublicCollectionResponse,
  RefreshScheduleRequest,
  RefreshScheduleResponse,
  PublicProfileResponse,
  SaveDefinitionRequest,
  SortDirection,
  StorageDeviceInstallResponse,
  StorageDeviceRequest,
  StorageDeviceResponse,
  StorageDeviceUpdateRequest,
  TrophySummaryResponse,
  UpdateDefinitionRequest,
} from './curator.models';
import { ROOT_SCOPE } from '../shared/injection-scope';

export interface CatalogGamesQuery {
  q?: string;
  franchise?: string;
  genre?: string;
  aaaTier?: string;
  excludeOwned?: boolean;
  kind?: CatalogKind;
  sort?: CatalogSortField;
  sortDir?: SortDirection;
  limit?: number;
  offset?: number;
}

export interface LibraryQuery {
  q?: string;
  genre?: string;
  sort?: LibrarySortField;
  sortDir?: SortDirection;
  limit?: number;
  offset?: number;
  hidden?: LibraryHiddenFilter;
}

export interface CollectionItemsQuery {
  q?: string;
  genre?: string;
  sort?: CollectionItemSortField;
  sortDir?: SortDirection;
  limit?: number;
  offset?: number;
}

function collectionItemsQueryParams(query: CollectionItemsQuery): HttpParams {
  let params = new HttpParams();
  if (query.q) {
    params = params.set(CURATOR_QUERY_PARAMS.q, query.q);
  }
  if (query.genre) {
    params = params.set(CURATOR_QUERY_PARAMS.genre, query.genre);
  }
  if (query.sort) {
    params = params.set(CURATOR_QUERY_PARAMS.sort, query.sort);
  }
  if (query.sortDir) {
    params = params.set(CURATOR_QUERY_PARAMS.sortDir, query.sortDir);
  }
  if (query.limit !== undefined) {
    params = params.set(CURATOR_QUERY_PARAMS.limit, query.limit);
  }
  if (query.offset !== undefined) {
    params = params.set(CURATOR_QUERY_PARAMS.offset, query.offset);
  }
  return params;
}

function libraryQueryParams(query: LibraryQuery): HttpParams {
  let params = new HttpParams();
  if (query.q) {
    params = params.set(CURATOR_QUERY_PARAMS.q, query.q);
  }
  if (query.genre) {
    params = params.set(CURATOR_QUERY_PARAMS.genre, query.genre);
  }
  if (query.sort) {
    params = params.set(CURATOR_QUERY_PARAMS.sort, query.sort);
  }
  if (query.sortDir) {
    params = params.set(CURATOR_QUERY_PARAMS.sortDir, query.sortDir);
  }
  if (query.limit !== undefined) {
    params = params.set(CURATOR_QUERY_PARAMS.limit, query.limit);
  }
  if (query.offset !== undefined) {
    params = params.set(CURATOR_QUERY_PARAMS.offset, query.offset);
  }
  if (query.hidden) {
    params = params.set(CURATOR_QUERY_PARAMS.hidden, query.hidden);
  }
  return params;
}

@Injectable({ providedIn: ROOT_SCOPE })
export class CuratorService {
  private readonly http = inject(HttpClient);

  listCatalogGames(query: CatalogGamesQuery): Observable<CatalogGamesResponse> {
    let params = new HttpParams();
    if (query.q) {
      params = params.set(CURATOR_QUERY_PARAMS.q, query.q);
    }
    if (query.franchise) {
      params = params.set(CURATOR_QUERY_PARAMS.franchise, query.franchise);
    }
    if (query.genre) {
      params = params.set(CURATOR_QUERY_PARAMS.genre, query.genre);
    }
    if (query.aaaTier) {
      params = params.set(CURATOR_QUERY_PARAMS.aaaTier, query.aaaTier);
    }
    if (query.excludeOwned === true) {
      params = params.set(CURATOR_QUERY_PARAMS.excludeOwned, true);
    }
    if (query.kind) {
      params = params.set(CURATOR_QUERY_PARAMS.kind, query.kind);
    }
    if (query.sort) {
      params = params.set(CURATOR_QUERY_PARAMS.sort, query.sort);
    }
    if (query.sortDir) {
      params = params.set(CURATOR_QUERY_PARAMS.sortDir, query.sortDir);
    }
    if (query.limit !== undefined) {
      params = params.set(CURATOR_QUERY_PARAMS.limit, query.limit);
    }
    if (query.offset !== undefined) {
      params = params.set(CURATOR_QUERY_PARAMS.offset, query.offset);
    }
    return this.http.get<CatalogGamesResponse>(CURATOR_API.catalogGames, { params });
  }

  getCatalogGame(gameId: string): Observable<GameSummaryResponse> {
    return this.http.get<GameSummaryResponse>(CURATOR_API.catalogGamesByGameId(gameId));
  }

  getCatalogGameCollections(gameId: string): Observable<GameCollectionsResponse> {
    return this.http.get<GameCollectionsResponse>(CURATOR_API.catalogGamesByGameIdCollections(gameId));
  }

  getPsPlusRotation(): Observable<PsPlusRotationResponse> {
    return this.http.get<PsPlusRotationResponse>(CURATOR_API.mePsPlusRotation);
  }

  getPsPlusRotationSummary(): Observable<PsPlusRotationSummaryResponse> {
    return this.http.get<PsPlusRotationSummaryResponse>(CURATOR_API.mePsPlusRotationSummary);
  }

  hideLibraryGame(gameId: string): Observable<void> {
    return this.http.put<void>(CURATOR_API.libraryByGameIdHidden(gameId), {});
  }

  unhideLibraryGame(gameId: string): Observable<void> {
    return this.http.delete<void>(CURATOR_API.libraryByGameIdHidden(gameId));
  }

  getFriendRequests(): Observable<FriendRequestsResponse> {
    return this.http.get<FriendRequestsResponse>(CURATOR_API.meFriendRequests);
  }

  sendFriendRequest(onlineId: string): Observable<void> {
    return this.http.post<void>(CURATOR_API.meFriendRequestsByOnlineId(onlineId), {});
  }

  acceptFriendRequest(onlineId: string): Observable<void> {
    return this.http.put<void>(CURATOR_API.meFriendsByOnlineId(onlineId), {});
  }

  getCatalogGenres(): Observable<CatalogGenresResponse> {
    return this.http.get<CatalogGenresResponse>(CURATOR_API.catalogGenres);
  }

  previewCollection(
    spec: CollectionSpecRequest,
    options: { limit?: number; offset?: number } = {},
  ): Observable<CollectionPreviewResponse> {
    let params = new HttpParams();
    if (options.limit !== undefined) {
      params = params.set(CURATOR_QUERY_PARAMS.limit, options.limit);
    }
    if (options.offset !== undefined) {
      params = params.set(CURATOR_QUERY_PARAMS.offset, options.offset);
    }
    return this.http.post<CollectionPreviewResponse>(CURATOR_API.collectionsPreview, spec, { params });
  }

  saveDefinition(body: SaveDefinitionRequest): Observable<DefinitionResponse> {
    return this.http.post<DefinitionResponse>(CURATOR_API.collections, body);
  }

  listDefinitions(): Observable<DefinitionResponse[]> {
    return this.http.get<DefinitionResponse[]>(CURATOR_API.collections);
  }

  listFollowedCollections(): Observable<DefinitionResponse[]> {
    return this.http.get<DefinitionResponse[]>(CURATOR_API.collectionsFollowed);
  }

  getDefinition(definitionId: string): Observable<DefinitionDetailResponse> {
    return this.http.get<DefinitionDetailResponse>(CURATOR_API.collectionsByDefinitionId(definitionId));
  }

  getDefinitionItems(definitionId: string, query: CollectionItemsQuery = {}): Observable<CollectionItemsPageResponse> {
    return this.http.get<CollectionItemsPageResponse>(CURATOR_API.collectionsByDefinitionIdItems(definitionId), {
      params: collectionItemsQueryParams(query),
    });
  }

  linkConsoleDevice(consoleId: string, deviceId: string): Observable<void> {
    const body: DeviceLinkRequest = { device_id: deviceId };
    return this.http.put<void>(CURATOR_API.consolesByConsoleIdDeviceLink(consoleId), body);
  }

  unlinkConsoleDevice(consoleId: string): Observable<void> {
    return this.http.delete<void>(CURATOR_API.consolesByConsoleIdDeviceLink(consoleId));
  }

  removeDefinitionItem(definitionId: string, gameId: string): Observable<void> {
    return this.http.delete<void>(CURATOR_API.collectionsByDefinitionIdItemsByGameId(definitionId, gameId));
  }

  updateDefinition(definitionId: string, body: UpdateDefinitionRequest): Observable<DefinitionDetailResponse> {
    return this.http.patch<DefinitionDetailResponse>(CURATOR_API.collectionsByDefinitionId(definitionId), body);
  }

  deleteDefinition(definitionId: string): Observable<void> {
    return this.http.delete<void>(CURATOR_API.collectionsByDefinitionId(definitionId));
  }

  setDefinitionVisibility(definitionId: string, visibility: CollectionVisibility): Observable<DefinitionResponse> {
    return this.http.put<DefinitionResponse>(CURATOR_API.collectionsByDefinitionIdVisibility(definitionId), { visibility });
  }

  followDefinition(definitionId: string): Observable<void> {
    return this.http.post<void>(CURATOR_API.collectionsByDefinitionIdFollow(definitionId), {});
  }

  unfollowDefinition(definitionId: string): Observable<void> {
    return this.http.delete<void>(CURATOR_API.collectionsByDefinitionIdFollow(definitionId));
  }

  getPublicCollection(shareSlug: string): Observable<PublicCollectionResponse> {
    return this.http.get<PublicCollectionResponse>(CURATOR_API.publicCollectionsByShareSlug(shareSlug));
  }

  runDefinition(
    definitionId: string,
    options: { limit?: number; offset?: number } = {},
  ): Observable<CollectionRunResponse> {
    let params = new HttpParams();
    if (options.limit !== undefined) {
      params = params.set(CURATOR_QUERY_PARAMS.limit, options.limit);
    }
    if (options.offset !== undefined) {
      params = params.set(CURATOR_QUERY_PARAMS.offset, options.offset);
    }
    return this.http.post<CollectionRunResponse>(CURATOR_API.collectionsByDefinitionIdRuns(definitionId), {}, { params });
  }

  createConsole(body: ConsoleRequest): Observable<ConsoleResponse> {
    return this.http.post<ConsoleResponse>(CURATOR_API.consoles, body);
  }

  listConsoles(): Observable<ConsoleResponse[]> {
    return this.http.get<ConsoleResponse[]>(CURATOR_API.consoles);
  }

  getConsole(consoleId: string): Observable<ConsoleResponse> {
    return this.http.get<ConsoleResponse>(CURATOR_API.consolesByConsoleId(consoleId));
  }

  updateConsole(consoleId: string, body: ConsoleUpdateRequest): Observable<ConsoleResponse> {
    return this.http.patch<ConsoleResponse>(CURATOR_API.consolesByConsoleId(consoleId), body);
  }

  deleteConsole(consoleId: string): Observable<void> {
    return this.http.delete<void>(CURATOR_API.consolesByConsoleId(consoleId));
  }

  getConsoleInstallMap(consoleId: string): Observable<ConsoleInstallMapResponse> {
    return this.http.get<ConsoleInstallMapResponse>(CURATOR_API.consolesByConsoleIdInstallMap(consoleId));
  }

  setConsoleInstall(consoleId: string, gameId: string, installed: boolean): Observable<ConsoleInstallResponse> {
    return this.http.put<ConsoleInstallResponse>(CURATOR_API.consolesByConsoleIdInstallsByGameId(consoleId, gameId), {
      installed,
    });
  }

  createStorageDevice(body: StorageDeviceRequest): Observable<StorageDeviceResponse> {
    return this.http.post<StorageDeviceResponse>(CURATOR_API.storageDevices, body);
  }

  listStorageDevices(): Observable<StorageDeviceResponse[]> {
    return this.http.get<StorageDeviceResponse[]>(CURATOR_API.storageDevices);
  }

  getStorageDevice(deviceId: string): Observable<StorageDeviceResponse> {
    return this.http.get<StorageDeviceResponse>(CURATOR_API.storageDevicesByDeviceId(deviceId));
  }

  updateStorageDevice(deviceId: string, body: StorageDeviceUpdateRequest): Observable<StorageDeviceResponse> {
    return this.http.patch<StorageDeviceResponse>(CURATOR_API.storageDevicesByDeviceId(deviceId), body);
  }

  deleteStorageDevice(deviceId: string): Observable<void> {
    return this.http.delete<void>(CURATOR_API.storageDevicesByDeviceId(deviceId));
  }

  attachStorageDevice(deviceId: string, consoleId: string): Observable<StorageDeviceResponse> {
    return this.http.put<StorageDeviceResponse>(CURATOR_API.storageDevicesByDeviceIdAttachByConsoleId(deviceId, consoleId), {});
  }

  detachStorageDevice(deviceId: string): Observable<StorageDeviceResponse> {
    return this.http.delete<StorageDeviceResponse>(CURATOR_API.storageDevicesByDeviceIdAttach(deviceId));
  }

  setStorageDeviceInstall(
    deviceId: string,
    gameId: string,
    installed: boolean,
  ): Observable<StorageDeviceInstallResponse> {
    return this.http.put<StorageDeviceInstallResponse>(
      CURATOR_API.storageDevicesByDeviceIdInstallsByGameId(deviceId, gameId),
      { installed },
    );
  }

  getMeasuredSizes(gameId: string): Observable<MeasuredSizeResponse[]> {
    return this.http.get<MeasuredSizeResponse[]>(CURATOR_API.gamesByGameIdMeasuredSizes(gameId));
  }

  setMeasuredSize(gameId: string, platform: string, sizeGb: number): Observable<MeasuredSizeResponse> {
    return this.http.put<MeasuredSizeResponse>(CURATOR_API.gamesByGameIdMeasuredSizesByPlatform(gameId, platform), {
      size_gb: sizeGb,
    });
  }

  refreshLibrary(): Observable<LibraryRefreshResponse> {
    return this.http.post<LibraryRefreshResponse>(CURATOR_API.libraryRefresh, {});
  }

  getLibraryRefreshStatus(runId: string): Observable<LibraryRefreshStatusResponse> {
    return this.http.get<LibraryRefreshStatusResponse>(CURATOR_API.libraryRefreshByRunId(runId));
  }

  getLibrary(query: LibraryQuery = {}): Observable<LibraryPageResponse> {
    return this.http.get<LibraryPageResponse>(CURATOR_API.library, { params: libraryQueryParams(query) });
  }

  manualAddCandidates(q: string, includeStore: boolean, limit: number): Observable<ManualCandidatesResponse> {
    let params = new HttpParams().set(CURATOR_QUERY_PARAMS.q, q).set(CURATOR_QUERY_PARAMS.limit, limit);
    if (includeStore) {
      params = params.set(CURATOR_QUERY_PARAMS.includeStore, true);
    }
    return this.http.get<ManualCandidatesResponse>(CURATOR_API.libraryManualCandidates, { params });
  }

  addManualGame(body: ManualGameRequest): Observable<void> {
    return this.http.post<void>(CURATOR_API.libraryManual, body);
  }

  removeManualGame(gameId: string): Observable<void> {
    return this.http.delete<void>(CURATOR_API.libraryManualByGameId(gameId));
  }

  getLibraryGenres(): Observable<LibraryGenresResponse> {
    return this.http.get<LibraryGenresResponse>(CURATOR_API.libraryGenres);
  }

  getEnrichmentKeyStatus(): Observable<EnrichmentKeyStatusResponse> {
    return this.http.get<EnrichmentKeyStatusResponse>(CURATOR_API.meEnrichmentKeys);
  }

  setRawgKey(apiKey: string): Observable<void> {
    return this.http.put<void>(CURATOR_API.meEnrichmentKeysRawg, { api_key: apiKey });
  }

  deleteRawgKey(): Observable<void> {
    return this.http.delete<void>(CURATOR_API.meEnrichmentKeysRawg);
  }

  setOpenCriticKey(apiKey: string): Observable<void> {
    return this.http.put<void>(CURATOR_API.meEnrichmentKeysOpencritic, { api_key: apiKey });
  }

  deleteOpenCriticKey(): Observable<void> {
    return this.http.delete<void>(CURATOR_API.meEnrichmentKeysOpencritic);
  }

  getPsnPreferences(): Observable<PsnPreferencesResponse> {
    return this.http.get<PsnPreferencesResponse>(CURATOR_API.mePsnPreferences);
  }

  setPsnPreferences(body: PsnPreferencesRequest): Observable<void> {
    return this.http.put<void>(CURATOR_API.mePsnPreferences, body);
  }

  getTrophySummary(): Observable<TrophySummaryResponse> {
    return this.http.get<TrophySummaryResponse>(CURATOR_API.trophiesSummary);
  }

  getIdentity(): Observable<IdentityResponse> {
    return this.http.get<IdentityResponse>(CURATOR_API.identity);
  }

  getPresence(): Observable<PresenceResponse> {
    return this.http.get<PresenceResponse>(CURATOR_API.presence);
  }

  getDevices(): Observable<DevicesResponse> {
    return this.http.get<DevicesResponse>(CURATOR_API.devices);
  }

  getMyActions(): Observable<AccountActionsResponse> {
    return this.http.get<AccountActionsResponse>(CURATOR_API.meActions);
  }

  getProfileSettings(): Observable<ProfileSettingsResponse> {
    return this.http.get<ProfileSettingsResponse>(CURATOR_API.meProfileSettings);
  }

  setProfileSettings(body: ProfileSettingsRequest): Observable<ProfileSettingsResponse> {
    return this.http.put<ProfileSettingsResponse>(CURATOR_API.meProfileSettings, body);
  }

  getRefreshSchedule(): Observable<RefreshScheduleResponse> {
    return this.http.get<RefreshScheduleResponse>(CURATOR_API.meRefreshSchedule);
  }

  setRefreshSchedule(body: RefreshScheduleRequest): Observable<RefreshScheduleResponse> {
    return this.http.put<RefreshScheduleResponse>(CURATOR_API.meRefreshSchedule, body);
  }

  deleteRefreshSchedule(): Observable<void> {
    return this.http.delete<void>(CURATOR_API.meRefreshSchedule);
  }

  listProfileLinkSites(): Observable<ProfileLinkSiteResponse[]> {
    return this.http.get<ProfileLinkSiteResponse[]>(CURATOR_API.meProfileLinkSites);
  }

  getProfileLinks(): Observable<ProfileLinkResponse[]> {
    return this.http.get<ProfileLinkResponse[]>(CURATOR_API.meProfileLinks);
  }

  setProfileLink(siteKey: string, handle: string): Observable<ProfileLinkResponse> {
    return this.http.put<ProfileLinkResponse>(CURATOR_API.meProfileLinksBySiteKey(siteKey), { handle });
  }

  deleteProfileLink(siteKey: string): Observable<void> {
    return this.http.delete<void>(CURATOR_API.meProfileLinksBySiteKey(siteKey));
  }

  getUserProfile(sub: string): Observable<PublicProfileResponse> {
    return this.http.get<PublicProfileResponse>(CURATOR_API.usersBySubProfile(sub));
  }

  followUser(sub: string): Observable<void> {
    return this.http.post<void>(CURATOR_API.usersBySubFollow(sub), {});
  }

  unfollowUser(sub: string): Observable<void> {
    return this.http.delete<void>(CURATOR_API.usersBySubFollow(sub));
  }

  getFollowers(sub: string, limit = ENVIRONMENT.followListPageSize, offset = 0): Observable<FollowListResponse> {
    const params = new HttpParams().set(CURATOR_QUERY_PARAMS.limit, limit).set(CURATOR_QUERY_PARAMS.offset, offset);
    return this.http.get<FollowListResponse>(CURATOR_API.usersBySubFollowers(sub), { params });
  }

  getFollowing(sub: string, limit = ENVIRONMENT.followListPageSize, offset = 0): Observable<FollowListResponse> {
    const params = new HttpParams().set(CURATOR_QUERY_PARAMS.limit, limit).set(CURATOR_QUERY_PARAMS.offset, offset);
    return this.http.get<FollowListResponse>(CURATOR_API.usersBySubFollowing(sub), { params });
  }

  getUserLibrary(sub: string, query: LibraryQuery = {}): Observable<ProfileLibraryPageResponse> {
    return this.http.get<ProfileLibraryPageResponse>(CURATOR_API.usersBySubLibrary(sub), {
      params: libraryQueryParams(query),
    });
  }

  getUserLibraryGenres(sub: string): Observable<LibraryGenresResponse> {
    return this.http.get<LibraryGenresResponse>(CURATOR_API.usersBySubLibraryGenres(sub));
  }

  getUserCollections(sub: string): Observable<ProfileDefinitionResponse[]> {
    return this.http.get<ProfileDefinitionResponse[]>(CURATOR_API.usersBySubCollections(sub));
  }

  getMe(): Observable<MeResponse> {
    return this.http.get<MeResponse>(CURATOR_API.me);
  }

  startEnrichmentRun(): Observable<EnrichmentRunResponse> {
    return this.http.post<EnrichmentRunResponse>(CURATOR_API.enrichmentRuns, {});
  }

  getLatestEnrichmentRun(): Observable<EnrichmentRunStatusResponse> {
    return this.http.get<EnrichmentRunStatusResponse>(CURATOR_API.enrichmentRunsLatest);
  }

  getEnrichmentRunStatus(runId: string): Observable<EnrichmentRunStatusResponse> {
    return this.http.get<EnrichmentRunStatusResponse>(CURATOR_API.enrichmentRunsByRunId(runId));
  }
}
