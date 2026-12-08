import { test, expect } from '../../src/fixtures/test-fixtures';
import { TEST_USER } from '../../src/data/quotes';

test.describe('Login @smoke', () => {
  test('valid user lands on the quote page', async ({ page, loginPage }) => {
    await loginPage.open();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await expect(page).toHaveURL(/\/quote$/);
    await expect(page.getByRole('heading', { name: 'New quote' })).toBeVisible();
  });

  test('wrong password shows an error and stays on login', async ({ page, loginPage }) => {
    await loginPage.open();
    await loginPage.login(TEST_USER.email, 'wrong-password');
    await expect(loginPage.error).toHaveText('Invalid email or password');
    await expect(page).toHaveURL(/\/$/);
  });

  test('quote page redirects to login without a session', async ({ page }) => {
    await page.goto('/quote');
    await expect(page).toHaveURL(/\/$/);
  });
});
