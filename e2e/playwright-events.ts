import type { Download, Page } from '@playwright/test';
import { PLAYWRIGHT_CONSTANTS } from './playwright-constants';

export function waitForDownload(page: Page): Promise<Download> {
  return page.waitForEvent(PLAYWRIGHT_CONSTANTS.pageEvents.download);
}
