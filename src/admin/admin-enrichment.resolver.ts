import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { CuratorService } from '../curator/curator.service';
import { EnrichmentRunStatusResponse } from '../curator/curator.models';
import { RESOLVED_STATUSES } from '../shared/resolved-status';
import { statusCodeOf } from '../shared/http-status';

export type ResolvedEnrichmentRun =
  | { status: typeof RESOLVED_STATUSES.ok; run: EnrichmentRunStatusResponse }
  | { status: typeof RESOLVED_STATUSES.none }
  | { status: typeof RESOLVED_STATUSES.error };

export const latestEnrichmentRunResolver: ResolveFn<ResolvedEnrichmentRun> = () => {
  const curator = inject(CuratorService);

  return curator.getLatestEnrichmentRun().pipe(
    map((run): ResolvedEnrichmentRun => ({ status: RESOLVED_STATUSES.ok, run })),
    catchError((err: HttpErrorResponse) =>
      of<ResolvedEnrichmentRun>(statusCodeOf(err) === HttpStatusCode.NotFound ? { status: RESOLVED_STATUSES.none } : { status: RESOLVED_STATUSES.error }),
    ),
  );
};
