# STARK 4.1.0 — Model Architecture & Integrity Audit

วันที่จัดทำ: 29 ธันวาคม 2026  
Local Storage Key: `stark_financial_os_v3_core`  
Schema: `5` (คงเดิมเพื่อรองรับการอัปเกรดทับรุ่นเดิม)

## 1. หลักการออกแบบ Model

- เก็บข้อมูลต้นทางเพียงแห่งเดียว (Single Source of Truth) และให้หน้าสรุปคำนวณจากข้อมูลต้นทาง
- Plan, Planned และ Actual เป็นคนละสถานะและห้ามรวมความหมายเข้าด้วยกัน
- Portfolio Holdings เป็นรายการแสดงผล/ข้อมูลเชื่อมกับสินทรัพย์ ไม่ใช่สินทรัพย์ชุดที่สองสำหรับคำนวณ Net Worth
- Goal funding source เป็นข้อมูลบอกวัตถุประสงค์ของเงิน ไม่ใช่คำสั่งโอนหรือลดยอดสินทรัพย์
- Retirement starting capital เป็นสมมติฐานของเครื่องจำลอง ไม่ถูกบวกเป็นสินทรัพย์ซ้ำ
- การปิดเดือนใช้ยอด Cash/Bank เท่านั้นในการคำนวณ Savings Ledger; ยอด Credit Card ไม่ใช่เงินสด
- การนำเข้าข้อมูลต้องตรวจสอบก่อนเขียน และต้องคืน State หากบันทึกลง Local Storage ไม่สำเร็จ

## 2. Data Models

| Model | บทบาท | ข้อมูลหลัก / ความสัมพันธ์ |
|---|---|---|
| `transactions` | เหตุการณ์เงินจริง | `id`, `type`, `amount`, `date`, `status`, `category`, `method`, `incomeClass`, `scheduleId`, `scheduleMonth`, `note`; `type` ได้แก่ income, expense, payment, saving, transfer |
| `budgets` | โครงสร้างงบรุ่นเก่าเพื่อ Migration | Object แยกเดือนและ channel cash/card; ไม่ใช่แหล่งข้อมูลหลักของงบรุ่นปัจจุบัน |
| `budgetTemplates` | แม่แบบหมวดงบ | `id`, `name`, `icon`, `cashAmount`, `cardAmount`, `amount`, `active`, `createdAt` |
| `monthlyBudgets` | ซองงบของแต่ละเดือน | key เป็น `YYYY-MM`; แถวมี `id`, `templateId`, `name`, `cashAmount`, `cardAmount`, `amount`, `source`, `icon` |
| `plannedExpenses` | รายจ่ายในอนาคตที่ยังไม่เกิดจริง | `id`, `name`, `category`, `amount`, `date`, `method`, `repeat`, `until`, `status`, `planGroupId`, `planGroupStart`, `planGroupEnd`, `planGroupFrequency` |
| `completedSchedules` | ป้องกัน Planned ถูกนับซ้ำหลังบันทึกเป็น Actual | string key รูปแบบ `plannedId|YYYY-MM` |
| `assets` | แหล่งข้อมูลหลักของสินทรัพย์และหนี้สิน | `id`, `kind` (asset/debt), `name`, `value`, `category`, `assetClass`, `units`, `unitLabel`, `valuationDate`, `asOfDate`, `note`, `source` |
| `portfolioHoldings` | รายการพอร์ตสำหรับแสดงรายละเอียด | `id`, `assetId`, `name`, `category`, `assetClass`, `units`, `unitLabel`, `reportedValue`, `valuationDate`, `source`; ถ้ามี `assetId` จะอ้างอิงมูลค่าจาก `assets` |
| `goals` | เป้าหมายทางการเงิน | `id`, `name`, `targetAmount`, `savedAmount`, `targetDate`, `monthlyContribution`, `fundingSource`, `sourceNote` |
| `monthlyPlans` | แผนรายรับและเงินไหลออกระดับเดือน | key และ `month` เป็น `YYYY-MM`; มี `incomePlan`, `lines[]`; แต่ละ line มี `id`, `name`, `amount`, `group` |
| `savingsLedger` | ประวัติเงินส่วนต่าง/การปรับยอดเมื่อปิดเดือน | `id`, `month`, `categoryId`, `categoryName`, `channel`, `amount`, `kind`, `closingId`, `createdAt` |
| `monthlyClosings` | สถานะและผลลัพธ์การปิดเดือน | key และ `month` เป็น `YYYY-MM`; มี `status`, `transferAmount`, `plannedReserve`, `initialSyncDone`, `needsReview` ตามรายการที่มี |
| `retirementAssumptions` | สมมติฐานเครื่องจำลองเกษียณ | `currentAge`, `targetAge`, `startingCapital`, `monthlyContribution`, `annualReturn`, `inflation`, `inheritance` (ถ้ามี) |
| `workbookImportHistory` | ป้องกันนำเข้า Workbook ซ้ำและตรวจประวัติ | `id`, `sourceId`, `importedAt`, `mode`, สถิติการเพิ่ม/เชื่อมข้อมูล |
| `workbookMeta` | แหล่งที่มาและสถานะการ Reconcile ของ Workbook | `sourceId`, `asOfDate`, `importedAt`, `reconciliation`, `notes` |
| `uiPreferences` | การตั้งค่าการแสดงผล ไม่ใช่ข้อมูลการเงิน | `dashboard.preset`, `dashboard.visible`, `dashboard.collapsed` |

