import { expect } from '@playwright/test';
import e2eSettings from '../e2e-settings.json';
import { APP_URLS } from '../../src/app/app-paths';
import { ANONYMOUS_NAV_LINKS, PRIMARY_NAV_LINKS, type NavLink } from '../../src/app/nav/nav-links';
import { Given, Then, When } from './fixtures.js';

const TAB_LINKS = PRIMARY_NAV_LINKS.filter((link) => link.tab === true);
const SHEET_LINKS = PRIMARY_NAV_LINKS.filter((link) => link.tab !== true && link.adminOnly !== true);

function positionOf(links: readonly NavLink[], path: string): number {
  const index = links.findIndex((link) => link.path === path);
  if (index < 0) {
    throw new Error(`${path} is not among the links this navigation offers.`);
  }
  return index;
}

Given('I am on a wide screen', async ({ page }) => {
  await page.setViewportSize(e2eSettings.viewports.desktop);
});

Given('I am on a phone', async ({ page }) => {
  await page.setViewportSize(e2eSettings.viewports.mobile);
});

When('I choose consoles and storage from the side rail', async ({ page }) => {
  await page.goto(APP_URLS.home);
  await page.locator(`#nav-rail-${positionOf(PRIMARY_NAV_LINKS, APP_URLS.consoles)}`).click();
});

When('I choose my profile from the side rail', async ({ page }) => {
  await page.goto(APP_URLS.catalog);
  await page.locator(`#nav-rail-${positionOf(PRIMARY_NAV_LINKS, APP_URLS.profile)}`).click();
});

When('I choose the catalog from the tab bar', async ({ page }) => {
  await page.goto(APP_URLS.home);
  await page.locator(`#nav-tab-${positionOf(TAB_LINKS, APP_URLS.catalog)}`).click();
});

When('I choose my profile from the More sheet', async ({ page }) => {
  await page.goto(APP_URLS.home);
  await page.locator('#nav-tab-more').click();
  await expect(page.locator('#nav-sheet')).toBeVisible();
  await page.locator(`#nav-sheet-link-${positionOf(SHEET_LINKS, APP_URLS.profile)}`).click();
});

When('I choose the catalog from the side rail', async ({ page }) => {
  await page.goto(APP_URLS.home);
  await page.locator(`#nav-rail-${positionOf(ANONYMOUS_NAV_LINKS, APP_URLS.catalog)}`).click();
});

Then('I am on my consoles and storage', async ({ page }) => {
  await page.waitForURL(`**${APP_URLS.consoles}`);
});

Then('I am on the catalog', async ({ page }) => {
  await page.waitForURL(`**${APP_URLS.catalog}`);
});

Then('the More sheet is closed', async ({ page }) => {
  await expect(page.locator('#nav-sheet'), 'the sheet survived navigation').toBeHidden();
});

Then('I am invited to sign in from the navigation', async ({ page }) => {
  await expect(page.locator('#nav-link-signin')).toBeVisible();
});
