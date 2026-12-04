# Royal Pharmacy College Portal

Member and administrator portal for Royal Pharmacy College of Thailand.

## วิธีรัน (Development)

ระบบนี้เป็น frontend อย่างเดียว ข้อมูลทั้งหมดเป็น mock เก็บใน localStorage ของเบราว์เซอร์ ไม่ต้องมีฐานข้อมูลหรือ backend

**ต้องมี:** Node.js 22.x และ npm

```bash
npm ci          # ติดตั้ง dependency (ครั้งแรก)
npm run dev     # เปิด dev server
```

ถ้าต้องติดตั้ง dependency ใหม่ขณะ dev server ทำงาน ให้หยุด server ด้วย `Ctrl+C` ก่อนรัน `npm ci` เพราะ `npm ci` จะลบและสร้าง `node_modules` ใหม่

เปิด `http://localhost:3000` แล้วเข้าสู่ระบบด้วยบัญชีเดโม่ (รหัสผ่าน `2323` ทุกบัญชี)

| บัญชี | Role | เมนูที่ควรลอง |
|---|---|---|
| `student` หรือ `ภ.12345` | สมาชิก / ผู้สมัคร | `/member/apply` สมัครเรียน · สอบคัดเลือก · สอบหนังสืออนุมัติ (เลขใบอนุญาตเดโม่ ภ.12345) |
| `officer` (หรือ `finance`) | เจ้าหน้าที่ราชวิทยาลัย | `/staff/master-data` ข้อมูลหลักและรอบ · `/staff/applications` ตรวจใบสมัคร · `/staff/exam-results` ผลสอบและมติสภาฯ |
| `college` | เจ้าหน้าที่สถาบัน / วิทยาลัย — ระดับวิทยาลัย (เภสัชบำบัด) | `/institution/rounds` ประกาศรับสมัคร · `/institution/applications` ตรวจใบสมัคร เสนอประธาน ส่งต่อรายงานผล · `/institution/exam-results` ประกาศผลสอบ |
| `institution` | เจ้าหน้าที่สถาบัน / วิทยาลัย — ระดับสถาบันฝึกอบรม (Role เดียวกับ `college`) | `/institution/applications` · เมนูสถาบันครบ |
| `teacher`, `teacher2`, `teacher3` | อาจารย์ | `/teacher` |
| `president`, `royalpresident` | ประธานวิทยาลัย / ประธานราชวิทยาลัย | `/president/applications` อนุมัติผู้สมัครและรับรองรายงานผล |
| `admin` | Super Admin | `/admin/master-data` |

ล้างข้อมูลเดโม่ทั้งหมด: เปิด DevTools → Application → Local Storage → ลบคีย์ของ `localhost:3000` (เช่น `pcor_*`, `mock_*`) แล้วรีเฟรชหน้า

## ตรวจคุณภาพโค้ด

```bash
npm run typecheck
npm run lint
npm run lint:design
npm test
npm run check   # รันทั้งหมดข้างบนในคำสั่งเดียว
```

`npm test` รันได้ตรง ๆ บน Node 22 ขึ้นไป ไม่ต้องตั้ง `NODE_OPTIONS` แล้ว:

- `vitest.config.mts` ส่ง `--no-experimental-webstorage` ให้ worker ของเทสต์ (เฉพาะ Node ที่รู้จัก flag นี้) เพราะ Web Storage ของ Node ทับ `localStorage` ของ jsdom
- เทสต์และ `npm run lint` ข้ามโฟลเดอร์ `.role-demo/` และ `.worktrees/` (สำเนา build ไม่ใช่ source) — ยังตรวจ `src` ครบทุกไฟล์
- เหตุผลบันทึกไว้ที่ `docs/merge/decision-log.md`

## Production build

```bash
npm run build
npm start       # http://localhost:3000
```

ฟอนต์ (Geist, Kanit) ฝังอยู่ใน `src/app/fonts` แล้ว build จึงไม่ต้องต่อเน็ตไป Google Fonts และไม่ขึ้นกับ `.next/cache` ของเครื่อง (ไอคอน Material Symbols ยังโหลดจาก Google ตอนเปิดหน้าเว็บ)

เอกสารระบบเปิดหลักสูตรและรอบรับสมัคร: [docs/round-system.md](docs/round-system.md)

## Structure

- `src/app` - Next.js routes and layouts
- `src/components` - shared UI primitives (`components/ui/*`)
- `src/roles/admin` - ส่วนของผู้ดูแลระบบ
- `src/roles/member` - ส่วนของสมาชิก
- `src/roles/shared` - โค้ดที่ใช้ร่วมกัน เช่น mock data, domain
- `src/providers` - application-wide React providers
- `src/lib` - shared utilities
- สมาชิกปัจจุบันอยู่ที่ `src/app/member/...` และ business logic เชื่อมผ่าน `src/roles/*`

ดูรายละเอียดและข้อตกลงของ source ได้ที่ [src/README.md](src/README.md)
