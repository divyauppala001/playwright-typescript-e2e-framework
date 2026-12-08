// Synthetic test data only. No real customers, policies or PII.
export type Product = 'auto' | 'home' | 'renters';
export interface QuoteInput { customerName: string; product: Product; coverage: number; age: number }

export const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || 'demo.agent@example.test',
  password: process.env.TEST_USER_PASSWORD || 'Demo#Pass123',
};

let seq = 0;
export const uniqueName = (prefix = 'Test Customer') => `${prefix} ${Date.now()}-${++seq}`;

export const validQuotes: Array<QuoteInput & { expectedPremium: number }> = [
  { customerName: 'Pat Example', product: 'auto', coverage: 50000, age: 40, expectedPremium: 600 },
  { customerName: 'Sam Example', product: 'auto', coverage: 50000, age: 22, expectedPremium: 810 },
  { customerName: 'Lee Example', product: 'home', coverage: 250000, age: 70, expectedPremium: 5040 },
  { customerName: 'Kim Example', product: 'renters', coverage: 20000, age: 30, expectedPremium: 84 },
];

export const invalidQuotes: Array<{ name: string; input: Record<string, unknown>; error: RegExp }> = [
  { name: 'coverage below minimum', input: { customerName: 'A Test', product: 'auto', coverage: 100, age: 30 }, error: /coverage/ },
  { name: 'underage applicant', input: { customerName: 'A Test', product: 'auto', coverage: 50000, age: 16 }, error: /age/ },
  { name: 'unknown product', input: { customerName: 'A Test', product: 'boat', coverage: 50000, age: 30 }, error: /product/ },
  { name: 'missing name', input: { product: 'home', coverage: 50000, age: 30 }, error: /customerName/ },
];
