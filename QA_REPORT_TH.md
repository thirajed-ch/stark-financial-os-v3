# STARK 3.3.2 — QA Report

ปรับหน้า Budget ให้ใช้งานง่ายบน iPhone โดยคง Storage Key และ Schema 5

# STARK 3.3.2 — Simple Budget Mobile UI QA Report

วันที่ตรวจสอบ: 29 ธันวาคม 2026

## สรุปผลตรวจสอบ

| รายการ | ผล |
|---|---|
| JavaScript Syntax | PASS — `node --check app.js` |
| Logic regression | PASS — ตรวจสูตรงบ, Planned, ช่องทางชำระ และ Savings Ledger |
| DOM/UI smoke test | PASS — HTML IDs ไม่ซ้ำและทุก ID ที่ JavaScript เรียกมีอยู่ |
| Version / cache-busting | PASS — HTML, CSS, JS และ Manifest เป็น 3.3.2 |
| Budget UI structure | PASS — แยกเงินจริง / งบจัดสรร / หมวดงบ / นอกงบ / Planned |
| Forecast classification | PASS — รายจ่ายนอกงบไม่ถูกรวมเป็นยอดเกินงบของซอง |
| Storage Key / Schema | คงเดิม — `stark_financial_os_v3_core` / Schema 5 |
| Browser visual screenshot | NOT RUN — ยังไม่มีการยืนยันภาพจาก Chromium runtime |
| iPhone Safari จริง | NOT RUN — ต้องตรวจบนอุปกรณ์จริง |

## การปรับปรุง 3.3.2

1. ออกแบบหน้า Budget ใหม่ให้เรียงตามลำดับการตัดสินใจ: สรุปรายรับ–รายจ่ายจริง → งบจัดสรร → หมวดงบ → รายการนอกงบ → Planned
2. สรุป Actual Income, Actual Expense และส่วนต่างไว้ในการ์ดเดียว โดย Actual Expense รวมรายจ่ายที่ไม่ได้จัดสรรงบด้วย
3. แสดง Budget Allocation รวม พร้อม Cash/Bank และ Credit Card แยกกัน
4. แยกยอดใช้จริงในงบออกจากรายจ่ายจริงนอกงบ เพื่อไม่ให้ตัวเลขงบจัดสรรคลาดเคลื่อน
5. การ์ดหมวดแสดงวงเงิน ใช้จริง Planned และคาดว่าเหลือ/เกิน พร้อมสถานะที่อ่านง่าย
6. รายการนอกงบแสดงเป็นข้อมูลกลาง ไม่ใช้สีแดง และไม่ถูกรวมเป็นยอดเกินงบจริง
7. ย้ายรายการ Planned ไปไว้ในส่วนพับเก็บได้ ลดความยาวหน้า Budget แต่ยังเพิ่ม/แก้ไข/บันทึกจริง/ยกเลิกได้
8. Forecast overage นับเฉพาะ Planned ที่ทำให้ซองงบที่จัดสรรไว้เกินจริง โดยแยกยอด Planned นอกงบออกจากยอดดังกล่าว
9. คง Storage Key และ Schema 5 ไม่ล้าง ไม่ย้าย และไม่เขียนทับข้อมูลผู้ใช้
10. คงหน้า Budget Detail, Quick Add, Template, ปิดเดือน, Savings Ledger และ Backup/Restore เดิม

## ข้อจำกัด QA

- Logic tests และ DOM smoke tests ผ่าน แต่ไม่ได้แทนการทดสอบภาพและพฤติกรรมจริงบน Safari
- ยังไม่ได้ตรวจแป้นพิมพ์ iOS, keyboard dismissal, safe-area จริง, VoiceOver หรือ Add to Home Screen
- ยังไม่ได้ Deploy ไป GitHub Pages

## วิธีทดสอบซ้ำ

```bash
node --check app.js
node --check tests/logic.test.js
node --check tests/smoke.test.js
node --test tests/*.test.js
```

---

# STARK 3.1.8 — iPhone UX QA Report

วันที่ตรวจสอบ: 29 ธันวาคม 2026

## สรุปผล 3.1.8

| รายการ | ผล |
|---|---|
| JavaScript Syntax (`node --check app.js`) | PASS |
| Logic Regression Suite (`node --test tests/*.test.js`) | PASS — 2 suites, 0 failures |
| DOM/UI smoke test | PASS — HTML IDs และองค์ประกอบ UI ครบ |
| Mobile CSS contract | PASS — safe-area, touch target และ 16px form fields |
| Version / cache-busting references | PASS — 3.1.8 ตรงกัน |
| Storage Key / Schema | ไม่เปลี่ยน — `stark_financial_os_v3_core` / Schema 5 |
| Chromium headless visual screenshot | NOT RUN — โปรเซส Chromium ค้างใน runtime นี้ |
| iPhone Safari จริง | NOT RUN — ต้องทดสอบบนอุปกรณ์จริง |

## การปรับปรุงใน 3.1.8

1. เพิ่ม safe-area สำหรับ status bar / notch และ Home Indicator
2. เพิ่มพื้นที่แตะปุ่มและเมนูจัดการให้เหมาะกับนิ้ว
3. เพิ่มขนาด input/select เป็น 16px เพื่อป้องกัน Safari zoom-on-focus
4. ปรับ Dialog เป็น Bottom Sheet พร้อม scroll ภายใน, header sticky และปุ่มบันทึกเข้าถึงง่าย
5. จัดตัวกรองธุรกรรมเป็นแนวตั้งบนจอแคบ
6. ปรับ typography, spacing และ responsive layout สำหรับจอเล็ก
7. ไม่แก้สูตร Budget, Forecast, Closing หรือ Savings Ledger และคง Storage Key / Schema เดิม

