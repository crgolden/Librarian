import { Injectable, Signal, computed, inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { ADMIN_CLAIM_VALUE, CLAIM_TYPES } from '../shared/bff-contract';
import { ROOT_SCOPE } from '../shared/injection-scope';

@Injectable({ providedIn: ROOT_SCOPE })
export class AdminService {
  private readonly auth = inject(AuthService);

  public readonly isAdmin: Signal<boolean> = computed(() =>
    this.auth
      .session()
      .some((claim) => claim.type === CLAIM_TYPES.admin && claim.value.toLowerCase() === ADMIN_CLAIM_VALUE),
  );
}
