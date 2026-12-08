import { Page, Locator } from '@playwright/test';
import type { QuoteInput } from '../data/quotes';

export class QuotePage {
  readonly heading: Locator;
  readonly result: Locator;
  readonly premium: Locator;
  readonly quoteName: Locator;
  readonly errors: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'New quote' });
    this.result = page.locator('#result');
    this.premium = page.locator('#premium');
    this.quoteName = page.locator('#quote-name');
    this.errors = page.locator('#errors li');
  }

  async requestQuote(input: QuoteInput) {
    await this.page.getByLabel('Customer name').fill(input.customerName);
    await this.page.getByLabel('Product').selectOption(input.product);
    await this.page.getByLabel('Coverage (USD)').fill(String(input.coverage));
    await this.page.getByLabel('Driver / owner age').fill(String(input.age));
    await this.page.getByRole('button', { name: 'Get quote' }).click();
  }
}
