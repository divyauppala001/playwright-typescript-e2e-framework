import { test, expect } from '../../src/fixtures/test-fixtures';
import { invalidQuotes, uniqueName } from '../../src/data/quotes';

test.describe('Quotes API @api', () => {
  test('rejects requests without a token', async ({ request }) => {
    const res = await request.get('/api/quotes');
    expect(res.status()).toBe(401);
  });

  test('full lifecycle: create, read, update status, delete', async ({ api }) => {
    const created = await api.post('/api/quotes', {
      data: { customerName: uniqueName(), product: 'auto', coverage: 75000, age: 35 },
    });
    expect(created.status()).toBe(201);
    const quote = await created.json();
    expect(quote).toMatchObject({ product: 'auto', coverage: 75000, status: 'DRAFT', monthlyPremium: 900 });
    expect(typeof quote.id).toBe('number');

    const read = await api.get(`/api/quotes/${quote.id}`);
    expect(read.ok()).toBeTruthy();
    expect(await read.json()).toEqual(quote);

    const bound = await api.patch(`/api/quotes/${quote.id}`, { data: { status: 'BOUND' } });
    expect((await bound.json()).status).toBe('BOUND');

    expect((await api.delete(`/api/quotes/${quote.id}`)).status()).toBe(204);
    expect((await api.get(`/api/quotes/${quote.id}`)).status()).toBe(404);
  });

  for (const c of invalidQuotes) {
    test(`returns 400 for ${c.name}`, async ({ api }) => {
      const res = await api.post('/api/quotes', { data: c.input });
      expect(res.status()).toBe(400);
      const body = await res.json();
      expect(body.errors.join(' ')).toMatch(c.error);
    });
  }

  test('rejects an unknown status transition value', async ({ api }) => {
    const q = await (await api.post('/api/quotes', {
      data: { customerName: uniqueName(), product: 'renters', coverage: 10000, age: 29 },
    })).json();
    const res = await api.patch(`/api/quotes/${q.id}`, { data: { status: 'APPROVED' } });
    expect(res.status()).toBe(400);
  });
});
