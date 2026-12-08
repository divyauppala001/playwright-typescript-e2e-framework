# Playwright + TypeScript E2E Framework

UI and API test automation for a small insurance-quote web app, built with Playwright Test and TypeScript.

> **Portfolio project.** The app under test (`sut/server.js`) and every piece of data are synthetic. Nothing here comes from an employer or client code base.

## What it demonstrates

| Area | How it is done here |
|---|---|
| Page Object Model | `src/pages/LoginPage.ts`, `src/pages/QuotePage.ts` use role- and label-based locators |
| Custom fixtures | `src/fixtures/test-fixtures.ts`: page objects, a signed-in page, and an authenticated API client |
| API testing | `tests/api/quotes.api.spec.ts`: auth, full CRUD lifecycle, negative and boundary cases |
| UI ↔ API consistency | A quote created in the browser is verified through the REST API |
| Data-driven tests | Valid and invalid quote tables in `src/data/quotes.ts` generate test cases |
| Parallel, cross-browser | `fullyParallel`; Chromium by default, Firefox and WebKit with `ALL_BROWSERS=1` |
| Debugging artifacts | Trace on first retry, screenshots and video on failure, HTML + JUnit reports |
| CI/CD | GitHub Actions workflow: type check, cross-browser run, report upload |

## Business scenario

An insurance agent signs in, enters a customer and coverage, and gets a monthly premium. The rules under test are:

- premium = coverage ÷ 1,000 × 12 × product rate (auto 1.0, home 1.4, renters 0.35)
- under-25 applicants pay a 35% loading and over-65 applicants a 20% loading
- coverage must be 5,000–1,000,000, age 18–100, and the customer name is required
- quote status can only be DRAFT, BOUND or DECLINED

## Project structure

```
├── sut/server.js                 # demo app + REST API (no dependencies)
├── src/
│   ├── pages/                    # page objects
│   ├── fixtures/test-fixtures.ts # custom fixtures (auth, API client)
│   └── data/quotes.ts            # synthetic test data + expected results
├── tests/
│   ├── ui/                       # browser tests (@smoke, @regression)
│   └── api/                      # API tests (@api)
├── playwright.config.ts
└── .github/workflows/playwright.yml
```

## Run it

```bash
npm ci
npx playwright install chromium   # or use CHROME_PATH=/path/to/chrome
npm test                          # starts the demo app automatically
npm run test:api                  # API only
npm run test:smoke                # @smoke tag only
npm run test:all-browsers         # Chromium, Firefox, WebKit
npm run report                    # open the HTML report
```

Configuration comes from environment variables. See `.env.example`. To point the suite at another environment, set `BASE_URL` and the demo server will not start.

## Sample result

```
16 passed (6.3s)
  [api]      7 tests – auth, CRUD lifecycle, 4 validation cases, status rules
  [chromium] 9 tests – login (3), premium calculation (4), validation, UI→API check
```

## Security notes

- The only credentials are the demo app's synthetic user. Real secrets belong in CI secrets, never in the repo.
- `.env` is git-ignored.
- No screenshots or data from real applications are included.

## Known limitations / next steps

- The demo app keeps data in memory, so tests create their own data and don't depend on order.
- Next: visual regression with `toHaveScreenshot`, an accessibility scan with `@axe-core/playwright`, and sharding in CI.

## License

MIT
