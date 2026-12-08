import { test, expect } from '../../src/fixtures/test-fixtures';
import { validQuotes } from '../../src/data/quotes';

test.describe('Quote creation @regression', () => {
  for (const q of validQuotes) {
    test(`${q.product} quote for age ${q.age} shows premium ${q.expectedPremium}`, async ({ signedInQuotePage }) => {
      await signedInQuotePage.requestQuote(q);
      await expect(signedInQuotePage.result).toBeVisible();
      await expect(signedInQuotePage.quoteName).toHaveText(q.customerName);
      await expect(signedInQuotePage.premium).toHaveText(q.expectedPremium.toFixed(2));
    });
  }

  test('invalid input shows field errors and no quote', async ({ signedInQuotePage }) => {
    await signedInQuotePage.requestQuote({ customerName: 'X', product: 'auto', coverage: 10, age: 15 });
    await expect(signedInQuotePage.errors).toHaveCount(3);
    await expect(signedInQuotePage.result).toBeHidden();
  });

  test('UI quote is persisted and readable through the API', async ({ signedInQuotePage, api }) => {
    const name = `UI-API Check ${Date.now()}`;
    await signedInQuotePage.requestQuote({ customerName: name, product: 'home', coverage: 100000, age: 45 });
    await expect(signedInQuotePage.result).toBeVisible();

    const res = await api.get('/api/quotes');
    const saved = (await res.json()).find((x: { customerName: string }) => x.customerName === name);
    expect(saved, 'quote created in the UI should exist in the API').toBeTruthy();
    expect(saved.monthlyPremium).toBe(1680);
  });
});
