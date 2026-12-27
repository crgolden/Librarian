import { ApplicationConfig, inject, provideAppInitializer, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  provideClientHydration,
  withEventReplay,
  withHttpTransferCacheOptions,
  withNoIncrementalHydration,
} from '@angular/platform-browser';
import { provideNgIconsConfig } from '@ng-icons/core';
import { routes } from './app.routes';
import { appInterceptor } from './app.interceptor';
import { provideBrowserScrollRestorationWhenLeavingTheDocument } from '@crgolden/modules/angular';
import { AuthService } from '../auth/auth.service';

const SCROLLING_ENABLED = 'enabled';

const ICON_SIZE = '1.5rem';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideClientHydration(
      withEventReplay(),
      withNoIncrementalHydration(),
      withHttpTransferCacheOptions({ includeRequestsWithCredentials: true, includeRequestsWithAuthHeaders: true }),
    ),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: SCROLLING_ENABLED, anchorScrolling: SCROLLING_ENABLED })),
    provideBrowserScrollRestorationWhenLeavingTheDocument(),
    provideHttpClient(withInterceptors([appInterceptor])),
    provideAppInitializer(() => inject(AuthService).initialize()),
    provideNgIconsConfig({ size: ICON_SIZE }),
  ],
};
