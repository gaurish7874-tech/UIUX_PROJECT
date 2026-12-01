# SplitTrip — Group Trip Expense Splitter

When friends take turns paying for hotels, transport, meals, and activities, it can be hard to reconstruct each person's share. SplitTrip records who paid and who participated, then calculates outstanding balances and suggests payments to settle them. Each trip has its own members, expenses, currency, and payment history.

## Getting started

Use Node.js 22.12 or newer on a supported Node LTS release. In this folder, run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. On a fresh browser, **Manali Adventure** opens with four travelers and six sample expenses. Choose **New trip** to start a separate trip, or use **Data & settings → Load Demo Trip** any time to open the sample.

## Application pages

| Page | What you can do |
| --- | --- |
| Dashboard | See trip details, spending totals, recent expenses, category spending, balances, and suggested payments. Use **Set identity** to show your personal share and balance. |
| Trip Setup | Create, edit, switch, and delete trips. Add, edit, and safely remove members. Choose INR, USD, EUR, or GBP. Currency is locked while expenses or payment records exist. |
| Expenses | Record, edit, and delete expenses. Search by title, payer, or category. Filter by category, payer, date, or split type, and sort by date or amount. Open an expense for its notes, allocation, and receipt. |
| Balances | Review each member’s paid amount, share, and outstanding balance. Copy a suggested payment, record an actual transfer, or undo a recorded payment. |
| Charts | Explore a Canvas doughnut chart, spending by member, date-grouped spending, and a category summary table. Each chart includes its values in text. |

**Data & settings** handles JSON export, validated import as a separate trip, and confirmed reset. The theme switch and trip-specific identity persist between visits. All app assets, including the font, are served by the local app.

## How splitting and settlement work

Money is stored as integers in minor units, such as paise or cents. `parseMinor` in [`src/lib/currency.js`](src/lib/currency.js) reads a decimal string with up to two decimal places. `formatMoney` uses `Intl.NumberFormat` for display.

- **Equal split.** `splitEqually` uses whole-number division and assigns leftover minor units to the first eligible members in trip order. ₹1,000 across three people becomes ₹333.34, ₹333.33, and ₹333.33.
- **Custom amounts.** `splitCustom` requires nonnegative integer shares for unique, valid participants. The sum must equal the expense exactly. The form reports any remaining or overassigned amount.
- **Percentages.** `splitByPercentage` stores percentages as basis points and requires exactly 10,000. It floors each proportional amount, then assigns leftover minor units in order of largest remainder. Trip member order breaks ties.

These functions live in [`src/lib/splits.js`](src/lib/splits.js). A payer can cover an expense for others without taking a share of it.

[`src/lib/calculations.js`](src/lib/calculations.js) calculates **net balance = total paid − total share + outgoing recorded payments − incoming recorded payments**. A positive balance is money to receive, a negative balance is money owed, and zero is settled. Total outstanding sums positive balances once. Recording a transfer adjusts the two members’ balances by equal and opposite amounts. Trip spending stays the same.

`calculateSettlements` sorts debtors and creditors by absolute outstanding amount and uses member IDs to break ties. It matches one of each, proposes the smaller remaining amount, and advances each side when its balance reaches zero. The suggested plan clears all balances with at most one fewer transfer than the number of members with a nonzero balance. It may have more transfers than another valid plan.

## Technology and project structure

| File or directory | Responsibility |
| --- | --- |
| [`src/App.jsx`](src/App.jsx) | Owns trip records, selection, active expense draft, and persistence. Derives balances and analytics with `useMemo`. |
| [`src/main.jsx`](src/main.jsx) | Starts React and React Router’s `HashRouter`. Hash routes support browser navigation and refresh on a static server. |
| [`src/pages/`](src/pages/) | Composes the five pages from summaries and callbacks passed by `App`. |
| [`src/components/`](src/components/) | Includes `MemberList`, `ExpenseForm`, `ExpenseItem`, `BalanceTable`, and `Chart`, plus accessible dialogs and other shared controls. |
| [`src/models/Member.js`](src/models/Member.js) | Defines `Member` with IDs, name, email, avatar color, and initials. Storage rehydrates instances after loading JSON. |
| [`src/lib/validation.js`](src/lib/validation.js) | Validates trip and member forms and computes the live expense preview. |
| [`src/lib/storage.js`](src/lib/storage.js) | Validates versioned browser storage and imports, saves changes, and supports recovery. |
| [`src/components/ReceiptInput.jsx`](src/components/ReceiptInput.jsx) | Reads image bytes with `FileReader` and creates compact JPEG thumbnails. |
| [`src/components/Chart.jsx`](src/components/Chart.jsx) | Draws arcs with the Canvas 2D API, observes size changes, and scales for device pixel ratio. |
| [`src/styles.css`](src/styles.css) | Uses custom CSS, design tokens, Grid for cards and forms, and Flexbox for navigation and lists. |
| [`tests/`](tests/) and [`e2e/`](e2e/) | Verify calculations and forms with Vitest and React Testing Library, and workflows and layout with Playwright. |

React renders records with `map()`, searches and filters with `filter()`, finds a member or expense with `find()`, aggregates spending and member contributions with `reduce()`, and orders spending and settlements with `sort()`. Components receive data and callbacks through props. Controlled inputs update state, and callbacks replace the affected arrays and objects. `useEffect` persists changes to `localStorage` and manages browser effects. `useRef` provides a reference to the chart canvas and tracks active receipt reads.

The Manali cover, [`public/manali-cover.webp`](public/manali-cover.webp), was generated with the built-in image generation tool and optimized to WebP. The prompt was:

> Use case: photorealistic-natural. Asset: wide dashboard hero background for SplitTrip. Create a realistic editorial photograph inspired by Manali in the Indian Himalayas: blue-hour snow-dusted mountain peaks, misty pine slopes, and a distant valley. Compose the strongest ridge and luminous sky on the right, with a subdued atmospheric deep slate-blue left side for white UI text. Cool navy and muted periwinkle palette with natural texture. Landscape, generous room for panoramic cropping. No text, people, buildings, logos, or watermark.

## Tests and production build

```bash
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts a test server on `127.0.0.1:4175`. On Windows, you can run against an installed copy of Microsoft Edge using PowerShell:

```powershell
$env:SPLITTRIP_BROWSER_CHANNEL = 'msedge'
npm run test:e2e
```

`npm run preview` serves the output of `npm run build`. The browser suite checks 375, 768, 1024, and 1440 px layouts. See the [demo guide](DEMO_GUIDE.md) and [viva preparation](VIVA_PREPARATION.md) for the classroom walkthrough.

## Local storage and limitations

- Data belongs to the current browser profile and site origin. Use the same local URL between visits and keep a JSON export if you need a portable backup. Simultaneous edits in different tabs follow the last successful write.
- Images must be valid PNG, JPEG, or WebP and at most 2 MB. SplitTrip persists a JPEG thumbnail up to 480 pixels on its longest edge and up to 100,000 characters as a data URL. Full-resolution images stay with their original files. Browser quota limits how many thumbnails can be saved.
- If the saved record is invalid, SplitTrip keeps the original in storage and opens an empty session. **Data & settings** can download the original or replace it after confirmation. If a write fails, export the trip while the session is open.
- A trip uses one currency and supports up to 999,999,999,999 minor units of expenses and the same cap for recorded transfers. A payment entry logs a transfer the group made separately. Editing old expenses can change the remaining balances while recorded transfers stay in the payment history.

Future work could add cloud sync with user accounts, group invitations, and payment integration.
