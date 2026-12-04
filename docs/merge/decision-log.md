# Decision log — รวมงานโปรเจกต์เพื่อนเข้า P-COR (27 พ.ย. 2569)

หลัก: โปรเจกต์หลักเป็น source of truth · นำเฉพาะแนวคิด/UI ที่ระบบหลักยังไม่มี แล้วเขียนใหม่บน data model ของระบบหลัก · ไม่คัดลอกไฟล์ ไม่ merge ไม่นำ store ชุดที่สองเข้ามา

## สิ่งที่ตัดสินใจระหว่างรวมงาน

| # | เรื่อง | ตัดสินใจ | เหตุผล |
|---|---|---|---|
| 1 | ที่เก็บไฟล์แนบ | `AttachmentStorage` interface + `IndexedDbAttachmentStorage` (DB `pcor_attachments_v1`) · ใบสมัครเก็บ `FileValue.ref` (optional) | localStorage เก็บ binary ไม่ได้/เต็มเร็ว · interface เดียวเปลี่ยนเป็น cloud ได้ · `ref` optional ทำให้ใบสมัครเดิมเปิดได้เหมือนเดิม |
| 2 | ไม่ใช้ fallback data URL ใน localStorage ของเพื่อน | ตัดทิ้ง — ถ้าไม่มี IndexedDB ให้ error | กัน binary เข้า localStorage และ `loadAttachment` ของเพื่อนยอมรับ data URL จากข้อมูล ซึ่งเป็นช่องโหว่โดยไม่จำเป็น |
| 3 | การลบไฟล์ | ลบจริงเฉพาะเมื่อผู้สมัครนำไฟล์ออกจาก**ฉบับร่าง**และบันทึกสำเร็จ · บันทึก `attachment.delete` ใน Audit Log ทุกไฟล์ · ใบที่ส่งแล้ว (รวม needs_revision) ไม่ลบไฟล์เดิม | ไฟล์ที่เจ้าหน้าที่เคยเห็นเป็นหลักฐาน ห้ามหาย |
| 4 | สิทธิ์เปิดไฟล์ | `canViewApplicationFiles`: ผู้สมัครเฉพาะของตน · เจ้าหน้าที่ใช้ `inStaffScope` (ย้ายจาก `ApplicationReviewPage` มาไว้ domain ใช้ร่วมกัน ไม่เปลี่ยนพฤติกรรม) | ขอบเขตเดียวกับคิวตรวจใบสมัคร — `college_staff` เห็นเฉพาะวิทยาลัยตน |
| 5 | ขนาดไฟล์ | ฟอร์มยังจำกัด 5 MB ตามเดิม (`FileUploadField`) · adapter มีเพดาน 10 MB เป็นด่านสุดท้าย | ไม่เปลี่ยนกติกาฟอร์มที่ใช้อยู่ |
| 6 | อนุมัติขึ้นทะเบียนสมาชิก | แยกโค้ดเดิมจาก `ApplicationReviewPage` เป็น hook `useMembershipRegistration` ใช้ทั้งหน้าผลสอบและ `/staff/members` | มีเส้นทางอนุมัติเดียว (domain + Audit Log เดิม) ไม่ซ้ำโค้ด |
| 7 | รายการชำระเงิน | อ่านจาก `application.payments` + `amountDue` เท่านั้น (`paymentLedger`) | ห้ามสร้าง payment store ใหม่ |
| 8 | คิวงาน | `workTaskOf` จัดกลุ่มจากสถานะใบสมัครจริง · สถาบัน/วิทยาลัยเห็นเฉพาะงาน ตรวจ/เอกสารค้าง/รอชำระ | ไม่มี store ใหม่ · สถาบันไม่บันทึกผลสอบหรือมติสภาฯ (สิทธิ์ยังตัดสินที่ `canActOn`) |
| 9 | คำขอเปิดหลักสูตรจากสถาบัน | ไม่เขียนใหม่ — ระบบหลักมีครบแล้ว (`/institution/short-course-proposals` → `/staff/short-course-proposals`) | ราชวิทยาลัยอนุมัติ/ไม่อนุมัติ/ส่งกลับแก้ไข และเปิดรอบเท่านั้น ตรงข้อกำหนด |
| 10 | ชื่อเมนูผู้สมัคร (แทนด้วยข้อ 16) | แยก "สมัครเรียน / สมัครสอบ" เป็น สมัครเรียน · สมัครสอบคัดเลือกเข้าฝึกอบรม · สมัครสอบหนังสืออนุมัติ + เพิ่ม ทะเบียนสมาชิก | ตาม requirement ล่าสุด · หน้า `/member/apply` ยังอยู่ (ไม่ลบ) |
| 11 | `npm test` บน Node 22+ | `vitest.config.mts` ส่ง `--no-experimental-webstorage` ให้ worker เมื่อ Node รู้จัก flag | Web Storage ของ Node (เปิดเป็นค่าเริ่มต้นใน Node 25+) ทับ `localStorage` ของ jsdom ทำให้เทสต์ที่ใช้ localStorage ล้ม · ตรวจ flag ก่อนเพื่อไม่ให้ Node รุ่นเก่าล้ม |
| 12 | `npm run lint` / `npm test` | ข้าม `.role-demo/**` และ `.worktrees/**` | เป็นสำเนา build ไม่ใช่ source — ยังตรวจ `src` ครบ |

