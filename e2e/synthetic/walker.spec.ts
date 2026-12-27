import { loginWithPasskey, resolveSeed, resolveStepBudget, toCredentialSlot, walk } from '@crgolden/modules/synthetic-walker';
import { expect, test } from '@playwright/test';
import { librarianActions } from './actions';
import walkerSettings from './walker-settings.json';
import { APP_URLS } from '../../src/app/app-paths';
import { BFF_PATHS, RETURN_TO_PARAMETER } from '../../src/shared/bff-contract';

test.describe('Synthetic walker', () => {
  for (const { slot, role, administers } of walkerSettings.journeys) {
    test(`walks the deployed app as an ${role} with a seeded random journey`, async ({ page }, testInfo) => {
      const seed = resolveSeed();
      const steps = resolveStepBudget(walkerSettings.stepBudget);
      await loginWithPasskey(page, {
        slot: toCredentialSlot(slot),
        loginPath: BFF_PATHS.login,
        returnParam: RETURN_TO_PARAMETER,
        returnPath: APP_URLS.home,
      });

      await page.goto(APP_URLS.adminEnrichment);
      const startEnrichment = page.locator('#enrichment-start');
      if (administers) {
        await expect(startEnrichment, `${role} should be offered the enrichment control`).toBeVisible();
      } else {
        await expect(startEnrichment, `${role} must not be offered the enrichment control`).toHaveCount(0);
      }
      await page.goto(APP_URLS.home);

      const result = await walk(page, librarianActions, { seed, steps, testInfo });
      expect(result.executedSteps).toBe(steps);
    });
  }
});
