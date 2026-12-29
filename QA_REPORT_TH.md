# STARK 4.1.0 — QA Report

Historical 4.0.2 QA details retained below; release-specific validation is in Section 9.

## Release delta
- Monthly Plan line edit/add/delete with automatic recalculation.
- Monthly income plan edit.
- CSV UTF-8 monthly-plan import with header/type/month validation and overwrite confirmation.
- Collapsible dashboard and monthly-plan sections.
- Existing storage key and schema retained.

# STARK 4.0.2 — Historical Detailed QA Report

วันที่ตรวจสอบ: 29 ธันวาคม 2026

## 1. ขอบเขตที่ตรวจสอบ

- Source ZIP: STARK 3.3.2 Multi-date Save Fix
- Workbook: JARVIS_STARK_FINAL_AUDITED_2027 (.numbers; ตรวจจากสำเนาที่แปลงเป็น .xlsx เพื่ออ่านโครงสร้าง)
- 17 Worksheets: Executive Dashboard, Net Worth, Goals & Funds, Portfolio, Retirement Forecast และ Monthly Sheets January–December 2027
- ไม่แก้ไขไฟล์ต้นฉบับ `.numbers` และไม่ใส่ไฟล์แปลง `.xlsx` ลงใน ZIP ส่งมอบ

## 2. ผลการตรวจสอบอัตโนมัติ

| รายการ | ผล | ขอบเขต |
|---|---|---|
| JavaScript Syntax | PASS | `node --check app.js` |
| Logic Regression | PASS | Budget, Forecast, Cash/Card, Savings Ledger, Legacy Schema |
| Workbook Import Logic | PASS | จำนวนสินทรัพย์, Goals, Monthly Plans และ Retirement assumptions |
| Duplicate Import Guard | PASS | ป้องกันนำเข้า Workbook ชุดเดิมซ้ำ |
| Existing Asset Protection | PASS | เชื่อมสินทรัพย์ชื่อเดียวกันโดยไม่เขียนทับมูลค่าเดิม |
| Import Rollback | PASS | จำลอง Local Storage quota error และตรวจการคืน State |
| Monthly Plan Render | PASS | NO ACTUALS, Planned Outflow, Actual Outflow, Actual Net และ Variance |
| Retirement Validation | PASS | ตรวจขอบเขตผลตอบแทน/เงินเฟ้อ 50% และค่าที่เกินขอบเขต |
| Multi-date Regression | PASS | ตรวจ controls, planGroupId, การตรวจ plan IDs และการรักษา group metadata เมื่อแก้รายวัน |
| DOM / HTML Smoke | PASS | ID ไม่ซ้ำ และ ID ที่ JS อ้างอิงมีอยู่ |
| ZIP Integrity | PASS | ตรวจ archive ด้วย `unzip -t` และตรวจรายการไฟล์ระดับ Root |

## 3. จุดผิดพลาด / ความเสี่ยงที่จัดการ

