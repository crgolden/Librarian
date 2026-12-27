import { HttpStatusCode, provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable } from 'rxjs';
import { CATALOG_PAGE_SIZE, catalogGenresResolver, catalogResolver } from './catalog.resolver';
import { CATALOG_PAGE_SIZE_CEILING, CATALOG_QUERY_PARAMS } from './catalog.query';
import { CatalogGamesResponse, CATALOG_SORT_FIELDS, CONTENT_KINDS, SORT_DIRECTIONS } from '../curator/curator.models';
import { CURATOR_API, CURATOR_QUERY_PARAMS } from '../curator/curator-api';
import { newCount, newPositiveBelow, newSeveralPagesBelow, newText } from '@crgolden/modules/testing';

const NO_TITLES = 0;

const FIRST_OFFSET = 0;

function resolve(queryParams: Record<string, string | number> = {}): Observable<CatalogGamesResponse | null> {
  return TestBed.runInInjectionContext(
    () => catalogResolver({ queryParams } as unknown as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  ) as Observable<CatalogGamesResponse | null>;
}

function resolveGenres(): Observable<string[]> {
  return TestBed.runInInjectionContext(
    () => catalogGenresResolver({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  ) as Observable<string[]>;
}

describe('catalogResolver', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests the first page when the URL names none', () => {
    let resolved: CatalogGamesResponse | null | undefined;
    resolve().subscribe((value) => (resolved = value));

    const req = httpMock.expectOne((r) => r.url === CURATOR_API.catalogGames);
    expect(req.request.params.get(CURATOR_QUERY_PARAMS.limit)).toBe(String(CATALOG_PAGE_SIZE));
    expect(req.request.params.get(CURATOR_QUERY_PARAMS.offset)).toBe(String(FIRST_OFFSET));
    const answered: CatalogGamesResponse = { games: [], total: NO_TITLES, excluded_owned: NO_TITLES };
    req.flush(answered);

    expect(resolved).toEqual(answered);
  });

  it('server-renders the page the URL asks for, so a shared deep link is not page one', () => {
    const page = newSeveralPagesBelow(CATALOG_PAGE_SIZE_CEILING);
    const pageSize = newPositiveBelow(CATALOG_PAGE_SIZE_CEILING + 1);
    const search = newText();
    resolve({
      [CATALOG_QUERY_PARAMS.page]: page,
      [CATALOG_QUERY_PARAMS.pageSize]: pageSize,
      [CATALOG_QUERY_PARAMS.kind]: CONTENT_KINDS.mediaApp,
      [CATALOG_QUERY_PARAMS.sort]: CATALOG_SORT_FIELDS.price,
      [CATALOG_QUERY_PARAMS.sortDir]: SORT_DIRECTIONS.desc,
      [CATALOG_QUERY_PARAMS.q]: search,
    }).subscribe();

    const req = httpMock.expectOne((r) => r.url === CURATOR_API.catalogGames);
    expect(req.request.params.get(CURATOR_QUERY_PARAMS.limit)).toBe(String(pageSize));
    expect(req.request.params.get(CURATOR_QUERY_PARAMS.offset)).toBe(String((page - 1) * pageSize));
    expect(req.request.params.get(CURATOR_QUERY_PARAMS.kind)).toBe(CONTENT_KINDS.mediaApp);
    expect(req.request.params.get(CURATOR_QUERY_PARAMS.sort)).toBe(CATALOG_SORT_FIELDS.price);
    expect(req.request.params.get(CURATOR_QUERY_PARAMS.sortDir)).toBe(SORT_DIRECTIONS.desc);
    expect(req.request.params.get(CURATOR_QUERY_PARAMS.q)).toBe(search);
    req.flush({ games: [], total: NO_TITLES });
  });

  it('ignores a page size above the ceiling rather than sending Curator a 422', () => {
    resolve({ [CATALOG_QUERY_PARAMS.pageSize]: CATALOG_PAGE_SIZE_CEILING + newCount() }).subscribe();

    const req = httpMock.expectOne((r) => r.url === CURATOR_API.catalogGames);
    expect(req.request.params.get(CURATOR_QUERY_PARAMS.limit)).toBe(String(CATALOG_PAGE_SIZE_CEILING));
    req.flush({ games: [], total: NO_TITLES });
  });

  it('ignores a page that is not a positive whole number', () => {
    resolve({ [CATALOG_QUERY_PARAMS.page]: -newCount() }).subscribe();

    const req = httpMock.expectOne((r) => r.url === CURATOR_API.catalogGames);
    expect(req.request.params.get(CURATOR_QUERY_PARAMS.offset)).toBe(String(FIRST_OFFSET));
    req.flush({ games: [], total: NO_TITLES });
  });

  it('resolves to null rather than failing the navigation when the request errors', () => {
    let resolved: CatalogGamesResponse | null | undefined;
    resolve().subscribe((value) => (resolved = value));

    httpMock
      .expectOne((r) => r.url === CURATOR_API.catalogGames)
      .flush(null, { status: HttpStatusCode.InternalServerError, statusText: HttpStatusCode[HttpStatusCode.InternalServerError] });

    expect(resolved).toBeNull();
  });
});

describe('catalogGenresResolver', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('unwraps the response to the bare list of genre names', () => {
    let resolved: string[] | undefined;
    resolveGenres().subscribe((value) => (resolved = value));

    const genres = [newText(), newText()];
    httpMock
      .expectOne((r) => r.url === CURATOR_API.catalogGenres)
      .flush({ genres });

    expect(resolved).toEqual(genres);
  });

  it('resolves to an empty list rather than taking the catalog page down with it', () => {
    let resolved: string[] | undefined;
    resolveGenres().subscribe((value) => (resolved = value));

    httpMock
      .expectOne((r) => r.url === CURATOR_API.catalogGenres)
      .flush(null, { status: HttpStatusCode.InternalServerError, statusText: HttpStatusCode[HttpStatusCode.InternalServerError] });

    expect(resolved).toEqual([]);
  });
});
