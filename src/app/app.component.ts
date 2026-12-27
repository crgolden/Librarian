import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { PageContainerDirective } from '@crgolden/modules/primitives';
import { AuthService } from '../auth/auth.service';
import { AvatarComponent } from '../shared/avatar/avatar.component';
import { SiteNavComponent } from './nav/site-nav.component';
import { APP_URLS } from './app-paths';
import { ANONYMOUS_USER_LABEL, SIGNED_IN_ACCOUNT_LABEL } from './app.messages';

const TEMPLATE_URL = './app.component.html';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, SiteNavComponent, AvatarComponent, PageContainerDirective],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  protected readonly appUrls = APP_URLS;
  protected readonly signedInAccountLabel = SIGNED_IN_ACCOUNT_LABEL;
  protected readonly anonymousUserLabel = ANONYMOUS_USER_LABEL;

  protected readonly auth = inject(AuthService);
}