1. **Retirement input validation** — เดิมปุ่มบันทึกยอมรับเงินเฟ้อเกิน 50% ทั้งที่ตัวคำนวณปฏิเสธค่าเกิน 50%; ปรับให้ใช้ validation function เดียวกัน และป้องกันการกดบันทึกด้วยช่องว่างที่ถูกแปลงเป็นศูนย์
2. **Multi-date edit metadata** — การแก้ Planned รายวันเดิมอาจทำให้ `planGroupId` หาย; ปรับให้ merge กับ record เดิมและคงข้อมูลกลุ่มแผนไว้
3. **Monthly Plan comparison** — เพิ่มสรุป Actual Outflow (ค่าใช้จ่าย + ออม/ลงทุน), Actual Net และ Actual Outflow เทียบ Plan Outflow; ถ้าไม่มี Actual แสดง “ไม่มีข้อมูล Actual” แทนการตีความเป็นศูนย์
4. **Wealth labels** — แยกคำอธิบาย Liquidity, สินทรัพย์ลงทุน + ทองคำ และ Cash + ลงทุน + ทอง ให้ไม่สับสนว่าเป็นยอดประเภทเดียวกัน
5. **Goal funding source** — เพิ่มช่องแหล่งเงิน/บัญชีและแสดงบนการ์ดเป้าหมาย โดยระบุชัดว่าเป็นข้อมูลกำกับ ไม่ตัดสินทรัพย์ซ้ำ
6. **Import feedback** — แจ้งทั้งจำนวนสินทรัพย์ใหม่และจำนวนรายการที่เชื่อมกับข้อมูลเดิม
7. **Workbook formula errors** — ไม่ยกสูตร `#NAME?` ใน Goal sheet มาใช้; คำนวณ Required Monthly Contribution ด้วย JavaScript และวันที่เป้าหมายที่ตรวจสอบแล้ว
8. **Outflow classification** — แยก Consumption Expense ออกจาก Savings / Investment; Total Outflow เป็นผลรวมสองส่วน
9. **Annual plan scope** — ไม่แสดงยอด Jan + Feb เป็นยอดคาดการณ์ทั้งปี; บอกชัดว่ามีข้อมูลเพียง 2 จาก 12 เดือน
10. **Liabilities / Actuals / Cost basis** — ไม่สร้างข้อมูลหนี้สินเป็นศูนย์, ไม่สร้าง Actual transactions จากช่องว่าง, และไม่คำนวณ P/L เมื่อไม่มีต้นทุน

## 4. Reconciliation figures from Workbook

| รายการ | ยอด |
|---|---:|
| Total Assets (รวม PVD) | ฿2,849,900 |
| Liabilities | ยังไม่ยืนยัน (Workbook แสดง 0 placeholder) |
| Net Worth | แสดงเป็นยอดเบื้องต้นก่อนยืนยันหนี้สิน |
| Liquidity | ฿1,061,000 |
| Investments + Gold | ฿988,900 |
| Portfolio tracked assets (Cash + Investments + Gold; ไม่รวม PVD) | ฿2,049,900 |
| Provident Fund (PVD) | ฿800,000 |
| January 2027 Consumption Expense Plan | ฿35,550 |
| January 2027 Savings / Investment Plan | ฿17,000 |
| January 2027 Total Outflow Plan | ฿52,550 |
| January 2027 Plan Surplus | ฿430 |
| February 2027 Plan Surplus | -฿1,550 |

Actual entries in the workbook are blank (`NO ACTUALS`). No actual income or expense transactions were fabricated.

## 5. Retirement model correction

Workbook rows show 2027–2048 (22 year rows) and label age 34–55, but this applies a full annual contribution/return period to the final target-age year. The app models 21 annual periods from 2027–2047, age 35–55 at year-end, to avoid adding a full extra year after reaching the target age. With 800,000 starting capital, 17,000 monthly contribution, 5% nominal return, 2.5% inflation and mid-year contribution approximation:

- Projected nominal value: approximately ฿9,697,666
- Real value in today’s money: approximately ฿5,773,857

These are hypothetical model outputs and are not guaranteed returns. The source workbook’s 22-period result is approximately ฿10,391,649 nominal and ฿6,187,045 real; the app intentionally uses the shorter horizon.

## 6. Data preservation

- Storage Key remains `stark_financial_os_v3_core`.
- Schema remains `5`.
- New data objects are optional and default safely for older records.
- Existing same-name assets are linked rather than overwritten.
- Import transaction is rolled back if local storage write fails.
- Workbook import does not alter budget allocations, historical transactions, monthly closing records, or savings ledger.

## 7. Manual testing not performed

- No live iPhone Safari / Add to Home Screen test was run in this environment.
- No real-device keyboard, VoiceOver, safe-area, or touch-target audit was performed.
- Headless Chromium visual capture was attempted but the browser process timed out in this environment; therefore no browser screenshot/console validation is claimed.
- No GitHub Pages deployment was performed or verified.
- Automated smoke tests do not prove visual rendering in every iOS Safari version.

## 8. STARK 4.0.2 — Additional flexibility regression