## เรื่องที่ยังไม่มีมติ — ใช้พฤติกรรมเดิมของระบบหลัก

| เรื่อง | ฝั่งเพื่อน | ระบบหลัก (คงไว้) | TODO อยู่ที่ |
|---|---|---|---|
| ผู้ผ่านหนังสืออนุมัติที่ไม่เคยเป็นวิสามัญ ขึ้นสามัญได้เลยหรือไม่ | — | เลื่อนสามัญได้เฉพาะวิสามัญที่ยังมีผล | `docs/round-system.md` หัวข้อทะเบียนสมาชิก (TODO เดิม) |
| เกณฑ์ผ่าน 80/80/70/70 และการสอบแก้ตัว | `operations-model.ts` | ไม่มี — ไม่นำเข้า | ไม่พบแหล่งอ้างอิงในไฟล์หลักสูตร |
| ต่ออายุสมาชิกโดยผู้สมัครเองหรือผ่านเจ้าหน้าที่ | ผู้สมัครกดต่ออายุเอง | ผ่านคิวเจ้าหน้าที่ (ต่ออายุผู้ขาดสมาชิกภาพเมื่ออนุมัติ) | `MemberMembershipPage.tsx` — ไม่มีปุ่มต่ออายุ |
| หลักสูตรแม่ของรายวิชาต่อยอด วภท. | — | ยุติแล้ว (1 ธ.ค. 2569): ตามสไลด์ขั้นตอนการฝึกอบรม ระยะสั้นของ วภท. เป็น CPE — migration rev 5 | `docs/round-system.md` |
| วิทยาลัยกลั่นกรองคำขอเปิดหลักสูตร | มีขั้น screening | ไม่มีขั้นบังคับ | `short-course-proposals/model.ts` (TODO เดิม) |

## แก้ P1 หลังรวมงาน (27 พ.ย. 2569)

