# STARK 3.1 — QA Report

## Test environment
- Chromium headless browser
- iPhone viewport simulation: 393 × 852 CSS pixels, device scale factor 3, touch enabled
- Demo fixture only; no personal financial data was used
- JavaScript syntax checked with `node --check`

## Results
| Test | Result |
|---|---|
| JavaScript syntax | PASS |
| Home dashboard renders | PASS |
| Forecast page renders | PASS |
| Wealth page renders | PASS |
| Add planned-expense dialog opens | PASS |
| Planned amount and category prefilled into Actual entry | PASS |
| Record planned item as Actual | PASS |
| Planned occurrence removed after Actual conversion | PASS |
| Asset-category chart renders | PASS |
| Horizontal overflow at tested iPhone viewport | PASS — none found |
| Browser page errors | PASS — none |
| Browser console errors | PASS — none |

## Forecast calculation fixture (illustrative only)
- Actual income: ฿50,000
- Actual consumption expenses: ฿5,000 (Cash/Bank ฿3,000; Card ฿2,000)
- Future scheduled expenses: ฿20,500 (Cash/Bank ฿12,500; Card ฿8,000)
- Forecast total: ฿25,500
- After converting the ฿12,000 insurance plan to an Actual transaction, the planned list fell from 3 items to 2 and Actual expenses rose from ฿5,000 to ฿17,000. The converted planned occurrence was excluded from forecast, so it was not double-counted.

## Wealth fixture (illustrative only)
- Assets: ฿175,000
- Liabilities: ฿5,000
- Net worth: ฿170,000
- Three asset categories shown in the allocation chart.

## Important release limitations
- Chromium viewport simulation is not a full test on physical iPhone Safari or an installed PWA.
- The package preserves the current V3 browser storage key and extends the existing V3 schema. It does not migrate V2 Local Storage automatically.
- Verify with a separate Backup copy before relying on the update for production financial records.
