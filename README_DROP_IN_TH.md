# STARK 3.0 — Drop-in Replacement Pack

## วางไฟล์
แตก ZIP แล้วอัปโหลดไฟล์ทั้งหมดในแพ็กนี้ไปที่ Root ของ `stark-financial-os-v3` โดยเลือก Replace files:
- `index.html`
- `app.js`
- `stark.css`
- `manifest.webmanifest`
- `icon.svg`

## สำคัญก่อนใช้งาน
- แพ็กนี้เป็น V3 standalone build ใช้ Storage Key `stark_financial_os_v3_core`
- ไม่เขียนทับหรืออ่าน Local Storage ของ V2 อัตโนมัติ
- Export Backup จาก V2 เก็บไว้อีกชุดก่อนเริ่มใช้งาน
- โครงสร้างข้อมูลของแพ็กนี้เป็น Schema 3 แบบใหม่ ไม่รับประกันว่า Restore ไฟล์ Backup V2 ได้โดยตรง
- ยังไม่ได้ทดสอบ parity migration กับข้อมูลจริงของผู้ใช้
- GitHub Pages ต้อง rebuild/deploy หลัง upload; เปิด URL ใหม่แล้ว hard refresh หรือเปิด Private Tab เพื่อตรวจเวอร์ชัน

## Accounting behavior
- ACTUAL only contributes to actual totals
- PENDING / TEST / VOID excluded from actual totals
- Cash and bank expenses go to Cash/Bank budget
- Credit card expenses go to Credit Card budget
- Card payments reduce cash flow but are not counted as another expense
- Savings/investments are shown separately from consumption expenses

## Files
All files are intended for repository root; no folder restructuring is required.