| รายการ | ผล | ขอบเขต |
|---|---|---|
| Monthly Plan month creation UI | PASS | มีตัวเลือกสร้างเดือนและเลือกเดือนต้นทางสำหรับคัดลอก |
| Monthly Plan copy isolation | PASS (source review) | คัดลอกเฉพาะ Plan lines และ incomePlan; ไม่แตะ transactions |
| Wealth metadata editor | PASS (source review) | assetClass, units, unitLabel, valuationDate, note เพิ่ม/แก้ไขได้ |
| Workbook re-review | PASS | เรียกนำเข้าซ้ำแบบ idempotent; ไม่เพิ่มข้อมูลซ้ำและไม่เขียนทับยอดเดิม |
| Legacy storage compatibility | PASS | Key และ Schema คงเดิม |

ข้อจำกัดที่ยังคงอยู่: ยังไม่รองรับ .xlsx โดยตรง; Monthly Plan CSV เป็นรูปแบบนำเข้าแผนเท่านั้น; ยังไม่มี real-device iPhone Safari audit หรือ live GitHub Pages deployment test.


## 9. STARK 4.1.0 — Full Model Audit & Dashboard Flexibility

### Scope
- Audited all persisted models: transactions, legacy budgets, budget templates, monthly budgets, planned expenses, completed schedules, assets, portfolio holdings, goals, monthly plans, savings ledger, monthly closings, retirement assumptions, workbook import history/meta, and UI preferences.
- Added diagnostic checks for dangling references, duplicated Portfolio links, linked value mismatches, duplicate Monthly Plan line IDs across months, invalid/duplicate derived totals, orphan schedule references, missing Budget Template references, Savings Ledger references, duplicate Workbook import source IDs, and invalid retirement assumptions.
- Diagnostics do not automatically delete or rewrite financial records.

### Defects corrected
1. Workbook seed import previously copied Monthly Plan lines without stable IDs and without canonical derived totals. Import now assigns each line a unique ID and recalculates Consumption Expense Plan, Investment Plan, Total Outflow Plan, and Plan Surplus before saving.
2. Monthly Plan normalization now prevents line ID collisions across months and recomputes derived totals from line items.
3. Normalized legacy/current state is persisted during startup when normalization changes the data model; failed storage writes raise a startup notice.
4. Portfolio sync initializes its collection safely and matches an unlinked holding only when its category also matches the source Asset.
5. Dashboard preference persistence now rolls back the in-memory view configuration if local storage fails.
6. Selected Dashboard preset buttons expose their selected state with `aria-pressed`; selected-state colors are defined for both light and dark themes.

### Dashboard
- Added Simple, Full, and Wealth presets.
- Simple keeps Net Worth, Actual Cashflow, Allocation, Forecast, Budget Categories, and Financial Modules visible while hiding secondary Planned, Recent, and Trends sections.
- Full displays all sections and opens disclosures.
- Wealth emphasizes Net Worth, Financial Modules, and historical trends.
- User can still toggle individual sections, expand/collapse all, and reset to Simple. Preferences are stored under `uiPreferences` and do not modify accounting models.

### Automated verification run
| Check | Result |
|---|---|
| `node --check app.js` | PASS |
| `node --test tests/*.test.js` | PASS — 2 test files, 0 failures |
| Workbook seed import reconciliation | PASS — no model integrity warnings in imported fixture |
| Portfolio single-source / no double count | PASS |
| Model reference diagnostics | PASS |
| Dashboard preset preference normalization | PASS |
| Dashboard markup/control presence | PASS |
| HTML ID / static asset smoke tests | PASS |

### Not verified in this environment
- Chromium browser automation was attempted, but navigation was blocked by the execution environment (`ERR_BLOCKED_BY_ADMINISTRATOR`). No browser-rendered screenshot or interactive visual test is claimed.
- No real iPhone Safari / Add to Home Screen / keyboard / VoiceOver test was performed.
- GitHub Pages deployment was not performed or verified.
- User-specific balances and liabilities still require reconciliation after upgrade; imported Workbook values are historical reference values (Dec 2026), not automatically current market values.
