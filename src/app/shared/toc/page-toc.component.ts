import {
  ChangeDetectionStrategy,
  Component,
  Input,
  PLATFORM_ID,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ButtonGhostSmallDirective, CardAccentDirective } from '@crgolden/modules/primitives';
import { StampLabelDirective } from '../../../shared/primitives/typography';

const SCROLL_ALIGNMENT = 'start';

const UNLABELLED_HEADING = 'Section';

const UNLABELLED_HEADING_ID = 'section';

export interface TocItem {
  id: string;
  label: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const TEMPLATE_URL = './page-toc.component.html';

@Component({
  selector: 'app-page-toc',
  imports: [CardAccentDirective, StampLabelDirective, ButtonGhostSmallDirective],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageTocComponent {
  @Input({ required: true }) headingSelector: string | null = null;

  protected readonly items = signal<TocItem[]>([]);

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      afterNextRender(() => this.buildToc());
    }
  }

  protected scrollToId(id: string, event: MouseEvent): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ block: SCROLL_ALIGNMENT });
  }

  private buildToc(): void {
    if (this.headingSelector === null) {
      return;
    }
    const headings = Array.from(document.querySelectorAll<HTMLElement>(this.headingSelector));
    const seen = new Set<string>();
    const items: TocItem[] = headings.map((heading) => {
      const label = heading.textContent?.trim() ?? UNLABELLED_HEADING;
      const base = heading.id || slugify(label) || UNLABELLED_HEADING_ID;
      let id = base;
      let suffix = 1;
      while (seen.has(id)) {
        id = `${base}-${suffix++}`;
      }
      seen.add(id);
      heading.id = id;
      return { id, label };
    });
    this.items.set(items);
  }
}