## 3. Single Source of Truth & Calculation Rules

### Actual Cashflow

- รายรับจริงมาจาก `transactions` ที่เป็น Actual และ `type=income`
- รายจ่ายบริโภคจริงมาจาก `transactions` ที่เป็น Actual และ `type=expense`
- การชำระบัตร (`type=payment`) ไม่ถูกนับเป็นรายจ่ายบริโภคซ้ำ
- Saving / Investment เป็นเงินไหลออกจากบัญชี แต่แยกจากค่าใช้จ่ายบริโภค
- Net Cashflow ของหน้า Home เป็นรายรับจริงลบรายจ่ายบริโภคจริง ไม่ใช่ยอดเงินสดคงเหลือในบัญชี

### Budget / Forecast

- Budget Remaining = Allocated Budget − linked Actual expense
- Forecast Remaining = Allocated Budget − linked Actual expense − unpaid Planned
- Cash/Bank และ Credit Card คำนวณคนละช่องทาง ไม่หักกลบกัน
- รายจ่ายนอกงบรวมใน Actual Cashflow แต่ไม่ถูกโยกไปหักซองงบหมวดอื่น
- การเกินงบจะเกิดเมื่อ Actual ของหมวดและช่องทางนั้นเกินวงเงินที่จัดสรร

### Monthly Plan

- Consumption Expense Plan = ผลรวม Fixed expense + Variable expense
- Investment Plan = ผลรวม Savings / investment
- Total Outflow Plan = Consumption Expense Plan + Investment Plan
- Plan Surplus = Income Plan − Total Outflow Plan
- Actual Outflow ในรายงานเปรียบเทียบ = Actual expense + Actual saving
- ถ้าไม่มี Actual ให้แสดงสถานะไม่มีข้อมูล ไม่แทนด้วยรายจ่ายจริงศูนย์

### Wealth / Portfolio

- Net Worth = ผลรวม `assets` ที่ kind=asset − ผลรวม `assets` ที่ kind=debt
- Liquidity = `assets` กลุ่ม cash
- Market Assets = `assets` กลุ่ม investment + gold
- PVD/retirement รวมใน Total Assets แต่แยกจาก Portfolio ที่ผู้ใช้บริหารเอง
- `portfolioHoldings` ไม่ถูกนำไปบวกซ้ำใน Net Worth

### Goals / Retirement

- Goal Remaining = max(Target − Saved, 0)
- Required Monthly Contribution คำนวณจากเงินเป้าหมายที่เหลือและจำนวนเดือนถึงวันเป้าหมาย เมื่อมีวันที่เป้าหมายที่ตรวจสอบแล้ว
- Funding Source เป็นข้อมูลกำกับเท่านั้น ไม่ได้หักเงินจากสินทรัพย์
- Retirement Projection ใช้ assumptions แยกจากสินทรัพย์จริง และไม่เพิ่ม Starting Capital ไปใน Net Worth

