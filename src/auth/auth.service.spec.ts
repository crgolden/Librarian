import { TestBed } from '@angular/core/testing';
import { HttpStatusCode, provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import type { Claim } from './claim';
import { FETCHES_SESSION_ON_STARTUP } from './session-fetch';
import { BFF_USER_RELATIVE_PATH, BFF_PATHS, CLAIM_TYPES, SID_QUERY_PARAMETER } from '../shared/bff-contract';
import { HTTP_METHODS } from '../bff/http-headers';
import { newEmailAddress, newHttpsAddress, newId, newText } from '@crgolden/modules/testing';

const SUB = newId();
const USERNAME = newText();
const EMAIL = newEmailAddress();
const PICTURE_URL = newHttpsAddress();
const PROVIDER_SID = newId();
const FIRST_NAME = newText();
const SECOND_NAME = newText();

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('reports anonymous state before initialize() has ever been called', () => {
    expect(service.isAuthenticated()).toBe(false);
    expect(service.isAnonymous()).toBe(true);
    expect(service.session()).toEqual([]);
    expect(service.username()).toBeNull();
    expect(service.email()).toBeNull();
    expect(service.picture()).toBeNull();
    expect(service.logoutUrl()).toBeNull();
  });

  it('populates every claim signal after a successful /bff/user fetch', () => {
    const claims: Claim[] = [
      { type: CLAIM_TYPES.sub, value: SUB },
      { type: CLAIM_TYPES.name, value: USERNAME },
      { type: CLAIM_TYPES.email, value: EMAIL },
      { type: CLAIM_TYPES.picture, value: PICTURE_URL },
      { type: CLAIM_TYPES.logoutUrl, value: `${BFF_PATHS.logout}?${SID_QUERY_PARAMETER}=${PROVIDER_SID}` },
    ];

    let resolved: Claim[] | undefined;
    service.initialize().subscribe((session) => (resolved = session));

    const req = httpMock.expectOne(BFF_USER_RELATIVE_PATH);
    expect(req.request.method).toBe(HTTP_METHODS.get);
    req.flush(claims);

    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAnonymous()).toBe(false);
    expect(service.session()).toEqual(claims);
    expect(service.username()).toBe(USERNAME);
    expect(service.email()).toBe(EMAIL);
    expect(service.picture()).toBe(PICTURE_URL);
    expect(service.logoutUrl()).toBe(`${BFF_PATHS.logout}?${SID_QUERY_PARAMETER}=${PROVIDER_SID}`);
    expect(resolved).toEqual(claims);
  });

  it('asks /bff/user outside the transfer cache, so the browser always reads its own session', () => {
    service.initialize().subscribe();

    const req = httpMock.expectOne(BFF_USER_RELATIVE_PATH);
    expect(req.request.transferCache).toBe(false);
    req.flush(null);
  });

  it('falls back to null for name/email/picture/logout claims that are absent', () => {
    service.initialize().subscribe();
    httpMock.expectOne(BFF_USER_RELATIVE_PATH).flush([{ type: CLAIM_TYPES.sub, value: SUB }]);

    expect(service.username()).toBeNull();
    expect(service.email()).toBeNull();
    expect(service.picture()).toBeNull();
    expect(service.logoutUrl()).toBeNull();
  });

  it('reports anonymous state for the null body /bff/user answers a visitor with no session', () => {
    let resolved: Claim[] | undefined;
    service.initialize().subscribe((session) => (resolved = session));

    httpMock.expectOne(BFF_USER_RELATIVE_PATH).flush(null);

    expect(service.isAuthenticated()).toBe(false);
    expect(service.isAnonymous()).toBe(true);
    expect(service.session()).toEqual([]);
    expect(resolved).toEqual([]);
  });

  it('reports anonymous state when /bff/user responds with an error (e.g. 401)', () => {
    let resolved: Claim[] | undefined;
    service.initialize().subscribe((session) => (resolved = session));

    httpMock.expectOne(BFF_USER_RELATIVE_PATH).flush(null, { status: HttpStatusCode.Unauthorized, statusText: HttpStatusCode[HttpStatusCode.Unauthorized] });

    expect(service.isAuthenticated()).toBe(false);
    expect(service.isAnonymous()).toBe(true);
    expect(service.session()).toEqual([]);
    expect(resolved).toEqual([]);
  });

  it('refresh() re-fetches the session and updates every dependent signal', () => {
    service.initialize().subscribe();
    httpMock.expectOne(BFF_USER_RELATIVE_PATH).flush([{ type: CLAIM_TYPES.name, value: FIRST_NAME }]);
    expect(service.username()).toBe(FIRST_NAME);

    service.refresh();
    httpMock.expectOne(BFF_USER_RELATIVE_PATH).flush([{ type: CLAIM_TYPES.name, value: SECOND_NAME }]);
    expect(service.username()).toBe(SECOND_NAME);
  });

  it('fetches the session by default, so a browser and a rendered request both ask /bff/user', () => {
    expect(TestBed.inject(FETCHES_SESSION_ON_STARTUP)).toBe(true);
  });
});

describe('AuthService while the startup session fetch is off', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: FETCHES_SESSION_ON_STARTUP, useValue: false },
      ],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('initialize asks /bff/user nothing and leaves the visitor anonymous', () => {
    let result: Claim[] | null = null;
    service.initialize().subscribe(session => (result = session));
    httpMock.expectNone(BFF_USER_RELATIVE_PATH);
    expect(result).toEqual([]);
    expect(service.isAnonymous()).toBe(true);
  });
});
