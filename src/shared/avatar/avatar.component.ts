import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

const DEFAULT_SIZE_PX = 28;

const SIZE_INPUT = 'size';

const WIDTH_BINDING = '[style.width.px]';

const HEIGHT_BINDING = '[style.height.px]';

const TEMPLATE_URL = './avatar.component.html';

@Component({
  selector: 'app-avatar',
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0 overflow-hidden rounded-full', [WIDTH_BINDING]: SIZE_INPUT, [HEIGHT_BINDING]: SIZE_INPUT },
})
export class AvatarComponent {
  @Input({ required: true }) sub: string | null = null;
  @Input() alt: string | null = null;
  @Input() size = DEFAULT_SIZE_PX;

  @Input() set pictureUrl(value: string | null) {
    this.resolvedSrc = value;
  }

  protected resolvedSrc: string | null = null;

  protected get src(): string | null {
    if (this.resolvedSrc !== null) {
      return this.resolvedSrc;
    }
    if (this.sub === null) {
      return null;
    }
    return `/bff/avatar/${encodeURIComponent(this.sub)}`;
  }
}
