# STARK 4.1.1 — QA Report

## Release delta
- ปรับ Monthly Plan item UI เป็นการ์ดแยกรายการ อ่านง่ายบน iPhone
- เพิ่มไอคอนและคำอธิบายตามชื่อรายการ เช่น ประกันชีวิต, ประกันรถยนต์, มือถือ, อินเทอร์เน็ตบ้าน, Streaming, Fitness, ครอบครัว, น้ำมัน, ทองคำ และการลงทุน
- เปลี่ยนหัวข้อกลุ่มเป็นภาษาไทย และแสดงจำนวนรายการ/ยอดรวมในแต่ละกลุ่ม
- ปรับปุ่มแก้ไข/ลบเป็นปุ่มขนาดเหมาะกับการสัมผัส พร้อม accessible labels
- คง Logic เพิ่ม/แก้ไข/ลบและการคำนวณ Plan เดิม ไม่สร้าง Actual จาก Plan
- เพิ่มสี `--accent` ที่ชัดเจนทั้ง Light และ Dark Theme สำหรับ action / disclosure control

## Automated tests executed
- `node --check app.js` — PASS
- `node tests/logic.test.js` — PASS
- `node tests/smoke.test.js` — PASS
- Monthly Plan presentation mapping — 9 representative examples PASS
- Rendered Monthly Plan DOM assertions — PASS
- ZIP integrity (`unzip -t`) — PASS

## Compatibility
- Local Storage Key: `stark_financial_os_v3_core` (unchanged)
- Schema: `5` (unchanged)
- Existing `monthlyPlans` line IDs and amounts are not migrated or overwritten by this visual update.
- Existing add/edit/delete event delegation remains active via the same data attributes.

## Limitations
- Headless Chromium screenshot attempt timed out in this environment; no visual screenshot validation is claimed.
- ยังไม่ได้ทดสอบบน iPhone Safari จริง, safe area, keyboard หรือ VoiceOver
- ยังไม่ได้ Deploy หรือยืนยัน GitHub Pages


## 4.1.2 Test coverage
- Regression suites: `node tests/logic.test.js` and `node tests/smoke.test.js`.
- Added smoke assertions for Actual conversion controls, monthly-plan reference metadata, expense/saving transaction mapping and responsive action styles.
- Browser/iPhone Safari end-to-end interaction remains unverified in this execution environment.
