import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CatalogMetaDirective } from '../../../shared/primitives/typography';
import { PROVIDER_NAMES } from '../../../shared/provider-names';

export const RAWG_HOME_URL = 'https://rawg.io';

const TEMPLATE_URL = './rawg-attribution.component.html';

@Component({
  selector: 'app-rawg-attribution',
  imports: [CatalogMetaDirective],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RawgAttributionComponent {
  protected readonly rawgHomeUrl = RAWG_HOME_URL;
  protected readonly rawgName = PROVIDER_NAMES.rawg;
}