## 4. Integrity Checks ในรุ่น 4.1.0

หน้า Settings เพิ่ม Model Integrity Audit สำหรับตรวจ:

- ชื่อสินทรัพย์/หนี้สินซ้ำหรือไม่มีประเภท/มูลค่าตัวเลข
- Portfolio Holding ที่ไม่มี Asset ต้นทาง, มีความสัมพันธ์ซ้ำ หรือมูลค่าไม่ตรงกับ Asset
- Goal ที่มีวันที่ไม่ถูกต้องหรือยอดสะสมเกิน Target
- Monthly Plan line ID ว่าง/ซ้ำ รวมถึงยอดย่อยกับยอดรวมไม่ตรงสูตร
- Transaction / Completed Schedule ที่อ้าง Planned ที่ไม่มีอยู่
- Monthly Budget ที่อ้าง Template ที่ไม่พบ
- Savings Ledger ที่อ้าง Budget Category หรือ Monthly Closing ที่ไม่พบ
- Workbook Import History ซ้ำ
- Retirement Assumptions ที่ไม่ผ่าน validation

คำเตือนเป็น Diagnostic เท่านั้น ไม่เปลี่ยนหรือลบข้อมูลทางการเงินอัตโนมัติ

## 5. Dashboard Preferences

Dashboard มี preset 3 แบบ:

- `simple`: แสดง Net Worth, Actual Cashflow, Allocation, Forecast, Budget Categories และ Financial Modules; ซ่อน Planned, Recent และ Trends เพื่อลดความหนาแน่น
- `full`: แสดงทุก section และขยายรายละเอียด
- `wealth`: เน้น Net Worth, Financial Modules และแนวโน้มย้อนหลัง
- `custom`: เกิดเมื่อผู้ใช้ปรับ checkbox แสดง/ซ่อนแต่ละ section เอง

ผู้ใช้สามารถขยายทั้งหมด, ย่อทั้งหมด, ซ่อน/แสดงแต่ละ section และคืนค่า Simple ได้ ค่าตั้งค่านี้บันทึกใน `uiPreferences` ไม่กระทบยอดทางการเงิน

## 6. Upgrade / Data Preservation

- Local Storage Key คงเดิม: `stark_financial_os_v3_core`
- Schema คงเดิม: `5`
- ค่า optional ที่ไม่มีใน Backup เก่าจะถูกเติมค่า default แบบไม่สร้างธุรกรรมจริง
- Monthly Plan lines ได้ stable ID; กรณี ID ซ้ำข้ามเดือนจะถูกสร้างใหม่ให้ไม่ชนกัน
- Monthly Plan totals ถูกคำนวณใหม่จากรายการย่อยระหว่าง Normalize
- การ Normalize ที่เปลี่ยนโครงสร้างจะพยายามบันทึกลง Local Storage; หากบันทึกไม่สำเร็จจะแจ้งเตือนให้ Backup
- Portfolio Holdings ที่ผูก Asset เป็น projection; การอัปเดตข้อมูล Asset จะ sync metadata/value ของ Holding

## 7. ขอบเขตที่ยังต้องตรวจด้วยผู้ใช้

- ยังต้องตรวจบน iPhone Safari จริง รวม Safe Area, Keyboard, touch targets และการติดตั้ง Add to Home Screen
- ต้องตรวจยอดสินทรัพย์และหนี้สินของผู้ใช้จริงหลังอัปเกรด ไม่ควรใช้ค่าตัวอย่างจาก Workbook ที่อ้างอิง Dec 2026 เป็นยอดปัจจุบันโดยไม่ Reconcile
- Goal saved amount ยังเป็นค่าที่ผู้ใช้จัดการใน Goal model ไม่ได้สร้างจากธุรกรรม Saving โดยอัตโนมัติ
- Monthly Plan CSV import เป็นการนำเข้าแผนรายเดือน ไม่ใช่การนำเข้าทุก Model จาก `.xlsx` โดยตรง
