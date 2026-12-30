# STARK Personal Financial OS 4.1.3

STARK 4.1.3 เพิ่มการบันทึก Planned ทั้งเดือนเป็น Actual ด้วยปุ่มเดียว ครอบคลุมรายรับ รายจ่าย และออม/ลงทุน โดยข้ามรายการที่มี Actual อยู่แล้วและคง Data Model เดิม

## STARK 4.1.3 — One-button Monthly Plan to Actual
- เพิ่มปุ่ม “บันทึก Actual ทั้งหมด” ในหน้า Monthly Plan
- สร้าง Actual แยกรายการสำหรับรายรับตามแผน ค่าใช้จ่าย และออม/ลงทุน พร้อมเชื่อมกลับไปยังแผนต้นทาง
- ตรวจรายการที่บันทึกแล้วเพื่อป้องกันการสร้างซ้ำ; รายรับจะไม่ถูกสร้างซ้ำหากมี Actual income ในเดือนนั้นอยู่แล้ว
- แสดงสรุปและขอการยืนยันก่อนสร้างรายการ โดยใช้วันที่เดียวกันสำหรับรายการในชุด
- คง Local Storage Key `stark_financial_os_v3_core` และ Schema 5

## STARK 4.1.1 — Monthly Plan Visual Refinement
- เปลี่ยนรายการย่อยจากแถวแบบข้อความแน่น ๆ เป็นการ์ดรายการแยกกัน อ่านชื่อและยอดเงินได้ชัดขึ้น
- แยกไอคอนตามความหมายของรายการ เช่น ประกันชีวิต, ประกันรถยนต์, มือถือ, อินเทอร์เน็ตบ้าน, Streaming, Fitness, ครอบครัว, น้ำมัน, ทองคำ และการลงทุน
- เปลี่ยนชื่อกลุ่มเป็นภาษาไทย และแสดงจำนวนรายการกับยอดรวมในหัวข้อที่ยุบ/ขยายได้
- ปรับปุ่มแก้ไข/ลบให้มีพื้นที่สัมผัสเหมาะกับ iPhone พร้อม accessible labels และ title
- คง flow เพิ่ม/แก้ไข/ลบรายการและการคำนวณยอดรวมเดิม ไม่สร้าง Actual จาก Plan
- คง Local Storage Key `stark_financial_os_v3_core` และ Schema 5

## การอัปเกรด
แตก ZIP แล้วอัปโหลดไฟล์ระดับ Root ทับ Repository เดิมได้ ไม่ต้องล้าง Local Storage และควร Export Backup JSON ก่อนทุกครั้ง

# STARK Personal Financial OS 4.1.0

STARK 4.1.0 ต่อยอดจาก STARK 4.0.2 โดยเพิ่มโมดูลการเงินจาก JARVIS_STARK_FINAL_AUDITED_2027 และคงประสบการณ์ใช้งานแบบ iPhone-first


## STARK 4.1.0 — Model Audit & Flexible Dashboard

- เพิ่ม Model Integrity Audit ครอบคลุม Transactions, Budget Templates, Monthly Budgets, Planned, Completed Schedules, Assets, Portfolio Holdings, Goals, Monthly Plans, Savings Ledger, Monthly Closings, Workbook Metadata และ Retirement Assumptions
- ตรวจ Portfolio link ซ้ำ/หลุดและมูลค่าที่ไม่ตรงกับ Asset ต้นทาง โดยไม่บวก Holdings ซ้ำใน Net Worth
- ตรวจ Monthly Plan line IDs และยอดรวมจากรายการย่อย; Normalize สร้าง ID ที่ไม่ชนกันและคำนวณยอดแผนใหม่จากรายการต้นทาง
- ปรับ Workbook Import ให้สร้าง Monthly Plan line IDs และคำนวณ Consumption / Investment / Total Outflow / Surplus ก่อนบันทึก
- Dashboard เพิ่ม preset กระชับ / ข้อมูลครบ / เน้นสินทรัพย์, ซ่อน/แสดงแต่ละ Section, ขยายทั้งหมด, ย่อทั้งหมด และคืนค่าเริ่มต้น
- การตั้งค่า Dashboard เก็บใน `uiPreferences` และไม่เปลี่ยนยอดการเงิน
- คง Local Storage Key `stark_financial_os_v3_core` และ Schema 5
- เพิ่มเอกสาร `MODEL_AUDIT_TH.md` อธิบาย Model, Single Source of Truth, ความสัมพันธ์ และกติกาคำนวณ

