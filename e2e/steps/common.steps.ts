import { E2E_CONTRACT, applyAnonymousRoutes, applyAuthRoutes } from '../fixtures.js';
import { Given } from './fixtures.js';

Given('I am a visitor', async ({ page }) => {
  await applyAnonymousRoutes(page);
});

Given('I am signed in', async ({ page }) => {
  await applyAuthRoutes(page, { sub: E2E_CONTRACT.defaultSub });
});
