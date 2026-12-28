# STARK Financial OS 3.1 — Forecast & Wealth Dashboard

## วางไฟล์ทับใน Repository V3
ไฟล์ทุกชิ้นอยู่ระดับ Root:
- `index.html`
- `app.js`
- `stark.css`
- `manifest.webmanifest`
- `icon.svg`

## ฟีเจอร์ใหม่
1. Scheduled Expenses: สร้างรายการจ่ายล่วงหน้าแบบครั้งเดียว / รายเดือน / รายปี
2. บันทึกแผนเป็น Actual ได้จากหน้ารายการแผน ระบบเชื่อม Schedule ID และตัดออกจาก Forecast เพื่อไม่ให้นับซ้ำ
3. Forecast แยก Cash/Bank และ Credit Card พร้อมเทียบงบประมาณ
4. Dashboard รายรับ–รายจ่ายย้อนหลัง 6 เดือน
5. สัดส่วนค่าใช้จ่ายตามหมวด และสัดส่วนสินทรัพย์ตามประเภท
6. เพิ่ม/แก้ไขประเภทสินทรัพย์ และทะเบียนหนี้สิน
7. iPhone-first layout, touch targets, outline SVG icons, light/dark theme

## ความเข้ากันได้กับข้อมูล V3 เดิม
- ใช้ Storage Key เดิม: `stark_financial_os_v3_core`
- คง `schemaVersion: 3` และข้อมูล `transactions`, `budgets`, `assets`
- เพิ่ม `plannedExpenses` และ `completedSchedules` หากไม่มีจะสร้างเป็น array ว่าง
- สินทรัพย์เดิมที่ไม่มี `category` จะแสดงเป็น “อื่น ๆ / ยังไม่จัดประเภท” โดยไม่ลบหรือเขียนทับชื่อ/มูลค่าเดิม
- ไม่ได้อ่านหรือแก้ Local Storage ของ V2

## Accounting / Forecast
- ACTUAL เท่านั้นรวมใน actual totals
- PENDING / TEST / VOID ถูกตัดออกจาก actual totals
- Cash/Bank expense ใช้ Cash/Bank Budget
- Credit Card expense ใช้ Credit Card Budget
- Card payment เป็น cash outflow / liability settlement ไม่ใช่ expense รอบใหม่
- Forecast = Actual expense + Scheduled expenses ที่ยังไม่ถูกบันทึกเป็น actual
- เมื่อตั้งแผนเป็นรายจ่าย Actual ระบบจะบันทึก link กับ occurrence และไม่นับ planned occurrence ซ้ำ

## ข้อจำกัดก่อน Production
- Forecast เป็นการประมาณการจากรายการที่ผู้ใช้วางแผน ไม่ใช่การทำนายอัตโนมัติจากบัญชีธนาคาร
- ต้องทดสอบกับ Backup สำเนาจริงและตรวจยอดก่อนใช้แทนระบบจริง
- ไม่มีข้อมูลการเงินจริงฝังอยู่ในชุดไฟล์นี้


## QA
ดูผลทดสอบเบื้องต้นใน `QA_REPORT_TH.md` — ผ่าน JavaScript syntax check และ Browser simulation ที่ viewport iPhone 393×852; ยังไม่ใช่การรับรองบน iPhone Safari จริง
