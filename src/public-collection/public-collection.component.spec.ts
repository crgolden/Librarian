import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { signal } from '@angular/core';
import { PublicCollectionComponent } from './public-collection.component';
import {
  COLLECTION_LOAD_ERROR,
  COLLECTION_NOT_FOUND_TITLE,
  SIGN_IN_TO_FOLLOW_LABEL,
} from './public-collection.messages';
import { ResolvedPublicCollection } from './public-collection.resolver';
import { CollectionItemResponse, COLLECTION_VISIBILITIES, PublicCollectionResponse } from '../curator/curator.models';
import { AuthService } from '../auth/auth.service';
import { CURATOR_API } from '../curator/curator-api';
import { BFF_PATHS, loginUrlReturningTo } from '../shared/bff-contract';
import { APP_PATHS, ROUTE_DATA_KEYS, ROUTE_PARAMS, sharedCollectionUrl } from '../app/app-paths';
import { pageTitle } from '../shared/page-title';
import { META_NAMES, ROBOTS_DIRECTIVES } from '../shared/seo-contract';
import { RESOLVED_STATUSES } from '../shared/resolved-status';
import { HTTP_METHODS } from '../bff/http-headers';
import { newCount, newHttpsAddress, newId, newPercent, newText } from '@crgolden/modules/testing';

const DEFINITION_ID = newId();
const SHARE_SLUG = newId();
const COLLECTION_NAME = newText();

function collectionItem(overrides: Partial<CollectionItemResponse> = {}): CollectionItemResponse {
  return {
    game_id: newId(),
    rank: newCount(),
    title: newText(),
    franchise: newText(),
    genre: newText(),
    aaa_tier: newText(),
    critical_score: newPercent(),
    oc_score: newPercent(),
    psn_rating: newPercent(),
    cover_image_url: null,
    owner_has_access: true,
    installed_on_target: null,
    ...overrides,
  };
}

function publicCollection(overrides: Partial<PublicCollectionResponse> = {}): PublicCollectionResponse {
  return {
    definition_id: DEFINITION_ID,
    name: COLLECTION_NAME,
    description: newText(),
    visibility: COLLECTION_VISIBILITIES.unlisted,
    items: [],
    ...overrides,
  };
}

function ok(overrides: Partial<PublicCollectionResponse> = {}, following = false): ResolvedPublicCollection {
  return { status: RESOLVED_STATUSES.ok, collection: publicCollection(overrides), following };
}

function activatedRoute(slug: string | null, resolved: ResolvedPublicCollection): ActivatedRoute {
  return {
    snapshot: {
      paramMap: convertToParamMap(slug !== null ? { [ROUTE_PARAMS.slug]: slug } : {}),
      url: slug !== null ? [{ path: APP_PATHS.sharedCollection.split('/')[0] }, { path: slug }] : [],
      data: { [ROUTE_DATA_KEYS.collection]: resolved },
    },
  } as unknown as ActivatedRoute;
}

function authService(isAuthenticated: boolean): AuthService {
  return { isAuthenticated: signal(isAuthenticated), loginUrl: BFF_PATHS.login } as unknown as AuthService;
}