| # | เรื่อง | ตัดสินใจ | เหตุผล |
|---|---|---|---|
| 13 | สิทธิ์รอบสอบแบบเดิม (`/institution/admission-exams`, `/institution/admission-results`) | `assertExamRoundManager`: สร้าง/เปิด/ปิด/ยกเลิก/ลบรอบสอบ และบันทึก/ประกาศ/แก้ผล — เฉพาะ `royal_college_staff` ที่สังกัดราชวิทยาลัย + scope `staff:central` · หน้าของสถาบันเหลือดูอย่างเดียว (รอบของสถาบันตน และผลที่ประกาศแล้วเท่านั้น) · เมนูเปลี่ยนเป็น "รอบสอบของสถาบัน" / "ผลสอบของสถาบัน" | requirement ล่าสุด: เจ้าหน้าที่ราชวิทยาลัยเท่านั้นที่เปิด/ปิดรอบรับสมัครและรอบสอบ · Institution Admin และ college_staff ห้ามสร้าง เปิด ปิด หรือแก้ไข · ยังไม่มีหน้าให้เจ้าหน้าที่จัดการรอบสอบแบบเดิม — รอบใหม่จัดใน Master Data |
| 14 | ไฟล์ orphan ใน IndexedDB | ระเบียนเก็บ `{blob, storedAt}` (ระเบียนรุ่นแรกที่เป็น Blob ยังอ่านได้) · orphan = ไม่มี ref ปรากฏใน **ค่าดิบทุก key ของ localStorage** และเก็บไว้นานกว่า 24 ชม. · ล้างครั้งเดียวต่อการโหลดหน้า + Audit Log `attachment.orphan_cleanup` | ใช้ค่าดิบแทนการ parse ใบสมัคร: ถ้าข้อมูลใบสมัครเสียบางส่วน ไฟล์ที่ยังถูกอ้างถึงจะไม่ถูกลบผิด · เกณฑ์ 24 ชม. กันลบไฟล์ที่เพิ่งแนบในฟอร์มที่ยังไม่บันทึก · อ่าน localStorage ไม่ได้ = ไม่ลบอะไร |
| 15 | ยกเลิกฉบับร่าง | `cancelApplication`: ฉบับร่างที่ยกเลิกถูกลบ metadata ไฟล์ออกจากคำตอบและเอกสาร แล้ว `releaseRemovedFiles` ลบไฟล์จริง + Audit Log `attachment.delete` · ยกเลิกใบที่ส่งแล้ว (รอชำระ) คงไฟล์ไว้ | ห้ามลบไฟล์ของใบสมัครที่ส่งแล้ว |

## ปรับตามสไลด์ขั้นตอนการฝึกอบรม (1 ธ.ค. 2569)

| # | เรื่อง | ตัดสินใจ | เหตุผล |
|---|---|---|---|
| 16 | เมนู/หน้าสมัคร | แยกตาม 3 ระดับหลักสูตร (ระยะสั้น 4 เดือน · ชั้นสูง 1 ปี · วุฒิบัตรฯ 4 ปี) + สอบหนังสืออนุมัติ แทน สมัครเรียน / สมัครสอบคัดเลือก | ผู้ใช้สั่งให้ใช้ชื่อหลักสูตรและคำใน flow ตามสไลด์ · ลิงก์ `/member/apply/entrance` เดิมยังใช้ได้ |
| 17 | เนื้อหาหลักสูตร | ใช้ชุดไฟล์ Website (ประกาศรับรอง, ไฟล์หลักสูตรระยะสั้น) | ผู้ใช้สั่งให้อิงเนื้อหาจากไฟล์ชุดนี้ |
| 18 | เจ้าหน้าที่วิทยาลัย + เจ้าหน้าที่สถาบัน | รวมเป็น Role เดียว `institution_admin` ("เจ้าหน้าที่สถาบัน / วิทยาลัย") ใน Institution Portal · ลบ `college_staff` · ขอบเขตองค์กรเป็นวิทยาลัย = เห็น/ทำงานใบสมัครทั้งวิทยาลัย (เมนู: งานวิทยาลัย, คิวงาน, ตรวจเอกสาร) · เป็นสถาบัน = เมนูสถาบันครบ · Resource Scope เป็น `institution:<id>` ทั้งสองระดับ · session เดิมของ `college_staff` ย้ายให้อัตโนมัติ · `/staff/college` redirect ไป `/institution/dashboard` | ผู้ใช้สั่งให้รวม Role · หน้าผู้เรียน/อาจารย์/รายวิชาผูกกับสถาบันรายสถาบัน จึงไม่เปิดให้ระดับวิทยาลัย (ยังไม่มีมุมมองรวมทุกสถาบันใต้วิทยาลัย) |