## ขอบเขตการทดสอบ

การทดสอบ Node.js ตรวจ Syntax, Logic และ DOM smoke test แต่ไม่สามารถยืนยันพฤติกรรมของ iOS keyboard, Safari viewport และ safe-area บนอุปกรณ์จริงได้ จึงยังต้องตรวจบน iPhone Safari ทั้งโหมด Browser และ Add to Home Screen ก่อนใช้งานจริง

---

# STARK 3.1.7 — QA Report

วันที่ตรวจสอบ: 29 ธันวาคม 2026

## สรุปผล

| รายการ | ผล |
|---|---|
| JavaScript Syntax (`node --check app.js`) | PASS |
| Logic Regression Suite (`node tests/logic.test.js`) | PASS |
| DOM/UI smoke test (`node tests/smoke.test.js`) | PASS — ตรวจโครงสร้างและการผูก UI; ไม่ใช่การทดสอบภาพบน Safari |
| HTML IDs | PASS — 149 IDs ไม่ซ้ำ |
| Static asset references | PASS — CSS / JS / Manifest / Icon |
| Storage Key / Schema | PASS — คง `stark_financial_os_v3_core` / Schema 5 |
| Migration Schema 3 และ Schema 4 | PASS — รวมกรณีธุรกรรมเดิมไม่มี ID |
| Category rename synchronization | PASS — ตรวจ Template, Monthly Budget, Transactions, Planned และ Ledger labels |
| Safe category removal | PASS — อนุญาตหมวดว่างในเดือนเปิด; บล็อกเมื่อมี Actual, Planned, Savings หรือเดือนปิด |
| VOID list visibility | PASS — ซ่อนจากรายการหลัก; เปิดดูได้ด้วยตัวกรอง |
| Transaction status preservation | PASS — แก้ไขรายการ PENDING เดิมโดยไม่เปลี่ยนสถานะ |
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

## การแก้ไขและปรับปรุงใน 3.1.7

1. **Compact action menus:** รวมคำสั่งจัดการธุรกรรมและ Planned หลังปุ่ม “จัดการ” เพื่อลดความรกบนมือถือ
2. **VOID visibility:** ซ่อนรายการยกเลิกจาก Dashboard และรายละเอียดหมวด แต่ยังดู/คืนรายการได้จากประวัติธุรกรรม
3. **Simplified transaction form:** ตัดสถานะทางเทคนิคออกจากฟอร์ม และคงสถานะเดิมเมื่อแก้ไข
4. **Category rename synchronization:** เปลี่ยนชื่อ/ไอคอนแล้วซิงก์ข้อมูลที่อ้างอิง category ID เดียวกัน
5. **Safe month category removal:** นำหมวดออกจากเดือนปัจจุบันได้เฉพาะเมื่อไม่มี Actual/Planned/Savings อ้างอิงและไม่ใช่เดือนปิด
6. **Planned cancellation clarity:** คำยืนยันหยุดแผนเกิดซ้ำระบุว่ามีผลกับงวดในอนาคตทั้งหมด

## การแก้ไขและปรับปรุงใน 3.1.6

1. ซ่อน VOID จากประวัติเป็นค่าเริ่มต้นและเพิ่มตัวเลือกแสดงรายการที่ยกเลิก
2. คืนรายการ VOID กลับเป็น ACTUAL ได้ พร้อม Sync สถานะ Planned occurrence
3. ลบธุรกรรมถาวรได้เมื่อยืนยัน และคำนวณ Closed-month Savings ใหม่เมื่อเกี่ยวข้อง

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

- Savings Ledger เป็นบัญชีติดตามยอดออมภายใน STARK ไม่ใช่คำสั่งโอนรายรับ–รายจ่ายจริงผ่านธนาคาร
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


## QA เพิ่มเติม — Multi-date Planning 3.3.2

- ตรวจ syntax `app.js` ด้วย `node --check` — PASS
- `node tests/logic.test.js` — PASS (ชุด regression เดิม)
- `node tests/smoke.test.js` — PASS (ตรวจ HTML IDs, bootstrap และการมี controls สำหรับ Multi-date)
- ตรวจจาก source ว่าการสร้างหลายวันสร้าง Planned แยกตามวันที่ โดยแต่ละรายการเป็น `repeat: once` และเชื่อมด้วย `planGroupId` — PASS จากการตรวจโค้ด
- ยกเลิกชุดแผนทำเครื่องหมาย cancelled เฉพาะรายการในกลุ่มที่ยังค้าง ไม่ลบ Actual — PASS จากการตรวจโค้ด
- ยังไม่ได้ทดสอบการแสดงผลจริงใน Chromium / iPhone Safari และยังไม่ได้ Deploy ไป GitHub Pages

- แก้ Runtime Error ใน Multi-date submit: เดิมอ้างตัวแปร `plan.id` นอก scope ของ `else` ทำให้กดบันทึกโหมดหลายวันแล้วหยุดก่อน `saveState()`; เปลี่ยนเป็นตรวจสอบ ID ของ Planned ที่สร้างทุกตัวด้วย `savedPlanIds` — PASS จากการตรวจโค้ดและ regression guard ใน smoke test
- ปรับ sticky submit button ให้คงอยู่ด้านล่างและเพิ่มพื้นที่ท้ายฟอร์มสำหรับ iPhone safe area — ตรวจ CSS แล้ว; ยังต้องทดสอบบน iPhone Safari จริง
