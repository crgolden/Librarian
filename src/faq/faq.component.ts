import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CardDirective, PageSectionDirective } from '@crgolden/modules/primitives';
import { PageTocComponent } from '../app/shared/toc/page-toc.component';
import { APP_URLS } from '../app/app-paths';
import { SOURCE_REPOSITORIES } from '../shared/source-repositories';

const TEMPLATE_URL = './faq.component.html';

@Component({
  selector: 'app-faq',
  imports: [RouterLink, PageTocComponent, CardDirective, PageSectionDirective],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FaqComponent {
  protected readonly appUrls = APP_URLS;
  protected readonly sourceRepositories = SOURCE_REPOSITORIES;
}
