# STARK 3.0 Product Specification

## Product intent
A minimal, reliable personal finance workspace that makes it immediately clear:
1. What money came in?
2. What was spent, and by which payment method?
3. What remains in each budget?
4. How are assets, liabilities and goals progressing?

## Design direction
- Design A / Balanced.
- Mobile-first, especially iPhone Safari; responsive desktop layout.
- Navigation: Overview, Activity, Budget, Assets & Goals, Settings & Data.
- Avoid dense dashboards, duplicate cards, decorative gradients and excessive borders.
- Use plain-language labels, visible transaction status and traceable totals.
- Icons should converge on one consistent outline icon family in production.

## Visual tokens
- Graphite `#171B24`: primary navigation, strong text, dark surfaces.
- Ivory `#F5F6F3`: app canvas.
- Emerald `#20B486`: positive / active / savings accent.
- Blue `#6688D8`: informational accent.
- Coral `#D96B70`: expense / warning accent.
- Silver `#9AA3B2`: secondary labels.
- White surfaces, restrained shadows, generous spacing.

## Core modules
### Overview
Net cash flow, actual income, actual expenses, savings/investments tracked separately, recent activity, cash/card budget snapshot. Avoid implying net worth until asset and liability data are fully reconciled.

### Activity
Single transaction ledger. Search, filter by status/type, clear description/category/payment method/amount. Keep TEST and VOID visible for auditability but exclude them from actual totals.

### Budget
Cash and credit-card budgets are separate. Actuals are computed from actual expense records by payment method. Budget limits and period management are a subsequent implementation increment.

### Assets & Goals
Asset/liability register, valuation date, institution/account, cost basis where applicable, goals with target, saved amount and target date. Do not preload personal values.

### Settings & Data
Export, validated restore, schema version, storage status and migration tools. Never provide a casual “clear all” control.

## Interaction principles
- Common transaction entry should be short and usable one-handed.
- Use defaults only when safe; never silently guess payment method or status.
- Show validation errors next to the relevant field.
- Confirm destructive replacement/import actions.
- Provide empty states with a clear next action.