## ข้อสังเกตจาก browser test (ไม่ได้แก้)

- หน้า "สมัครเรียน" แสดง Credit Bank ของ CPHCP, CHPT, CCPT, CPAT — ไม่มี CIPT ทั้งที่ requirement ระบุ CIPT เป็น Credit Bank · ไม่แก้เพราะเกี่ยวกับรหัสรายวิชา CIPT 401/402 ที่ห้ามแก้เอง ให้เจ้าของงานตรวจ Master Data
- ใบสมัครสอบหนังสืออนุมัติที่สภาฯ อนุมัติแล้ว ขึ้นคิว "สมาชิกสามัญ" แต่ผู้ที่ยังไม่เคยเป็นวิสามัญจะเลื่อนไม่ได้ (TODO เดิม — รอมติ)
- รอบ Credit Bank ตัวอย่างยังไม่มีอัตราค่าสมัคร เจ้าหน้าที่ต้องกำหนดในใบสมัครก่อนเปิดชำระ (พฤติกรรมเดิม)

## สิ่งที่ไม่นำเข้า

`StudentApplicationPage`, `StudentDemoProvider`, `StudentApplicantForm`, `CentralCatalogChoices`, `PortalWorkflowProvider`, `portal-workflow/model`, `admissions-model`, `operations-model`, routes `apply/learn·exam·board`, หน้า colleges/admission-rounds/council-results ของเพื่อน, staff layout รุ่นเก่า, และไฟล์ชนกันทั้ง 77 ไฟล์ในเวอร์ชันของเพื่อน (รวม `package.json`, `README.md`, `layout.tsx`, `mock-db-provider.tsx`)

## ไฟล์ของเพื่อนที่ใช้เป็น reference (อ่านอย่างเดียว)

- `src/roles/shared/features/portal-workflow/attachment-store.ts`, `AttachmentLink.tsx`, `attachment-store.test.tsx` — แนวคิด IndexedDB + ref
- `src/roles/member/features/student-portal/StudentMembershipPage.tsx` — โครงหน้าสถานะสมาชิก
- `src/app/staff/members/page.tsx` — โครงหน้าทะเบียนสมาชิก
- `src/roles/shared/features/portal-workflow/PaymentLedgerPage.tsx` — โครงสมุดรายการชำระเงิน
- `src/roles/institution/features/workspace/InstitutionWorkflowQueue.tsx`, `InstitutionWorkflowSummary.tsx`, `OfficerMonitorPage.tsx` — แนวคิดคิว/สรุปงาน
- `src/roles/shared/features/admissions/admission-exam-access.ts` — อ้างอิงเรื่องสิทธิ์จัดรอบสอบ (ไม่นำมาใช้ รอมติ)

## ปรับตาม Flowchart วิทยาลัย (3 ธ.ค. 2569)

| # | เรื่อง | ตัดสินใจ | เหตุผล |
|---|---|---|---|
| 19 | สิทธิ์เปิดรอบและบันทึกผลสอบ (แทนข้อกำหนดเดิมที่ให้ราชวิทยาลัยเท่านั้น สำหรับ Master Data และใบสมัครระบบใหม่) | เพิ่มวิทยาลัย และสถาบันเฉพาะรอบหลักสูตรระยะสั้น | ผู้ใช้สั่งให้ระบบวิ่งตาม Flowchart ทั้งหมด |
| 20 | เกณฑ์ 80/70/70 | บังคับตอนสถาบันส่งรายงานผลหลักสูตรระยะสั้น | Flowchart ข้อ 1.6 เป็นแหล่งอ้างอิง |