## โมดูลใหม่

- **Home / Financial Overview** — แสดง Net Worth เบื้องต้น, Liquidity, สินทรัพย์ลงทุน + ทองคำ และ Cashflow จริงประจำเดือน
- **Monthly Plan** — นำเข้าแผนรายเดือนจาก Workbook พร้อมแยกค่าใช้จ่ายบริโภคออกจากออม/ลงทุน และเทียบกับ Actual จาก STARK Transactions
- **Wealth & Portfolio** — สรุปสินทรัพย์ หนี้สิน มูลค่าในพอร์ต และแยก PVD ออกจากพอร์ตที่บริหารเอง
- **Goals & Funds** — จัดการยอดเป้าหมาย ยอดสะสม วันที่ต้องการใช้เงิน ยอดที่ควรสะสมต่อเดือน และแหล่งเงิน
- **Retirement Simulator** — ปรับอายุ เงินตั้งต้น เงินลงทุนต่อเดือน ผลตอบแทน และเงินเฟ้อ พร้อมดู Nominal / Real Value และ Scenario
- **Workbook Import Review** — ตรวจสอบข้อมูลก่อนนำเข้า ป้องกันการนำเข้าซ้ำและไม่เขียนทับมูลค่าสินทรัพย์ที่มีชื่อเดียวกัน

## ข้อมูลจาก JARVIS Workbook ที่เตรียมไว้

- สินทรัพย์ 8 รายการ รวม 2,849,900 บาท (รวม PVD 800,000 บาท)
- Portfolio holdings 7 รายการ ไม่รวม PVD
- Liquidity 1,061,000 บาท (EGAT Cooperative Savings + Cash waiting to invest)
- สินทรัพย์ลงทุน + ทองคำ 988,900 บาท
- เป้าหมาย 2 รายการ: Wedding 317,000 บาท และ Condo renovation 180,000 บาท
- Monthly Plan มีข้อมูล 2 เดือน: January 2027 และ February 2027 เท่านั้น
- Retirement assumptions: อายุ 34 → 55, เงินตั้งต้น 800,000 บาท, ลงทุน 17,000 บาท/เดือน, ผลตอบแทนสมมติ 5%, เงินเฟ้อ 2.5%

## ข้อควรทราบก่อน Import

1. Workbook ไม่มีรายการ Actual ที่กรอกไว้ จึงไม่มีการสร้างธุรกรรมจริงจาก Workbook
2. หนี้สิน 0 บาทและยอดเปิดบัญชี 0 เป็นค่า placeholder ที่ยังไม่ได้ Reconcile ไม่ใช่การยืนยันว่าไม่มีหนี้หรือยอดเงินสดเป็นศูนย์
3. ต้นทุนซื้อสินทรัพย์ไม่ได้ระบุ จึงไม่แสดงกำไร/ขาดทุนหรือผลตอบแทนย้อนหลัง
4. PVD รวมอยู่ในยอดสินทรัพย์รวม แต่ไม่รวมใน Portfolio Holdings ที่บริหารเอง
5. ถ้ามีสินทรัพย์ชื่อเดียวกันอยู่แล้ว ระบบจะเชื่อมรายการโดยไม่เขียนทับมูลค่าที่ผู้ใช้บันทึกไว้
6. เป้าหมายและยอดสะสมเป็นข้อมูลกำกับ ไม่ได้ย้ายหรือหักเงินสดจากสินทรัพย์อัตโนมัติ
7. แผนรายเดือนมีเพียง 2 จาก 12 เดือน ไม่ควรตีความยอดรวมที่เห็นเป็นแผนทั้งปี
8. Retirement Projection ใช้ 21 ช่วงปี 2027–2047 ให้สอดคล้องกับอายุปัจจุบัน 34 ปีและเป้าหมาย 55 ปี โดยสมมติเงินลงทุนเข้ากลางปีตามแนวทางคำนวณใน Workbook; เป็นการจำลอง ไม่ใช่การรับประกันผลตอบแทน

