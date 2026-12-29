# STARK 3.1.5 — QA Report

วันที่ตรวจสอบ: 29 ธันวาคม 2026

## สรุปผล

| รายการ | ผล |
|---|---|
| JavaScript Syntax (`node --check app.js`) | PASS |
| Logic Regression Suite (`node tests/logic.test.js`) | PASS |
| DOM/UI smoke test (`node tests/smoke.test.js`) | PASS |
| HTML IDs | PASS — 147 IDs ไม่ซ้ำ |
| Static asset references | PASS — CSS / JS / Manifest / Icon |
| Storage Key / Schema | PASS — คง `stark_financial_os_v3_core` / Schema 5 |
| Migration Schema 3 และ Schema 4 | PASS — รวมกรณีธุรกรรมเดิมไม่มี ID |
| Planned Forecast แยก Cash/Bank และ Card | PASS |
| Planned ที่ยังค้างถูกกันออกจาก Savings | PASS |
| Planned เพิ่ม/แก้/ยกเลิกหลังปิดเดือน | PASS — ปรับ Ledger ผ่าน Adjustment |
| Savings transfer amount | PASS — รวมเฉพาะ Cash/Bank |
| Legacy Credit Card Ledger | PASS — สร้าง Adjustment ย้อนกลับ |
| Startup reconciliation | PASS — ปรับยอดเดือนเก่าที่ปิดแล้วตั้งแต่เริ่มแอป |
| Recurring Plan / Completed occurrence | PASS — ใช้เดือนของ occurrence เดิม แม้แก้วันที่ธุรกรรม |
| Non-expense transaction linked to Plan | PASS — ไม่ทำเครื่องหมาย Planned Expense ว่าเสร็จ |
| Unbudgeted Cash/Bank | PASS — ปิดเดือนไม่ได้จนกว่าจะจัดหมวด |
| Unbudgeted Credit Card | PASS — แจ้งเตือน แต่ไม่กันการปิด Savings Cash |
| Closed-month unbudgeted Cash/Bank Actual | PASS — บล็อกการเพิ่มรายการใหม่/แก้รายการนอกหมวดในเดือนปิดแล้ว |
| Closed-month unbudgeted Cash/Bank Planned | PASS — ป้องกันแผนที่กระทบเดือนปิดแล้วและไม่มีหมวดงบ |
| Legacy closed-month unbudgeted activity | PASS — คงยอด Ledger ล่าสุดและแสดง Needs Review แทนการคาดเดา |
| Backup validation | PASS — ตรวจวันที่, จำนวนเงิน, ID ซ้ำ, ชื่อหมวดซ้ำ, schedule keys, Budget, Planned, Ledger และ Closing |
| Close twice / Sync twice | PASS — ไม่สร้างยอดซ้ำ |
| Storage failure | PASS — ปิดเดือน rollback เมื่อบันทึก Local Storage ไม่สำเร็จ |
| Chromium headless visual test | NOT RUN — Chromium process ไม่ตอบสนองใน runtime นี้ |
| iPhone Safari จริง | NOT RUN — ต้องทดสอบบนอุปกรณ์จริง |

## การแก้ไขและปรับปรุงใน 3.1.5

1. **Closed-month unbudgeted guard:** ป้องกัน Actual/Planned Cash/Bank นอกหมวดงบในเดือนปิดแล้ว
2. **Needs Review safety:** หากข้อมูลเก่ามี Cash/Bank นอกงบ ระบบไม่เดายอด Savings และคงยอด Ledger ล่าสุดไว้จนผู้ใช้จัดหมวด
3. **Ledger key parsing:** แยก ID และ channel ด้วย delimiter ตัวสุดท้าย

## การแก้ไขและปรับปรุงใน 3.1.4

