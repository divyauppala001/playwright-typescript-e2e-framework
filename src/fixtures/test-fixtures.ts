import { test as base, expect, APIRequestContext } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { QuotePage } from '../pages/QuotePage';
import { TEST_USER } from '../data/quotes';

type Fixtures = {
  loginPage: LoginPage;
  quotePage: QuotePage;
  /** A QuotePage reached through a real UI login. */
  signedInQuotePage: QuotePage;
  /** API client that already carries a bearer token. */
  api: APIRequestContext;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  quotePage: async ({ page }, use) => use(new QuotePage(page)),

  signedInQuotePage: async ({ page, loginPage }, use) => {
    await loginPage.open();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await expect(page).toHaveURL(/\/quote$/);
    await use(new QuotePage(page));
  },

  api: async ({ playwright, baseURL }, use) => {
    const anon = await playwright.request.newContext({ baseURL });
    const res = await anon.post('/api/auth/login', { data: TEST_USER });
    expect(res.status(), 'login should succeed for the synthetic test user').toBe(200);
    const { token } = await res.json();
    await anon.dispose();

    const ctx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    });
    await use(ctx);
    await ctx.dispose();
  },
});

export { expect };