## การนำเข้าข้อมูล Workbook

1. แตกไฟล์ ZIP นี้
2. อัปโหลดไฟล์ทั้งหมดที่อยู่ระดับ Root ไปยัง GitHub Repository โดยแทนที่ไฟล์เวอร์ชันเดิม
3. เปิด STARK และไปที่ **ตั้งค่า → ตรวจสอบและนำเข้า Workbook**
4. ตรวจสอบตัวเลขและคำเตือน แล้วจึงกดยืนยันนำเข้า
5. ระบบจะบันทึก Import History และป้องกันการนำเข้าชุดเดียวกันซ้ำ

ไม่จำเป็นต้องอัปโหลดไฟล์ `.numbers` หรือ `.xlsx` เข้า GitHub Pages เพราะข้อมูลที่ตรวจสอบแล้วถูกฝังเป็นชุด Seed สำหรับ Import Wizard ในตัวแอป

## การรักษาข้อมูลเดิม

- Local Storage Key: `stark_financial_os_v3_core` (คงเดิม)
- Schema: `5` (คงเดิม)
- ฟิลด์ใหม่เป็น optional fields; ข้อมูลเดิมจะถูก normalize พร้อมค่าเริ่มต้นโดยไม่ต้องล้าง Storage
- รองรับ Backup Schema 3, 4 และ 5 ตามโครงสร้างเดิม
- ดาวน์โหลด Backup JSON ก่อนอัปเดตทุกครั้งเป็นแนวทางที่แนะนำ

## การทดสอบ

ดู `QA_REPORT_TH.md` และ `JARVIS_DATA_MAPPING_TH.md` สำหรับผลทดสอบ ข้อมูลที่นำเข้า และข้อจำกัดที่ยังต้องตรวจบน iPhone Safari จริง

## STARK 4.0.2 — แก้ไขตามการใช้งานจริง

- เพิ่มตัวแก้ไขรายการ Monthly Plan: ชื่อ จำนวนเงิน และประเภท Fixed / Variable / Savings-Investment
- แก้ไขรายรับตามแผนได้ และคำนวณ Consumption, Investment, Total Outflow และ Surplus ใหม่อัตโนมัติ
- เพิ่มการนำเข้า Monthly Plan จาก CSV UTF-8 ที่ Export จาก Excel ได้; ไฟล์ .xlsx โดยตรงยังไม่รองรับในรุ่นนี้
- เพิ่มการยุบ/ขยายส่วน Actual comparison และรายละเอียดรายการตามกลุ่มบนมือถือ
- ปรับหน้า Home ให้ยุบ/ขยายรายละเอียดรายจ่ายจริง Forecast และ Budget Categories ได้
- คง Local Storage Key และ Schema เดิมเพื่ออัปเกรดทับรุ่น 4.0.0 / 3.3.x โดยไม่ล้างข้อมูล

ไฟล์ตัวอย่าง CSV สำหรับแผนรายเดือนอยู่ที่ `monthly_plan_template.csv` (ตัวอย่างเป็นข้อมูลรูปแบบเท่านั้น ให้แก้ไขก่อนนำเข้า)

## STARK 4.0.2 — ความยืดหยุ่นในการจัดการข้อมูล

- Monthly Plan: สร้างเดือนใหม่ได้เอง และคัดลอกโครงสร้าง Plan จากเดือนเดิม โดยไม่คัดลอก Actual หรือธุรกรรมจริง
- Wealth Register: เพิ่ม/แก้ไขประเภทสินทรัพย์ รายละเอียดกองทุน/สถาบัน จำนวนหน่วย หน่วยนับ วันที่ประเมิน และหมายเหตุ
- Workbook Import: เปลี่ยนจากการบล็อกเมื่อเคยนำเข้า เป็นการตรวจสอบ/เติมข้อมูลที่ยังขาดแบบ idempotent; ไม่เขียนทับมูลค่าสินทรัพย์เดิม และไม่เพิ่มรายการซ้ำ
- ยังคง Local Storage Key และ Schema เดิม
