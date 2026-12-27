import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonGhostDirective, ButtonPrimaryDirective, PageSectionDirective } from '@crgolden/modules/primitives';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideFolderOpen,
  lucideLibraryBig,
  lucideLink,
  lucideMedal,
  lucideStamp,
  lucideTrophy,
  lucideUserPlus,
  lucideUsers,
} from '@ng-icons/lucide';
import { AuthService } from '../auth/auth.service';
import { CuratorService } from '../curator/curator.service';
import { PublicProfileResponse } from '../curator/curator.models';
import { ResolvedProfile } from './profile.resolver';
import { AvatarComponent } from '../shared/avatar/avatar.component';
import { CatalogMetaDirective, StampLabelDirective } from '../shared/primitives/typography';
import { APP_URLS, FOLLOW_LIST_KINDS, ROUTE_DATA_KEYS, ROUTE_PARAMS } from '../app/app-paths';
import { META_NAMES, ROBOTS_DIRECTIVES } from '../shared/seo-contract';
import {
  FOLLOW_USER_ERROR,
  FRIEND_REQUEST_ERROR,
  PROFILE_LOAD_ERROR,
  PSN_ACCOUNT_FALLBACK_NAME,
  SIGNED_IN_USER_UNKNOWN_ERROR,
  STAT_TILE_CAPTIONS,
  TROPHIES_OFF_NOTICE,
  UNFOLLOW_USER_ERROR,
  UNLINKED_USER_NAME,
  statTileAccessibleName,
} from './profile.messages';
import { RESOLVED_STATUSES } from '../shared/resolved-status';

const TEMPLATE_URL = './profile-view.component.html';

@Component({
  selector: 'app-profile-view',
  imports: [
    DatePipe,
    NgIcon,
    RouterLink,
    AvatarComponent,
    ButtonGhostDirective,
    ButtonPrimaryDirective,
    PageSectionDirective,
    CatalogMetaDirective,
    StampLabelDirective,
  ],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
  viewProviders: [
    provideIcons({
      lucideFolderOpen,
      lucideLibraryBig,
      lucideLink,
      lucideMedal,
      lucideStamp,
      lucideTrophy,
      lucideUserPlus,
      lucideUsers,
    }),
  ],
})
export class ProfileViewComponent implements OnInit {
  protected readonly appUrls = APP_URLS;
  protected readonly trophiesOffNotice = TROPHIES_OFF_NOTICE;

  private readonly route = inject(ActivatedRoute);
  private readonly curator = inject(CuratorService);
  private readonly meta = inject(Meta);
  protected readonly auth = inject(AuthService);

  protected ownPictureFor(profile: PublicProfileResponse): string | null {
    return profile.viewer_is_owner ? this.auth.picture() : null;
  }

  protected readonly profile = signal<PublicProfileResponse | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly followBusy = signal(false);
  protected readonly followError = signal<string | null>(null);

  protected readonly viewerMayAddFriend = signal(false);
  protected readonly confirmingFriendRequest = signal(false);
  protected readonly friendRequestBusy = signal(false);
  protected readonly friendRequestSent = signal(false);
  protected readonly friendRequestError = signal<string | null>(null);

  protected readonly followersLink = signal<string[]>([APP_URLS.profile, FOLLOW_LIST_KINDS.followers]);
  protected readonly followingLink = signal<string[]>([APP_URLS.profile, FOLLOW_LIST_KINDS.following]);
  protected readonly libraryLink = signal<string[]>([APP_URLS.library]);
  protected readonly collectionsLink = signal<string[]>([APP_URLS.collections]);

  ngOnInit(): void {
    this.meta.updateTag({ name: META_NAMES.robots, content: ROBOTS_DIRECTIVES.noIndexNoFollow });

    const routeSub = this.route.snapshot.paramMap.get(ROUTE_PARAMS.sub);
    if (routeSub !== null) {
      this.followersLink.set([APP_URLS.users, routeSub, FOLLOW_LIST_KINDS.followers]);
      this.followingLink.set([APP_URLS.users, routeSub, FOLLOW_LIST_KINDS.following]);
      this.libraryLink.set([APP_URLS.library, routeSub]);
      this.collectionsLink.set([APP_URLS.collections, routeSub]);
    }

    const resolved = this.route.snapshot.data[ROUTE_DATA_KEYS.profile] as ResolvedProfile;
    if (resolved.status === RESOLVED_STATUSES.noUser) {
      this.loadError.set(SIGNED_IN_USER_UNKNOWN_ERROR);
      return;
    }
    if (resolved.status === RESOLVED_STATUSES.error) {
      this.loadError.set(PROFILE_LOAD_ERROR);
      return;
    }

    this.profile.set(resolved.profile);
    this.viewerMayAddFriend.set(
      !resolved.profile.viewer_is_owner &&
        resolved.profile.identity?.online_id !== undefined &&
        resolved.viewerPreferences?.allow_friend_writes === true,
    );
  }

  protected startFriendRequest(): void {
    this.confirmingFriendRequest.set(true);
    this.friendRequestError.set(null);
  }

  protected cancelFriendRequest(): void {
    this.confirmingFriendRequest.set(false);
  }

  protected sendFriendRequest(): void {
    const onlineId = this.profile()?.identity?.online_id;
    if (onlineId === undefined) {
      return;
    }
    this.friendRequestBusy.set(true);
    this.friendRequestError.set(null);
    this.curator.sendFriendRequest(onlineId).subscribe({
      next: () => {
        this.friendRequestBusy.set(false);
        this.confirmingFriendRequest.set(false);
        this.friendRequestSent.set(true);
      },
      error: () => {
        this.friendRequestBusy.set(false);
        this.friendRequestError.set(FRIEND_REQUEST_ERROR);
      },
    });
  }

  protected displayName(profile: PublicProfileResponse): string {
    return profile.identity?.online_id ?? (profile.psn_account_id ? PSN_ACCOUNT_FALLBACK_NAME : UNLINKED_USER_NAME);
  }

  protected readonly captions = STAT_TILE_CAPTIONS;
  protected readonly tileName = statTileAccessibleName;

  protected trophiesEarnedTotal(profile: PublicProfileResponse): number {
    const earned = profile.trophies?.earned;
    if (!earned) {
      return 0;
    }
    return earned.bronze + earned.silver + earned.gold + earned.platinum;
  }

  protected follow(): void {
    const profile = this.profile();
    if (!profile) {
      return;
    }
    this.followBusy.set(true);
    this.followError.set(null);
    this.curator.followUser(profile.sub).subscribe({
      next: () => {
        this.followBusy.set(false);
        this.profile.set({
          ...profile,
          viewer_is_following: true,
          follower_count: profile.follower_count + 1,
        });
      },
      error: () => {
        this.followBusy.set(false);
        this.followError.set(FOLLOW_USER_ERROR);
      },
    });
  }

  protected unfollow(): void {
    const profile = this.profile();
    if (!profile) {
      return;
    }
    this.followBusy.set(true);
    this.followError.set(null);
    this.curator.unfollowUser(profile.sub).subscribe({
      next: () => {
        this.followBusy.set(false);
        this.profile.set({
          ...profile,
          viewer_is_following: false,
          follower_count: Math.max(0, profile.follower_count - 1),
        });
      },
      error: () => {
        this.followBusy.set(false);
        this.followError.set(UNFOLLOW_USER_ERROR);
      },
    });
  }
}
