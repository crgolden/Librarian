import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ARIA_ROLES } from '../aria-roles';

const TEMPLATE_URL = './loading-overlay.component.html';

@Component({
  selector: 'app-loading-overlay',
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingOverlayComponent {
  protected readonly ariaRoles = ARIA_ROLES;

  @Input() visible = false;
}
