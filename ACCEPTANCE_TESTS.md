# STARK 3.0 Acceptance & Regression Tests

## Data isolation
- [ ] V3 creates/uses only `stark_financial_os_v3`.
- [ ] Existing V2 key `stark_command_v3` is not read, written, or deleted.
- [ ] Fresh V3 launch does not import V2 automatically.
- [ ] Export creates a valid JSON backup.
- [ ] Invalid JSON and unsupported schema are rejected without changing current data.
- [ ] Restore requires confirmation and affects V3 only.

## Accounting
- [ ] ACTUAL income is included in actual income.
- [ ] TEST income of THB 3,800 is excluded from actual income.
- [ ] VOID records are excluded from actual totals.
- [ ] ACTUAL saving/investment of THB 20 is not treated as expense.
- [ ] Cash budget includes only ACTUAL cash-method expenses.
- [ ] Card budget includes only ACTUAL card-method expenses.
- [ ] Card settlement is excluded from consumption expense.
- [ ] Own-account transfer is excluded from income and expense.
- [ ] Every consumption expense is counted once.

## UX
- [ ] Navigation works on mobile and desktop.
- [ ] Transaction entry validates positive amount and required description.
- [ ] Search and filters work.
- [ ] Empty states are understandable.
- [ ] Currency is displayed in THB.
- [ ] No personal/demo balances are preloaded.

## Deployment
- [ ] New repository is distinct from V2 repository.
- [ ] Pages source is the V3 repository `main` root.
- [ ] V2 production URL and repository remain unchanged.
