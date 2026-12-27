import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthService } from '../auth/auth.service';
import { loginUrlReturningTo } from '../shared/bff-contract';
import { APP_URLS } from './app-paths';
import { ANGULAR_PLATFORM_IDS } from '../testing/angular-constants';
import { newHttpsAddress } from '@crgolden/modules/testing';

const STARTING_ADDRESS = newHttpsAddress();

describe('authGuard', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function configure(
    isAuthenticated: boolean,
    extraProviders: { provide: unknown; useValue: unknown }[] = [],
  ): void {
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isAuthenticated: () => isAuthenticated } },
        ...extraProviders,
      ],
    });
  }

  function run(url = APP_URLS.account): boolean {
    return TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    ) as boolean;
  }

  it('allows navigation when the user is authenticated', () => {
    configure(true);

    expect(run()).toBe(true);
  });

  it('redirects to /bff/login with the requested path as returnTo and blocks navigation when the user is anonymous (browser)', () => {
    configure(false);
    const location = { href: STARTING_ADDRESS };
    vi.stubGlobal('location', location);

    expect(run(APP_URLS.account)).toBe(false);
    expect(location.href).toBe(loginUrlReturningTo(APP_URLS.account));
  });

  it('blocks navigation without touching globalThis.location on the server (defensive — guarded routes are always Client-rendered)', () => {
    configure(false, [{ provide: PLATFORM_ID, useValue: ANGULAR_PLATFORM_IDS.server }]);
    const location = { href: STARTING_ADDRESS };
    vi.stubGlobal('location', location);

    expect(run(APP_URLS.account)).toBe(false);
    expect(location.href).toBe(STARTING_ADDRESS);
  });
});