1. **Savings Closing แบบ Planned-aware:** คำนวณเงินเหลือรายซองเป็น `max(0, Budget − Actual − Planned)` เฉพาะ Cash/Bank; Credit Card ไม่ใช่เงินสดและไม่เข้า Savings
2. **ปรับเดือนเก่าที่ปิดไปแล้วอัตโนมัติ:** เมื่อเปิดแอป ระบบ Reconcile ทุกเดือนที่มีสถานะ closed และสร้าง Adjustment เพื่อกลับรายการ Card เดิม/สำรอง Planned ที่ยังค้าง โดยไม่ต้องให้ผู้ใช้แก้ธุรกรรมก่อน
3. **Historical budget safety:** หากเดือนเก่าไม่มี Monthly Budget บันทึกไว้ ระบบจะไม่สร้างงบย้อนหลังจาก Template ปัจจุบันเพื่อคำนวณ Savings ปลอม และจะคงยอด Cash Ledger เดิมไว้
4. **Planned หลังปิดเดือน:** เพิ่ม/แก้/ยกเลิก Planned จะ Sync เดือนที่ปิดแล้วทั้งหมดและปรับ Ledger ด้วย Adjustment
5. **Scheduled occurrence:** เมื่อบันทึก Planned เป็น Actual จะ mark completed ที่เดือนของ occurrence เดิม ไม่ใช่เดือนของวันที่ธุรกรรมที่อาจถูกเลื่อน; ธุรกรรมที่เปลี่ยนเป็นประเภทอื่นหรือไม่ใช่ ACTUAL จะไม่ mark ว่าเสร็จ
6. **Unbudgeted Cash/Bank gate:** ปิดเดือนไม่ได้เมื่อมี Planned หรือ Actual Cash/Bank ที่ไม่มีหมวดงบ เพื่อป้องกันยอด Savings สูงเกินจริง; ผู้ใช้ต้องจัดหมวดให้เรียบร้อยก่อน ส่วน Card นอกงบจะแสดงคำเตือนโดยไม่กระทบ Cash Savings
7. **Backup Validation:** ตรวจข้อมูลหลักและชนิดข้อมูลเพิ่ม รวมถึงวันจริง, เดือน, จำนวนเงิน, ID ซ้ำ, ชื่อหมวดซ้ำใน Monthly Budget, Completed Schedule key, เดือนภายใน Closing และช่องทาง Ledger; รองรับ Legacy Schema 3/4 ที่รายการธุรกรรมไม่มี ID โดย Normalize จะกำหนด ID ให้
8. **Data safety:** เก็บ Storage Key `stark_financial_os_v3_core` และ Schema 5; ใช้ Adjustment แทนการลบประวัติ Ledger

## Regression scenarios ที่ผ่าน

- เพิ่ม Actual Cash/Bank นอกหมวดในเดือนปิด → ถูกปฏิเสธ ไม่ทำให้ Savings สูงเกินจริง
- เพิ่ม/แก้ Planned Cash/Bank นอกหมวดที่เกิดในเดือนปิด → ถูกปฏิเสธ
- พบรายการ Cash/Bank นอกงบจากข้อมูลเก่าของเดือนปิด → คงยอด Savings เดิมและตั้ง Needs Review

- Cash Budget 5,000, Actual 1,200, Planned Cash 700 → Savings = 3,100 ไม่ใช่ 3,800
- Card budget ที่เหลือไม่เพิ่ม Savings
- Legacy Card Ledger 3,000 → Adjustment -3,000 และ net card ledger = 0
- เดือนเดิมที่ปิดไว้ก่อนอัปเดต → Reconcile อัตโนมัติเมื่อติดตั้งรุ่นนี้
- เพิ่ม Planned 1,000 หลังปิดเดือน → Savings ลด 1,000 ผ่าน Adjustment
- แก้ Planned จาก 1,000 เป็น 2,000 → Savings ปรับลดเพิ่มอีก 1,000
- ยกเลิก Planned 2,000 → Savings ปรับกลับตามยอดใหม่
- เปลี่ยนวัน Actual ที่ผูกกับ Planned → Completed Schedule ยังคงชี้ไป occurrence month เดิม
- เปลี่ยนธุรกรรมผูกแผนเป็น Income/PENDING → ไม่ mark แผนว่าเสร็จ
- Unbudgeted Cash/Bank Planned/Actual → ปิดเดือนไม่ได้จนจัดหมวด
- Unbudgeted Credit Card → ไม่กัน Cash Savings close
- Planned ที่บันทึกเป็น Actual แล้วไม่ถูกนับซ้ำ
- Monthly/Yearly recurring plans และ completed occurrences
- Backup ที่มีวันที่ผิด, จำนวนเงินไม่ถูกต้อง, ID ซ้ำ, category ซ้ำ, schedule key ผิด, ledger channel ผิด หรือ closing month mismatch ถูกปฏิเสธก่อน Import
- Storage write failure ระหว่าง close → rollback ไม่เหลือสถานะปิดเดือนลวง

## ขอบเขตและข้อจำกัด

- Savings Ledger เป็นบัญชีติดตามยอดออมภายใน STARK ไม่ใช่คำสั่งโอนเงินจริงผ่านธนาคาร
- Unbudgeted Cash/Bank ต้องจัดหมวดก่อนปิดเดือน; ระบบไม่เดาว่าควรหักจากซองงบใด
- Browser visual test แบบ Chromium และ iPhone Safari จริงยังไม่ได้ดำเนินการในสภาพแวดล้อมนี้
- ยังไม่ได้ Deploy หรือ Commit ไป GitHub Pages

## วิธีทดสอบซ้ำ

```bash
node --check app.js
node --check tests/logic.test.js
node --check tests/smoke.test.js
node tests/logic.test.js
node tests/smoke.test.js
```

## Data protection

- สำรอง Backup ก่อน Deploy ทุกครั้ง
- Storage Key เดิม: `stark_financial_os_v3_core`
- Schema เดิม: `5`
- การย้อนยอดใช้ Adjustment ไม่ลบประวัติเดิม
