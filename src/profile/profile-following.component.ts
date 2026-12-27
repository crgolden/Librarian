import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CardDirective, PageSectionDirective } from '@crgolden/modules/primitives';
import { FollowListEntryResponse } from '../curator/curator.models';
import { ResolvedFollowList } from './follow-list.resolver';
import { BreadcrumbComponent, BreadcrumbItem } from '../app/shared/breadcrumb/breadcrumb.component';
import { AvatarComponent } from '../shared/avatar/avatar.component';
import { CatalogMetaDirective } from '../shared/primitives/typography';
import { APP_URLS, ROUTE_DATA_KEYS, ROUTE_PARAMS } from '../app/app-paths';
import { META_NAMES, ROBOTS_DIRECTIVES } from '../shared/seo-contract';
import { FOLLOWING_LOAD_ERROR, SIGNED_IN_USER_UNKNOWN_ERROR, UNLINKED_USER_NAME } from './profile.messages';
import { PAGE_TITLES } from '../shared/page-title';
import { RESOLVED_STATUSES } from '../shared/resolved-status';

const TEMPLATE_URL = './profile-following.component.html';

@Component({
  selector: 'app-profile-following',
  imports: [RouterLink, DatePipe, BreadcrumbComponent, AvatarComponent, CardDirective, PageSectionDirective, CatalogMetaDirective],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileFollowingComponent implements OnInit {
  protected readonly appUrls = APP_URLS;
  protected readonly unlinkedUserName = UNLINKED_USER_NAME;

  private readonly route = inject(ActivatedRoute);
  private readonly meta = inject(Meta);

  protected readonly entries = signal<FollowListEntryResponse[]>([]);
  protected readonly total = signal(0);
  protected readonly loadError = signal<string | null>(null);
  protected readonly breadcrumbItems = signal<BreadcrumbItem[]>([]);

  ngOnInit(): void {
    this.meta.updateTag({ name: META_NAMES.robots, content: ROBOTS_DIRECTIVES.noIndexNoFollow });

    const routeSub = this.route.snapshot.paramMap.get(ROUTE_PARAMS.sub);
    this.breadcrumbItems.set([
      { label: PAGE_TITLES.profile, link: routeSub ? [APP_URLS.users, routeSub] : [APP_URLS.profile] },
      { label: PAGE_TITLES.following },
    ]);

    const resolved = this.route.snapshot.data[ROUTE_DATA_KEYS.following] as ResolvedFollowList;
    if (resolved.status === RESOLVED_STATUSES.noUser) {
      this.loadError.set(SIGNED_IN_USER_UNKNOWN_ERROR);
      return;
    }
    if (resolved.status === RESOLVED_STATUSES.error) {
      this.loadError.set(FOLLOWING_LOAD_ERROR);
      return;
    }

    this.entries.set(resolved.entries);
    this.total.set(resolved.total);
  }
}
