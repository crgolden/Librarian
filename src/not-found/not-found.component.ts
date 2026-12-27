import { HttpStatusCode } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, RESPONSE_INIT } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { PageSectionDirective } from '@crgolden/modules/primitives';
import { APP_URLS } from '../app/app-paths';
import { META_NAMES, ROBOTS_DIRECTIVES } from '../shared/seo-contract';

const TEMPLATE_URL = './not-found.component.html';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, PageSectionDirective],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {
  protected readonly appUrls = APP_URLS;

  private readonly responseInit = inject(RESPONSE_INIT);
  private readonly meta = inject(Meta);

  constructor() {
    if (this.responseInit !== null) {
      this.responseInit.status = HttpStatusCode.NotFound;
    }

    this.meta.updateTag({ name: META_NAMES.robots, content: ROBOTS_DIRECTIVES.noIndex });
  }
}
