# STARK 3.1.2 — QA Report

วันที่ตรวจสอบ: 29 ธันวาคม 2026

## ผลตรวจที่รันกับแพ็กเกจ 3.1.2

| รายการ | ผล |
|---|---|
| JavaScript syntax (`node --check app.js`) | PASS |
| Logic regression suite (`node tests/logic.test.js`) | PASS |
| Migration จาก Schema 3 | PASS |
| Recovery จาก Schema 4 โดยอ่านข้อมูล Cash/Card เดิม | PASS |
| Auto allocation จาก Template ทั้ง 2 ช่องทาง | PASS |
| Planned รวมทุก occurrence ของเดือน แม้ชื่อหมวดไม่อยู่ใน Template | PASS |
| Matching ชื่อหมวดที่มีช่องว่างเกิน | PASS |
| Forecast คิด Actual + Planned แยก Cash/Bank และ Credit Card | PASS |
| Forecast ไม่หักกลบข้ามหมวดหรือข้ามช่องทาง | PASS |
| รายการ Planned/Actual นอกหมวดงบถูกแสดงเป็นยอดนอกงบ | PASS |
| Savings Ledger sync ซ้ำโดยไม่สร้างรายการซ้ำ | PASS (ชุดทดสอบเดิม) |
| Storage Key และ Schema เดิม | PASS — `stark_financial_os_v3_core`, Schema 5 |
| Chromium visual test รอบ 3.1.2 | NOT RUN — browser process ไม่พร้อมตอบสนองในสภาพแวดล้อมทดสอบนี้ |
| iPhone Safari จริง | NOT RUN |

## ตัวอย่าง Planned จากเคสผู้ใช้

เดือนมกราคม 2570 (ข้อมูลจำลองเพื่อทดสอบ ไม่ใช่ข้อมูลจริงในบัญชีผู้ใช้):

- Party Baan N' Pim — 400 บาท (Cash/Bank)
- ค่าอาหาร — 120 บาท (Cash/Bank)
- ค่าอาหาร — 200 บาท (Credit Card)
- Planned รวม 720 บาท: Cash/Bank 520 บาท, Credit Card 200 บาท
- งบจำลองรวม 16,000 บาท; ไม่มี Actual ในตัวอย่าง

ผล Forecast:

- Cash/Bank คาดว่าเหลืองบ 10,480 บาท
- Credit Card คาดว่าเหลืองบ 4,800 บาท
- รวมยอดคงเหลือที่แสดง 15,280 บาท

## Regression: หมวดนอกงบและงบเกิน

ทดสอบกรณี Cash/Bank มีงบเหลือ แต่ Credit Card เกินงบ รวมถึง Planned 250 บาทที่ใช้หมวดไม่มีใน Template ผลคือรายการยังถูกรวมใน Planned และแสดงเป็นยอดนอกงบ โดยไม่ใช้ยอด Cash/Bank ไปหักล้างยอด Credit Card

## ขอบเขตที่ยังไม่ได้ทดสอบ

- ยังไม่ได้ทดสอบบน iPhone จริงหรือ Safari จริง
- ยังไม่ได้รัน visual browser test รอบ 3.1.2 และยังไม่ได้ตรวจ horizontal overflow ด้วย browser ในรอบนี้
- ยังไม่ได้ deploy หรือ commit ไป GitHub Pages; การเชื่อมต่อ GitHub ที่ใช้ก่อนหน้านี้ปฏิเสธ write request (HTTP 403)
- การบันทึก Savings เป็น Savings Ledger ภายใน STARK ไม่ใช่คำสั่งโอนเงินจริงผ่านธนาคาร

## การคุ้มครองข้อมูล

- ไม่เปลี่ยน Storage Key `stark_financial_os_v3_core`
- ไม่เพิ่มเลข Schema; ยังคง Schema 5
- ไม่ลบข้อมูล Planned, transactions, assets, budgets, savings ledger หรือ monthly closing ที่มีอยู่
- แนะนำให้ Export Backup ใน Settings ก่อนอัปโหลดไฟล์ทับทุกครั้ง
