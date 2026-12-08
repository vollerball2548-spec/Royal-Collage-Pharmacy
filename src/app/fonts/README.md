# ฟอนต์ที่ฝังใน repo

ไฟล์ woff2 ชุดเดียวกับที่ `next/font/google` เคยดาวน์โหลดตอน build (Google Fonts, ชุดย่อยตามที่ตั้งไว้เดิม) ย้ายมาไว้ใน repo เพื่อให้ `npm run build` ไม่ต้องต่อเน็ตและไม่ขึ้นกับ `.next/cache` ของเครื่อง

| ไฟล์ | ฟอนต์ | ชุดย่อย |
|---|---|---|
| `geist-latin-variable.woff2` | Geist (variable 400–700) | latin |
| `kanit-latin-{300,400,500,600}.woff2` | Kanit | latin |
| `kanit-thai-{300,400,500,600}.woff2` | Kanit | thai |

สัญญาอนุญาต: ทั้งสองฟอนต์ใช้ SIL Open Font License 1.1 (https://openfontlicense.org)
- Geist — Copyright The Geist Project Authors (https://github.com/vercel/geist-font)
- Kanit — Copyright The Kanit Project Authors (https://github.com/cadsondemak/kanit)

TODO: แนบข้อความ OFL ฉบับเต็ม (OFL.txt) จาก repo ต้นทางของฟอนต์ก่อนเผยแพร่ระบบจริง

เพิ่มน้ำหนักหรือชุดย่อยใหม่: วางไฟล์ woff2 ที่นี่ แล้วเพิ่มใน `src/app/layout.tsx` (ค่าใน `localFont` ต้องเขียนเป็น literal)
