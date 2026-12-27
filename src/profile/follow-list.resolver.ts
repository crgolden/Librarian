import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { CuratorService } from '../curator/curator.service';
import { FollowListEntryResponse } from '../curator/curator.models';
import { FOLLOW_LIST_KINDS, ROUTE_PARAMS, type FollowListKind } from '../app/app-paths';
import { RESOLVED_STATUSES } from '../shared/resolved-status';

export type ResolvedFollowList =
  | { status: typeof RESOLVED_STATUSES.ok; entries: FollowListEntryResponse[]; total: number }
  | { status: typeof RESOLVED_STATUSES.noUser }
  | { status: typeof RESOLVED_STATUSES.error };

export function followListResolver(kind: FollowListKind): ResolveFn<ResolvedFollowList> {
  return (route: ActivatedRouteSnapshot) => {
    const curator = inject(CuratorService);
    const auth = inject(AuthService);

    const sub = route.paramMap.get(ROUTE_PARAMS.sub) ?? auth.sub();
    if (sub === null) {
      return of<ResolvedFollowList>({ status: RESOLVED_STATUSES.noUser });
    }

    const request = kind === FOLLOW_LIST_KINDS.followers ? curator.getFollowers(sub) : curator.getFollowing(sub);
    return request.pipe(
      map((response): ResolvedFollowList => ({ status: RESOLVED_STATUSES.ok, entries: response.entries, total: response.total })),
      catchError(() => of<ResolvedFollowList>({ status: RESOLVED_STATUSES.error })),
    );
  };
}
