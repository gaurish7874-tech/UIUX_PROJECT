# SplitTrip five-minute demonstration

## Before presenting

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. On the first visit you’ll see **Manali Adventure** with four travelers and ₹19,400.00 across six transactions. Have a small PNG or JPEG ready if you want to demonstrate receipt upload.

## Minute 1 — Introduce the dashboard

“When friends take turns paying on a trip, the group needs to know each person’s share and who should pay whom. SplitTrip calculates that from the expenses the group records.” Point to total spending, recent expenses, and spending by category. The dashboard starts in group view. Use **Set identity** to switch to a traveler’s view or return to **Group view**.

## Minute 2 — Set up a trip

Choose **New trip**, enter **Viva Weekend** and a destination, keep the default INR, and click **Create trip**. Use **Add member** to enter **Aarav**, **Priya**, and **Rohan**. Point out that the trip switcher keeps Viva Weekend and Manali Adventure separate. Open the currency dropdown before adding an expense if you want to show the available options.

## Minute 3 — Add two expenses

Open **Expenses**. Add **Dinner** for ₹900, paid by Aarav, with all three members selected and **Equal split**. Point to the live preview showing ₹300 per person before saving. Then add **Taxi** for ₹600, paid by Priya, with all three still selected. The preview should show ₹200 per person. You can attach an image, check the thumbnail, and open the saved row to view it again.

## Minute 4 — Explain the worked balance example

Open **Balances** and compare the table with this calculation:

| Member | Total paid | Total share | Net before payments |
| --- | ---: | ---: | ---: |
| Aarav | ₹900.00 | ₹500.00 | +₹400.00 |
| Priya | ₹600.00 | ₹500.00 | +₹100.00 |
| Rohan | ₹0.00 | ₹500.00 | −₹500.00 |

Suggested payments are **Rohan → Aarav, ₹400.00** and **Rohan → Priya, ₹100.00**. Record the first as a completed payment. Outstanding falls to ₹100.00 while trip spending remains ₹1,500.00. Use the undo button to demonstrate recalculation and payment history.

## Minute 5 — Finish with analytics and persistence

Open **Charts**. If you set Dinner to Food & Drinks and Taxi to Transportation, the two slices represent 60% and 40%. Use the legend to highlight a slice. Show the spending by member and timeline, then refresh to demonstrate that the current trip and records persist. Switch back to Manali Adventure to show its larger dataset and percentage split.

## If the examiner asks to see the code

| Topic | Open |
| --- | --- |
| How does a one-paise remainder get assigned? | [`src/lib/splits.js`](src/lib/splits.js) and [`tests/splits.test.js`](tests/splits.test.js) |
| Why is the group’s total outstanding ₹500? | [`src/lib/calculations.js`](src/lib/calculations.js) and `summarize` in [`src/App.jsx`](src/App.jsx) |
| Where is the expense form state lifted? | [`src/App.jsx`](src/App.jsx) and [`src/components/ExpenseForm.jsx`](src/components/ExpenseForm.jsx) |
| How does the chart draw? | [`src/components/Chart.jsx`](src/components/Chart.jsx) |
| How is a receipt saved? | [`src/components/ReceiptInput.jsx`](src/components/ReceiptInput.jsx) and [`src/lib/storage.js`](src/lib/storage.js) |

For more practice questions, see [VIVA_PREPARATION.md](VIVA_PREPARATION.md).

## Restore the original demo

To refresh only the sample, select **Manali Adventure**, choose **Trip Setup → Delete trip**, and confirm the correct trip name. Then open **Data & settings → Load Demo Trip**. Other trips remain available. Use **Export current trip** before deleting a sample you edited and want to keep.

If you want a clean browser workspace for the classroom, you can use a fresh browser profile or select **Data & settings → Reset all data** and confirm. Reset clears every SplitTrip trip in that browser.
