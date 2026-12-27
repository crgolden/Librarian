import { constants } from 'node:http2';
import { test, expect } from '@playwright/test';
import { E2E_CONTRACT, identityCookies } from '../fixtures';
import { CONTROL_ROUTES } from '../mocks/control-routes';
import { BFF_PATHS, CLAIM_TYPES, CSRF_HEADER, CSRF_HEADER_VALUE } from '../../src/shared/bff-contract';
import { HTTP_METHODS } from '../../src/bff/http-headers';
import { MOCK_CURATOR_ORIGIN, MOCK_OIDC_COOKIE_URL } from '../mocks/mock-endpoints';
import e2eSettings from '../e2e-settings.json';

const STALE_SERVER_HINT =
  `If a previous run left processes on ports ${e2eSettings.ports.ssr}/${e2eSettings.ports.mockCurator}/${e2eSettings.ports.mockOidc}, stop them and re-run. See TESTING.md.`;

test('mock Curator control API accepts a reset', async () => {
  const response = await fetch(`${MOCK_CURATOR_ORIGIN}${CONTROL_ROUTES.reset}`, { method: HTTP_METHODS.post });

  expect(
    response.ok,
    `Mock Curator on ${MOCK_CURATOR_ORIGIN} answered ${CONTROL_ROUTES.reset} with ${response.status}. Every test seeds through this endpoint. ${STALE_SERVER_HINT}`,
  ).toBe(true);
});

test('a real /bff/login round trip establishes a session for the default identity', async ({ page }) => {
  await page.context().addCookies(identityCookies({ sub: E2E_CONTRACT.defaultSub }));

  const login = await page.goto(BFF_PATHS.login);

  expect(
    login?.status(),
    `GET /bff/login finished at ${login?.url()} with status ${login?.status()}. A 500 means the BFF could not complete OIDC discovery against the mock provider on ${MOCK_OIDC_COOKIE_URL}, which is what a stale SSR server trusting a since-regenerated certificate looks like. ${STALE_SERVER_HINT}`,
  ).toBe(constants.HTTP_STATUS_OK);

  const user = await page.request.get(BFF_PATHS.user, { headers: { [CSRF_HEADER]: CSRF_HEADER_VALUE } });

  expect(
    user.status(),
    `GET /bff/user returned ${user.status()} after a completed /bff/login round trip. ${STALE_SERVER_HINT}`,
  ).toBe(constants.HTTP_STATUS_OK);

  const claims = (await user.json()) as { type: string; value: string }[] | null;

  expect(
    claims,
    `GET /bff/user answered null (no session) after a completed /bff/login round trip, so no session cookie was issued. Left unchecked this surfaces as every authenticated test timing out on a nav locator against the anonymous shell. ${STALE_SERVER_HINT}`,
  ).not.toBeNull();

  const sub = claims?.find(claim => claim.type === CLAIM_TYPES.sub)?.value;

  expect(
    sub,
    `The session carries sub "${sub}" rather than "${E2E_CONTRACT.defaultSub}", so the mock provider is not honouring the identity cookie and every seeded fixture would be attributed to the wrong user.`,
  ).toBe(E2E_CONTRACT.defaultSub);
});
