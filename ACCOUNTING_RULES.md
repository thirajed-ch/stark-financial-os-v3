# STARK 3.0 Accounting & Calculation Rules

## Transaction model
Each transaction has: `id`, `type`, `description`, `amount`, `category`, `method`, `status`, `createdAt`, optional `accountId`, `transferGroupId`, `notes`.

Allowed status values:
- `ACTUAL`: included in actual reporting.
- `TEST`: retained for testing/audit but excluded from actual totals.
- `VOID`: retained for audit but excluded from actual totals.

Allowed transaction types:
- `income`
- `expense`
- `saving`
- `investment`
- `transfer`
- `card_payment`

## Non-negotiable calculation rules
1. Actual totals include only status `ACTUAL`.
2. TEST and VOID are excluded from all actual financial totals.
3. Consumption expense is recorded once, at purchase time.
4. Cash budget actual = ACTUAL expense records whose method is `cash`.
5. Credit-card budget actual = ACTUAL expense records whose method is `card`.
6. Card settlement is a liability/cash movement, not a second expense.
7. Saving and investment contributions are tracked separately from consumption expense.
8. Transfers between a user's own accounts are neither income nor expense.
9. A transfer should be represented as a linked pair or one transfer object, never counted as both income and expense.
10. Dashboard net cash flow = actual income minus actual consumption expense. Saving/investment flows are displayed separately; a future cash-balance view may additionally model account-level movements.

## Regression fixtures derived from prior issue report
- A reported income of THB 3,800 marked TEST must not affect actual income.
- A reported saving/investment amount of THB 20 marked ACTUAL must remain classified as saving/investment, not expense.
- Cash budget must not include card-method expenses.
- Card budget must not include cash-method expenses.
- Card payment must not duplicate the original card purchase as expense.

## Reconciliation
For each period, report:
- Actual income
- Actual expense
- Cash-method actual expense
- Card-method actual expense
- Savings
- Investments
- Transfers (informational only)
- Card settlements (informational / liability settlement only)
Any unexplained difference must be visible, not silently adjusted.
