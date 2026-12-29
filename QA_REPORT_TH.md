# STARK 3.1.1 — QA Report

วันที่ตรวจสอบ: 29 ธันวาคม 2026

## ผลตรวจ

| รายการ | ผล |
|---|---|
| JavaScript syntax (`node --check app.js`) | PASS |
| Migration จาก Schema 3 | PASS |
| Recovery จาก Schema 4 โดยอ่านข้อมูล Cash/Card เดิม | PASS |
| Auto allocation จาก Template ทั้ง 2 ช่องทาง | PASS |
| แยก Actual Cash/Bank กับ Credit Card | PASS |
| แยก Planned Expenses ตามช่องทางชำระ | PASS |
| Over Budget ติดลบเฉพาะช่องทางและไม่โยกงบ | PASS |
| Monthly Closing รวมเฉพาะยอดบวกแยกซองงบ | PASS |
| ป้องกันการเพิ่ม Template ลงเดือนที่ปิดแล้ว | PASS |
| Savings Ledger sync ซ้ำโดยไม่สร้างรายการซ้ำ | PASS |
| UI test บน Chromium viewport 393×852 และ 320×740 CSS px | PASS |
| JavaScript page errors ใน UI test | 0 |
| Horizontal overflow ใน viewport ที่ทดสอบ | ไม่พบ |

## ชุดข้อมูลจำลองที่ใช้ตรวจ

หมวดค่าใช้จ่ายประจำวัน:

- งบ Cash/Bank: 5,000 บาท
- งบ Credit Card: 3,000 บาท
- Actual Cash/Bank: 1,200 บาท (เงินสด 1,000 + ธนาคาร 200)
- Actual Credit Card: 3,500 บาท
- Planned Cash/Bank: 700 บาท
- Planned Credit Card: 400 บาท

ผลที่คาดหวังและได้รับ:

- Cash/Bank เหลือ 3,800 บาท
- Credit Card เกินงบ 500 บาท
- Planned Expenses รวม 1,100 บาท แยกตามช่องทาง
- Savings ที่เตรียมบันทึกเมื่อปิดเดือน: 3,800 บาท
- ยืนยันว่าการเพิ่มหมวดใน Template หลังปิดเดือนจะไม่แก้ไขงบของเดือนที่ปิดแล้ว
- ยอดเกินงบบัตร 500 บาทไม่ถูกหักกับยอด Cash/Bank ที่เหลือ

## ขอบเขตที่ยังไม่ได้ทดสอบ

- ยังไม่ได้ทดสอบบน iPhone จริงหรือ Safari จริง การทดสอบ UI เป็น Chromium ที่จำลอง viewport และ touch
- ยังไม่ได้ deploy ไป GitHub Pages
- การบันทึก Savings เป็น Savings Ledger ภายใน STARK ไม่ใช่คำสั่งโอนเงินจริงผ่านธนาคาร
- หากข้อมูล Backup Schema 4 ไม่มี legacy Cash/Card arrays เหลืออยู่ ระบบคงยอดรวมเดิมไว้ที่ Cash/Bank เพื่อไม่ให้ยอดสูญหาย ต้องตรวจสอบ Template หลัง migrate

## สถานะการเผยแพร่

แพ็กเกจนี้สร้างและทดสอบในเครื่องแล้ว แต่ยังไม่ได้ commit หรือเผยแพร่ไปยัง GitHub Repository เนื่องจากการเชื่อมต่อในรอบนี้ไม่มีสิทธิ์เขียน branch ของ Repository
