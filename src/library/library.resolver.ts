import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn } from '@angular/router';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { CuratorService, LibraryQuery } from '../curator/curator.service';
import { LibraryGameResponse, LibraryPageResponse, LIBRARY_SORT_FIELDS, ProfileLibraryGameResponse, ProfileLibraryPageResponse, PsPlusRotationSummaryResponse, RefreshScheduleResponse, SORT_DIRECTIONS, TrophyProgressResponse } from '../curator/curator.models';
import { ROUTE_PARAMS } from '../app/app-paths';
import { RESOLVED_STATUSES } from '../shared/resolved-status';
import { LIBRARY_PAGE_SIZE } from './library.query';
import { statusCodeOf } from '../shared/http-status';

export { LIBRARY_PAGE_SIZE };

const TROPHY_PROGRESS_FIELD = 'trophy_progress';

const HIDDEN_COUNT_FIELD = 'hidden_count';

export type ResolvedLibraryGame = LibraryGameResponse | ProfileLibraryGameResponse;

export type ResolvedLibrary =
  | {
      status: typeof RESOLVED_STATUSES.ok;
      games: ResolvedLibraryGame[];
      total: number;
      genres: string[];
      schedule: RefreshScheduleResponse | null;
      trophyProgress: TrophyProgressResponse | null;
      hiddenCount: number;
      psPlus: PsPlusRotationSummaryResponse | null;
    }
  | { status: typeof RESOLVED_STATUSES.forbidden }
  | { status: typeof RESOLVED_STATUSES.error };

interface ScheduleAndPsPlus {
  schedule: RefreshScheduleResponse | null;
  psPlus: PsPlusRotationSummaryResponse | null;
}

function ownerScheduleAndPsPlus(curator: CuratorService): Observable<ScheduleAndPsPlus> {
  return curator.getRefreshSchedule().pipe(
    catchError(() => of<RefreshScheduleResponse | null>(null)),
    switchMap((schedule) => {
      if (schedule?.ps_plus_watch !== true) {
        return of<ScheduleAndPsPlus>({ schedule, psPlus: null });
      }
      return curator.getPsPlusRotationSummary().pipe(
        catchError(() => of<PsPlusRotationSummaryResponse | null>(null)),
        map((psPlus): ScheduleAndPsPlus => ({ schedule, psPlus })),
      );
    }),
  );
}

export function trophyProgressOf(page: LibraryPageResponse | ProfileLibraryPageResponse): TrophyProgressResponse | null {
  return TROPHY_PROGRESS_FIELD in page ? page.trophy_progress : null;
}

export function hiddenCountOf(page: LibraryPageResponse | ProfileLibraryPageResponse): number {
  return HIDDEN_COUNT_FIELD in page ? page.hidden_count : 0;
}

export const initialLibraryQuery: LibraryQuery = {
  sort: LIBRARY_SORT_FIELDS.title,
  sortDir: SORT_DIRECTIONS.asc,
  limit: LIBRARY_PAGE_SIZE,
  offset: 0,
};

export const libraryResolver: ResolveFn<ResolvedLibrary> = (route: ActivatedRouteSnapshot) => {
  const curator = inject(CuratorService);
  const sub = route.paramMap.get(ROUTE_PARAMS.sub);

  const games =
    sub !== null ? curator.getUserLibrary(sub, initialLibraryQuery) : curator.getLibrary(initialLibraryQuery);
  const genres = (sub !== null ? curator.getUserLibraryGenres(sub) : curator.getLibraryGenres()).pipe(
    catchError(() => of({ genres: [] })),
  );
  const scheduleAndPsPlus =
    sub !== null ? of<ScheduleAndPsPlus>({ schedule: null, psPlus: null }) : ownerScheduleAndPsPlus(curator);

  return forkJoin({ games, genres, scheduleAndPsPlus }).pipe(
    map(
      (data): ResolvedLibrary => ({
        status: RESOLVED_STATUSES.ok,
        games: data.games.games,
        total: data.games.total,
        genres: data.genres.genres,
        schedule: data.scheduleAndPsPlus.schedule,
        trophyProgress: trophyProgressOf(data.games),
        hiddenCount: hiddenCountOf(data.games),
        psPlus: data.scheduleAndPsPlus.psPlus,
      }),
    ),
    catchError((err: HttpErrorResponse) =>
      of<ResolvedLibrary>(statusCodeOf(err) === HttpStatusCode.Forbidden ? { status: RESOLVED_STATUSES.forbidden } : { status: RESOLVED_STATUSES.error }),
    ),
  );
};
