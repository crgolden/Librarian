import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { ButtonPrimaryDirective, CardDirective, PageSectionDirective } from '@crgolden/modules/primitives';
import { AuthService } from '../auth/auth.service';
import { CuratorService } from '../curator/curator.service';
import { CollectionItemResponse, PublicCollectionResponse } from '../curator/curator.models';
import { ResolvedPublicCollection } from './public-collection.resolver';
import { APP_URLS, ROUTE_DATA_KEYS, ROUTE_PARAMS, sharedCollectionUrl } from '../app/app-paths';
import { loginUrlReturningTo } from '../shared/bff-contract';
import { metaLineOf } from '../shared/meta-line';
import { pageTitle } from '../shared/page-title';
import { CatalogMetaDirective, CatalogTitleDirective, SpineLabelDirective } from '../shared/primitives/typography';
import { META_NAMES, ROBOTS_DIRECTIVES } from '../shared/seo-contract';
import { RESOLVED_STATUSES } from '../shared/resolved-status';
import {
  COLLECTION_LOAD_ERROR,
  COLLECTION_NOT_FOUND_TITLE,
  FOLLOW_UPDATE_ERROR,
  OWN_COLLECTION_FOLLOW_ERROR,
  SIGN_IN_TO_FOLLOW_LABEL,
} from './public-collection.messages';
import { statusCodeOf } from '../shared/http-status';

const TEMPLATE_URL = './public-collection.component.html';

@Component({
  selector: 'app-public-collection',
  imports: [
    ButtonPrimaryDirective,
    CardDirective,
    PageSectionDirective,
    CatalogMetaDirective,
    CatalogTitleDirective,
    SpineLabelDirective,
  ],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicCollectionComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly curator = inject(CuratorService);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);

  protected readonly notFoundTitle = COLLECTION_NOT_FOUND_TITLE;
  protected readonly signInToFollowLabel = SIGN_IN_TO_FOLLOW_LABEL;

  protected readonly notFound = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly collection = signal<PublicCollectionResponse | null>(null);

  protected readonly following = signal(false);
  protected readonly followPending = signal(false);
  protected readonly followError = signal<string | null>(null);

  protected readonly isAuthenticated = this.auth.isAuthenticated;

  ngOnInit(): void {
    this.meta.updateTag({ name: META_NAMES.robots, content: ROBOTS_DIRECTIVES.noIndexNoFollow });

    const resolved = this.route.snapshot.data[ROUTE_DATA_KEYS.collection] as ResolvedPublicCollection;
    if (resolved.status === RESOLVED_STATUSES.notFound) {
      this.notFound.set(true);
      return;
    }
    if (resolved.status === RESOLVED_STATUSES.error) {
      this.error.set(COLLECTION_LOAD_ERROR);
      return;
    }

    this.collection.set(resolved.collection);
    this.title.setTitle(pageTitle(resolved.collection.name));
    this.following.set(resolved.following);
  }

  protected metaLine(item: CollectionItemResponse): string | null {
    return metaLineOf(item.franchise, item.aaa_tier);
  }

  protected returnToUrl(): string {
    const slug = this.route.snapshot.paramMap.get(ROUTE_PARAMS.slug);
    return loginUrlReturningTo(slug === null ? APP_URLS.sharedCollections : sharedCollectionUrl(slug));
  }

  protected toggleFollow(): void {
    const collection = this.collection();
    if (!collection || this.followPending()) {
      return;
    }

    this.followPending.set(true);
    this.followError.set(null);
    const request = this.following()
      ? this.curator.unfollowDefinition(collection.definition_id)
      : this.curator.followDefinition(collection.definition_id);

    request.subscribe({
      next: () => {
        this.followPending.set(false);
        this.following.update((value) => !value);
      },
      error: (err: HttpErrorResponse) => {
        this.followPending.set(false);
        this.followError.set(
          statusCodeOf(err) === HttpStatusCode.BadRequest ? OWN_COLLECTION_FOLLOW_ERROR : FOLLOW_UPDATE_ERROR,
        );
      },
    });
  }
}
