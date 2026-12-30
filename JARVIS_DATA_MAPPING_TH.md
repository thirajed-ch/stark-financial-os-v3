# JARVIS Workbook → STARK 4.1.0 Data Mapping

## Workbook structure

The source workbook contains 17 sheets:

1. Executive Dashboard
2. Net Worth
3. Goals & Funds
4. Portfolio
5. Retirement Forecast
6–17. Monthly plan sheets January–December 2027

## Imported source data

### Assets

| Workbook item | STARK category | Units | Reported value |
|---|---|---:|---:|
| EGAT Cooperative Savings | Cash | — | ฿1,050,000 |
| K-US500X-A(A) | Investment | 18,866 units | ฿285,000 |
| Gold | Gold | 167 g | ฿650,000 |
| VOO | Investment | 0.2557973 shares | ฿5,900 |
| TSM | Investment | 1.0493342 shares | ฿12,000 |
| SPCX | Investment | 7.27 shares | ฿36,000 |
| Cash waiting to invest | Cash | — | ฿11,000 |
| Provident Fund (PVD) | Retirement | — | ฿800,000 |

Total assets: ฿2,849,900. PVD is included in total assets and shown separately from the 7 self-directed portfolio holdings. Liabilities are not imported because the workbook value is a zero placeholder without reconciliation.

### Goals

| Goal | Target | Target date | Saved | Funding source |
|---|---:|---|---:|---|
| Wedding – Le Viva | ฿317,000 | 21 Jan 2028 | ฿0 | Not assigned |
| Condo renovation | ฿180,000 | To confirm | ฿0 | Not assigned |

The Wedding date was converted from Excel serial 46773. Condo renovation retains the source assumption of 12 months × ฿15,000 with no confirmed target date.

### Monthly plans

Only January and February have populated plan data. March–December are not populated and are not generated in STARK.

Each populated month includes consumption expense of ฿35,550 and savings/investment of ฿17,000, for total planned cash outflow of ฿52,550.

January: income plan ฿52,980; total outflow ฿52,550; planned surplus ฿430.

February: income plan ฿51,000; total outflow ฿52,550; planned surplus -฿1,550.

Investment/savings lines are classified separately from consumption expenses:
- K-US500X-A(A): ฿10,000
- EGAS Saving: ฿7,000

### Retirement assumptions

- Current age: 34
- Retirement age: 55
- Starting capital: ฿800,000
- Monthly contribution: ฿17,000
- Expected nominal annual return: 5%
- Annual inflation: 2.5%
- Inheritance assumption: ฿0

Starting capital is a retirement/investment projection input and is not added as a second asset in Net Worth. Its value (฿800,000) matches the PVD amount shown on the separate Net Worth sheet, but the workbook does not explicitly identify the projection input as the same PVD account; the app therefore keeps it as a model assumption only and does not add another asset.

## Not imported as confirmed data

- Any actual transactions: all monthly Actual columns are blank / NO ACTUALS.
- Credit-card liabilities / other debt: source value 0 is a placeholder and not verified.
- Opening cash / bank and opening credit card debt: source values 0 are unverified.
- Cost basis for securities or gold: not provided; no realized/unrealized P&L or ROI calculated.
- Other asset / emergency reserve / child reserve goals with zero placeholders: not imported as actionable goals.
- Annual dashboard totals are sums of the two populated months only; they are not treated as a complete 12-month annual plan.

## Mapping / collision rules

- Exact-name asset match: link existing asset ID and preserve its current value/category; do not overwrite user data.
- No exact-name asset match: create a new asset using workbook-reported value and valuation date Dec 2026.
- Portfolio holding match: add a holding only when the same name is not already linked.
- Goal match by normalized name: preserve existing goal; do not create duplicate.
- Monthly plan: create a month only if STARK has no plan for that month.
- Retirement assumptions: import only when STARK has no saved assumptions.
- Workbook source ID is recorded in Import History to block duplicate import.
- Any storage write error rolls the in-memory state back.

## 4.1.0 model integrity additions

- `assets` is the single source of truth for Net Worth. `portfolioHoldings` is a linked projection and is not summed again.
- Imported Monthly Plan lines receive stable IDs and derived totals are recalculated from line items before saving.
- Dashboard visibility, disclosure states, and view preset are stored in `uiPreferences`; this does not alter accounting data.
- Use `MODEL_AUDIT_TH.md` for the complete model inventory, relationships, validation rules, and calculation definitions.

## STARK 4.1.1 — Monthly Plan presentation update
- Monthly Plan lines are presented as separate cards with per-item semantic icon and Thai descriptor.
- Fixed / Variable / Savings groups show item count and subtotal, and remain collapsible.
- Edit and delete controls have accessible labels and mobile-sized targets.
- This is a presentation-only update: no data-model fields or financial calculation rules changed.


## STARK 4.1.3 — One-button Monthly Plan to Actual
- เพิ่มปุ่มเดียว “บันทึก Actual ทั้งหมด” สำหรับรายรับตามแผน, ค่าใช้จ่าย และออม/ลงทุนในเดือนที่เลือก
- รายรับตามแผนเป็นยอดรวมหนึ่งรายการ; รายการใน Plan ถูกสร้างเป็น Transaction แยกบรรทัดและเชื่อมด้วย `monthlyPlanMonth` + `monthlyPlanLineId`
- ข้ามบรรทัดที่มี Actual เชื่อมอยู่แล้ว และไม่สร้างรายรับซ้ำเมื่อมี Actual income ในเดือนนั้นอยู่ก่อนแล้ว
- ใช้วันที่บันทึกเดียวกันตามวันที่ปัจจุบัน (หรือวันเดียวกันในเดือนที่เลือก) และช่องทางค่าใช้จ่ายเริ่มต้นจากรายการค่าใช้จ่ายล่าสุด
- Local Storage Key และ Schema 5 คงเดิม ไม่ต้องล้างข้อมูลเดิม