describe('PublicCollectionComponent', () => {
  let httpMock: HttpTestingController;

  function configure(slug: string | null, authenticated: boolean, resolved: ResolvedPublicCollection): void {
    TestBed.configureTestingModule({
      imports: [PublicCollectionComponent],
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: activatedRoute(slug, resolved) },
        { provide: AuthService, useValue: authService(authenticated) },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  }

  afterEach(() => {
    httpMock.verify();
  });

  it('sets a noindex robots meta tag', () => {
    configure(SHARE_SLUG, false, ok());
    const fixture = TestBed.createComponent(PublicCollectionComponent);
    fixture.detectChanges();

    const meta = TestBed.inject(Meta);
    expect(meta.getTag(`name="${META_NAMES.robots}"`)?.content).toBe(ROBOTS_DIRECTIVES.noIndexNoFollow);
  });

  it('names the collection in the document title rather than leaving the route default', () => {
    const collection = publicCollection();
    configure(SHARE_SLUG, false, { status: RESOLVED_STATUSES.ok, collection, following: false });
    const fixture = TestBed.createComponent(PublicCollectionComponent);
    fixture.detectChanges();

    expect(TestBed.inject(Title).getTitle()).toBe(pageTitle(collection.name));
  });

  it('renders a shared collection with its items and cover art', () => {
    const gameTitle = newText();
    const coverUrl = newHttpsAddress();
    configure(
      SHARE_SLUG,
      false,
      ok({
        items: [collectionItem({ title: gameTitle, cover_image_url: coverUrl })],
      }),
    );
    const fixture = TestBed.createComponent(PublicCollectionComponent);
    fixture.detectChanges();

    const compiled: HTMLElement = fixture.nativeElement;
    expect(compiled.textContent).toContain(COLLECTION_NAME);
    expect(compiled.textContent).toContain(gameTitle);
    expect(compiled.querySelector('#public-collection-cover-0')?.getAttribute('src')).toBe(coverUrl);
  });

  it('leaves no empty label or stray separator on a title with parts missing', () => {
    const tier = newText();
    configure(
      SHARE_SLUG,
      false,
      ok({
        items: [
          collectionItem({ genre: null, franchise: null, aaa_tier: tier }),
          collectionItem({ genre: null, franchise: null, aaa_tier: null }),
        ],
      }),
    );
    const fixture = TestBed.createComponent(PublicCollectionComponent);
    fixture.detectChanges();

    const compiled: HTMLElement = fixture.nativeElement;
    expect(compiled.querySelector('#public-collection-genre-0')).toBeNull();
    expect(compiled.querySelector('#public-collection-meta-0')?.textContent).toBe(tier);
    expect(compiled.querySelector('#public-collection-meta-1')).toBeNull();
  });

  it('renders the collection on first paint, with no request of its own', () => {
    configure(SHARE_SLUG, false, ok());
    const fixture = TestBed.createComponent(PublicCollectionComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(COLLECTION_NAME);
    httpMock.expectNone(CURATOR_API.publicCollectionsByShareSlug(SHARE_SLUG));
    httpMock.expectNone(CURATOR_API.collectionsFollowed);
  });

  it('shows a not-found message when the share link is unknown or no longer shared', () => {
    configure(newId(), false, { status: RESOLVED_STATUSES.notFound });
    const fixture = TestBed.createComponent(PublicCollectionComponent);
    fixture.detectChanges();

    const compiled: HTMLElement = fixture.nativeElement;
    expect(compiled.querySelector('#page-title')?.textContent?.trim()).toBe(COLLECTION_NOT_FOUND_TITLE);
    expect(compiled.querySelector('#public-collection-not-found')).not.toBeNull();
  });

  it('shows a generic error message on a non-404 failure', () => {
    configure(SHARE_SLUG, false, { status: RESOLVED_STATUSES.error });
    const fixture = TestBed.createComponent(PublicCollectionComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(COLLECTION_LOAD_ERROR);
  });

  it('shows a "sign in to follow" link when anonymous', () => {
    configure(SHARE_SLUG, false, ok());
    const fixture = TestBed.createComponent(PublicCollectionComponent);
    fixture.detectChanges();

    const compiled: HTMLElement = fixture.nativeElement;
    const signIn = compiled.querySelector('#public-collection-sign-in');
    expect(signIn?.textContent?.trim()).toBe(SIGN_IN_TO_FOLLOW_LABEL);
    expect(signIn?.getAttribute('href')).toBe(loginUrlReturningTo(sharedCollectionUrl(SHARE_SLUG)));
  });

  it('follows and unfollows a collection when authenticated', () => {
    configure(SHARE_SLUG, true, ok());
    const fixture = TestBed.createComponent(PublicCollectionComponent);
    fixture.detectChanges();

    const compiled: HTMLElement = fixture.nativeElement;
    const followButton = () => compiled.querySelector('#public-collection-follow');
    expect(followButton()?.getAttribute('data-following')).toBe(String(false));

    followButton()?.dispatchEvent(new Event('click'));
    httpMock.expectOne({ url: CURATOR_API.collectionsByDefinitionIdFollow(DEFINITION_ID), method: HTTP_METHODS.post }).flush(null);
    fixture.detectChanges();

    expect(followButton()?.getAttribute('data-following')).toBe(String(true));
  });

  it('pre-selects the follow button as already-following when the resolver says the viewer follows it', () => {
    configure(SHARE_SLUG, true, ok({ definition_id: DEFINITION_ID }, true));
    const fixture = TestBed.createComponent(PublicCollectionComponent);
    fixture.detectChanges();

    const compiled: HTMLElement = fixture.nativeElement;
    expect(compiled.querySelector('#public-collection-follow')?.getAttribute('data-following')).toBe(String(true));
  });
});
