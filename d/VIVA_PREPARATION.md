# SplitTrip viva preparation

## 1. How does the settlement algorithm work?

[`calculateSettlements`](src/lib/calculations.js) puts members with positive net balances in a creditor list and members with negative balances in a debtor list. It sorts each list from largest outstanding amount to smallest and breaks ties by member ID. At each step it suggests the smaller of the current debt and credit. That settles at least one side, so the loop advances through both lists.

For example, if Aarav should receive ₹400, Priya should receive ₹100, and Rohan owes ₹500, Rohan pays Aarav ₹400 and Priya ₹100. Each transfer increases the payer’s net and decreases the receiver’s net by the same amount. The greedy approach gives a compact plan and may yield a different count from a globally optimized search.

## 2. Why do you use `reduce()`?

`reduce()` combines a set of records into one result. [`calculations.js`](src/lib/calculations.js) uses it for total spending, category amounts and counts, and the `paid` and `owed` amounts for every member. The actual spending function is:

```js
export const calculateTotalExpenses = (expenses) => expenses.reduce((sum, expense) => sum + expense.amountMinor, 0)
```

Starting at zero makes an empty list total zero. The accumulator adds each expense’s integer amount.

## 3. What does `toFixed()` do?

It rounds a JavaScript number to a given number of decimal places and returns a **string**. For example, `(8.5).toFixed(2)` returns `'8.50'`. Binary floating-point can approximate decimal inputs, so formatting the result cannot recover lost precision. [`Charts.jsx`](src/pages/Charts.jsx) uses `toFixed(1)` for a displayed percentage. [`currency.js`](src/lib/currency.js) parses expense amounts into integer minor units before any accounting.

## 4. What is lifting state in React?

When multiple components need the same data, a shared parent can own it and pass it down through props. [`App.jsx`](src/App.jsx) owns the trips and the active expense `formState`. The expense form receives its draft, setter, and save callback. When an expense is saved, the dashboard, expense list, and balances all derive their data from the updated trip.

## 5. Why is state immutable in React?

Replacing an array or object produces a new reference, which lets React and its hooks detect changes. It also preserves earlier state snapshots. In [`App.jsx`](src/App.jsx), saving a new expense uses `[...current.expenses, record]`. Editing uses `map()` and deletion uses `filter()`.

## 6. What is the Virtual DOM?

React computes an in-memory description of what the UI should look like. During reconciliation, it compares the new description with the previous one and applies the necessary browser DOM updates. The expense ID as a `key` in [`Expenses.jsx`](src/pages/Expenses.jsx) helps React identify the same item when rows are reordered or deleted.

## 7. What is the difference between props and state?

Props are inputs passed by a parent. State is component-owned data that can change across renders. [`Expenses.jsx`](src/pages/Expenses.jsx) receives the trip and summary as props and owns its search and filter state.

## 8. What is `useEffect`?

`useEffect` synchronizes a component with something outside React after rendering. [`App.jsx`](src/App.jsx) saves changed records to `localStorage`. [`Chart.jsx`](src/components/Chart.jsx) uses an effect to draw and subscribe to resize events, then cleans up its observer and event listener.

## 9. Why use `useMemo`?

`useMemo` caches the result of a calculation while its dependencies stay the same. [`App.jsx`](src/App.jsx) derives a trip summary from the selected trip. Typing into the expense draft can rerender `App` without recomputing every saved balance.

## 10. How does localStorage work?

The browser provides key-value storage for the current origin. Values are strings, so [`storage.js`](src/lib/storage.js) uses `JSON.stringify` and `JSON.parse`. It checks the schema version, references, and allocation totals before using saved data. `hydrateTrip` recreates `Member` instances because JSON stores their fields without class methods.

## 11. What is FileReader?

`FileReader` reads browser-selected files asynchronously. [`ReceiptInput.jsx`](src/components/ReceiptInput.jsx) checks type and size, then calls `readAsDataURL`. It decodes the image, compresses a thumbnail with Canvas, and discards callbacks from superseded reads.

## 12. What is the Canvas API?

The Canvas API draws pixels on a `<canvas>` using a graphics context. [`Chart.jsx`](src/components/Chart.jsx) gets a 2D context and draws each slice with `arc()` and `stroke()`. The angular width represents the category’s share of total spending. The legend exposes category names and amounts as regular HTML for keyboard users and screen readers.

## 13. How does form validation work?

[`validation.js`](src/lib/validation.js) checks labels, dates, trip references, and split values. [`ExpenseForm.jsx`](src/components/ExpenseForm.jsx) shows field-level errors and moves focus to the first invalid field after an unsuccessful submit. Save requires a complete allocation that equals the total in minor units.

## 14. How are balances recalculated live?

After a save, edit, deletion, payment, or undo, [`App.jsx`](src/App.jsx) updates the selected trip immutably. The memoized summary recalculates using `calculateMemberBalances`. It aggregates paid amounts and participant shares, then applies recorded transfers as equal and opposite adjustments.

## 15. Why use CSS Grid?

Grid handles two-dimensional layouts. The `.stat-grid` and `.form-grid` rules in [`styles.css`](src/styles.css) place items into responsive rows and columns without per-item positioning.

## 16. Why use Flexbox?

Flexbox arranges items in one main direction. The sidebar navigation and `.expense-item` rules in [`styles.css`](src/styles.css) align icons, text, and action buttons while letting the title use available space.

## 17. What is a controlled component?

A controlled input reads its `value` or `checked` property from React state and reports changes through `onChange`. [`ExpenseForm.jsx`](src/components/ExpenseForm.jsx) makes the participant checkboxes and amount inputs controlled so the split preview always uses the current values.

## 18. How does React Router work here?

[`main.jsx`](src/main.jsx) wraps the app in `HashRouter`. [`App.jsx`](src/App.jsx) maps routes to components with `Routes` and `Route`. `NavLink` in [`Layout.jsx`](src/components/Layout.jsx) highlights the active route. The URL after `#` changes as the user navigates, so refreshing `/#/balances` retains that page.

## 19. What is conditional rendering?

Components render different UI based on data or state. For example, [`Expenses.jsx`](src/pages/Expenses.jsx) shows the expense list, a no-results message, or a first-expense action depending on the available records and filters.

## 20. How do splits handle rounding?

[`splitEqually`](src/lib/splits.js) divides in whole minor units and distributes the remainder in stable member order. A ₹0.01 split three ways yields one share of one paise and two shares of zero. `splitByPercentage` uses basis points, floors each exact proportion, and allocates the remaining units by largest fractional remainder. Custom shares must add to the exact amount entered.
