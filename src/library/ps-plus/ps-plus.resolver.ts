import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { CuratorService } from '../../curator/curator.service';
import { PsPlusRotationResponse } from '../../curator/curator.models';
import { RESOLVED_STATUSES } from '../../shared/resolved-status';
import { statusCodeOf } from '../../shared/http-status';

export type ResolvedPsPlusRotation =
  | { status: typeof RESOLVED_STATUSES.ok; rotation: PsPlusRotationResponse }
  | { status: typeof RESOLVED_STATUSES.notLinked }
  | { status: typeof RESOLVED_STATUSES.error };

export const psPlusRotationResolver: ResolveFn<ResolvedPsPlusRotation> = () => {
  const curator = inject(CuratorService);
  return curator.getPsPlusRotation().pipe(
    map((rotation): ResolvedPsPlusRotation => ({ status: RESOLVED_STATUSES.ok, rotation })),
    catchError((err: HttpErrorResponse) =>
      of<ResolvedPsPlusRotation>(statusCodeOf(err) === HttpStatusCode.NotFound ? { status: RESOLVED_STATUSES.notLinked } : { status: RESOLVED_STATUSES.error }),
    ),
  );
};
