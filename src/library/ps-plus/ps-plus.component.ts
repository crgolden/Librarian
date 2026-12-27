import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CardDirective, PageSectionDirective } from '@crgolden/modules/primitives';
import { PsPlusRotationResponse, PsPlusTitleResponse } from '../../curator/curator.models';
import { BreadcrumbComponent, BreadcrumbItem } from '../../app/shared/breadcrumb/breadcrumb.component';
import { storeProductUrl } from '../../catalog/store-links';
import { ResolvedPsPlusRotation } from './ps-plus.resolver';
import { APP_URLS, ROUTE_DATA_KEYS } from '../../app/app-paths';
import { PAGE_TITLES } from '../../shared/page-title';
import { RESOLVED_STATUSES } from '../../shared/resolved-status';
import { PS_PLUS_LISTS, PS_PLUS_ROTATION_LOAD_ERROR } from '../library.messages';
import { CatalogMetaDirective, CatalogTitleDirective, SpineLabelDirective } from '../../shared/primitives/typography';

export interface RotationList {
  id: string;
  heading: string;
  empty: string;
  titles: PsPlusTitleResponse[];
}

const BREADCRUMB: BreadcrumbItem[] = [{ label: PAGE_TITLES.library, link: [APP_URLS.library] }, { label: PAGE_TITLES.psPlus }];

const TEMPLATE_URL = './ps-plus.component.html';

@Component({
  selector: 'app-ps-plus',
  imports: [
    DatePipe,
    BreadcrumbComponent,
    RouterLink,
    PageSectionDirective,
    CardDirective,
    CatalogMetaDirective,
    CatalogTitleDirective,
    SpineLabelDirective,
  ],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PsPlusComponent implements OnInit {
  protected readonly appUrls = APP_URLS;

  private readonly route = inject(ActivatedRoute);

  protected readonly rotation = signal<PsPlusRotationResponse | null>(null);
  protected readonly notLinked = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly lists = signal<RotationList[]>([]);
  protected readonly breadcrumbItems = BREADCRUMB;

  ngOnInit(): void {
    const resolved = this.route.snapshot.data[ROUTE_DATA_KEYS.rotation] as ResolvedPsPlusRotation;
    if (resolved.status === RESOLVED_STATUSES.notLinked) {
      this.notLinked.set(true);
      return;
    }
    if (resolved.status === RESOLVED_STATUSES.error) {
      this.error.set(PS_PLUS_ROTATION_LOAD_ERROR);
      return;
    }
    this.rotation.set(resolved.rotation);
    this.lists.set([
      { ...PS_PLUS_LISTS.unclaimed, titles: resolved.rotation.unclaimed },
      { ...PS_PLUS_LISTS.leaving, titles: resolved.rotation.leaving },
      { ...PS_PLUS_LISTS.added, titles: resolved.rotation.added },
      { ...PS_PLUS_LISTS.lapsed, titles: resolved.rotation.lapsed },
    ]);
  }

  protected storeUrl(title: PsPlusTitleResponse): string | null {
    return storeProductUrl(title.store_product_id);
  }
}
