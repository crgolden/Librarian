import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { CuratorService } from '../curator/curator.service';
import { PublicCollectionResponse } from '../curator/curator.models';
import { ROUTE_PARAMS } from '../app/app-paths';
import { RESOLVED_STATUSES } from '../shared/resolved-status';
import { statusCodeOf } from '../shared/http-status';

export type ResolvedPublicCollection =
  | { status: typeof RESOLVED_STATUSES.ok; collection: PublicCollectionResponse; following: boolean }
  | { status: typeof RESOLVED_STATUSES.notFound }
  | { status: typeof RESOLVED_STATUSES.error };

export const publicCollectionResolver: ResolveFn<ResolvedPublicCollection> = (route: ActivatedRouteSnapshot) => {
  const curator = inject(CuratorService);
  const slug = route.paramMap.get(ROUTE_PARAMS.slug);
  if (!slug) {
    return of<ResolvedPublicCollection>({ status: RESOLVED_STATUSES.notFound });
  }

  return curator.getPublicCollection(slug).pipe(
    switchMap((collection) =>
      forkJoin({
        collection: of(collection),
        followed: curator.listFollowedCollections().pipe(catchError(() => of([]))),
      }),
    ),
    map(({ collection, followed }): ResolvedPublicCollection => ({
      status: RESOLVED_STATUSES.ok,
      collection,
      following: followed.some((definition) => definition.definition_id === collection.definition_id),
    })),
    catchError((err: HttpErrorResponse) =>
      of<ResolvedPublicCollection>(statusCodeOf(err) === HttpStatusCode.NotFound ? { status: RESOLVED_STATUSES.notFound } : { status: RESOLVED_STATUSES.error }),
    ),
  );
};
