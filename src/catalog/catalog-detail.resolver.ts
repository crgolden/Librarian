import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { CuratorService } from '../curator/curator.service';
import { GameSummaryResponse, PublicCollectionSummaryResponse } from '../curator/curator.models';
import { ROUTE_PARAMS } from '../app/app-paths';
import { RESOLVED_STATUSES } from '../shared/resolved-status';
import { statusCodeOf } from '../shared/http-status';

export type ResolvedCatalogGame =
  | { status: typeof RESOLVED_STATUSES.ok; game: GameSummaryResponse; collections: PublicCollectionSummaryResponse[] }
  | { status: typeof RESOLVED_STATUSES.notFound }
  | { status: typeof RESOLVED_STATUSES.error };

export const catalogDetailResolver: ResolveFn<ResolvedCatalogGame> = (route: ActivatedRouteSnapshot) => {
  const curator = inject(CuratorService);
  const gameId = route.paramMap.get(ROUTE_PARAMS.gameId);
  if (gameId === null) {
    return of<ResolvedCatalogGame>({ status: RESOLVED_STATUSES.notFound });
  }

  const collections = curator
    .getCatalogGameCollections(gameId)
    .pipe(catchError(() => of({ collections: [] as PublicCollectionSummaryResponse[], total: 0 })));

  return forkJoin({ game: curator.getCatalogGame(gameId), collections }).pipe(
    map((data): ResolvedCatalogGame => ({ status: RESOLVED_STATUSES.ok, game: data.game, collections: data.collections.collections })),
    catchError((err: HttpErrorResponse) =>
      of<ResolvedCatalogGame>(statusCodeOf(err) === HttpStatusCode.NotFound ? { status: RESOLVED_STATUSES.notFound } : { status: RESOLVED_STATUSES.error }),
    ),
  );
};
