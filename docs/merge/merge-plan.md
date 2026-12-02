# แผนรวมงานโปรเจกต์เพื่อน → P-COR (27 พ.ย. 2569 · read-only)

- โปรเจกต์หลัก (source of truth): `C:\Users\admin\Downloads\1122\src_extract\royal_collagepharmacy01-main` (HEAD `4eec6a5` + งานที่ยังไม่ commit)
- โปรเจกต์เพื่อน: `C:\Users\admin\Downloads\1122\ระบบราชวิทยาลัย_Aof\pharmacy-main (1)\pharmacy-main` (ไม่ใช่ git repo)
- ตารางรายไฟล์ครบทุกไฟล์: `file-comparison.md` (โฟลเดอร์เดียวกัน)

## 1. ภาพรวมตัวเลข

| กลุ่ม | จำนวน |
|---|---|
| เหมือนกันทุกตัวอักษร | 354 |
| ใช้เฉพาะโปรเจกต์หลัก | 114 (Master Data, Form Engine, Council Adapter, credit record, membership, migration ฯลฯ — คงไว้ทั้งหมด) |
| ใช้เฉพาะโปรเจกต์เพื่อน | 71 |
| ไฟล์ชนกัน | 77 (เพื่อนแก้ 66 · ระบบหลักแก้ 4 · แก้ทั้งคู่ 6 · สร้างใหม่ทั้งคู่ 1) |

**ข้อเท็จจริงสำคัญจากการตรวจย้อน commit:** ไฟล์ชนกัน 12 ไฟล์ของเพื่อน **ตรงกับ commit เก่าของระบบหลักทุกตัวอักษร** — 7 ไฟล์ = `ca99f7b` (commit แรก ก่อนมี `college_staff`), 1 ไฟล์ = `49a463b`, 4 ไฟล์ = `4eec6a5` · ถ้ารับเวอร์ชันเพื่อนจะ**ถอยงาน** ไม่ใช่เพิ่มงาน

## 2. จัดกลุ่มไฟล์

| กลุ่ม | จำนวน | ตัวอย่าง |
|---|---|---|
| ใช้เฉพาะระบบหลัก | 114 | `domain/master-data/*`, `domain/forms/*`, `data/council/*`, `domain/applications/credit-records.ts`, `ApplyWizard.tsx`, `ApplicationWorkspace.tsx`, `ApplicationPrintPage.tsx`, `MasterDataPage.tsx` |
| ใช้เฉพาะเพื่อน | 71 | `portal-workflow/*`, `StudentApplicationPage.tsx`, `StudentDemoProvider.tsx`, หน้า staff/member ใหม่ |
| ไฟล์ชนกัน | 77 | ใช้ของระบบหลักเป็นค่าเริ่มต้นทุกไฟล์ |
| ควรนำมาเฉพาะ UI | 14 | `StudentMembershipPage`, `PaymentLedgerPage`, `staff/members`, `InstitutionWorkflowQueue/Summary`, `OfficerMonitorPage`, `InstitutionCourseProposalsPage`, `OperationsUI`, `WorkflowUI`, `AttachmentLink`, `LocalAttachmentField` |
| ควรนำมาเฉพาะ business logic | 5 | `attachment-store.ts` (+test), `admission-exam-access.ts`, แนวคิดใน `operations-model.ts` (+test เป็น spec) |
| ห้ามนำมาใช้ | 32 + ไฟล์ชนกันทั้งหมดในฝั่งเพื่อน | ระบบสมัครรุ่นเก่า, store คู่ขนาน, หน้าซ้ำ Master Data/ผลสอบ, `docs/SRS_PCOR.md` (ไฟล์ว่าง) |
| ต้องตัดสินใจก่อน | 16 | ประเมินผลรายวิชา/สอบแก้ตัว, e-request, ลงทะเบียนรายเทอม/ตารางเรียน, กล่องลงนามประธาน, ย้ายการจัดรอบสอบไปราชฯ |
| อ้างอิงเท่านั้น | 3 | `docs/curriculum-source-data.*`, `scripts/stage-curriculum-sources.py` |
| ทดสอบ | 1 | `scripts/student-ui-smoke.mjs` |

## 3. ฟีเจอร์ unique ของเพื่อน — ประโยชน์ต่อระบบหลัก

| ฟีเจอร์ | ไฟล์เพื่อน | ระบบหลักมีแล้ว? | ประโยชน์ | ข้อสรุป |
|---|---|---|---|---|
| เก็บไฟล์แนบจริง (IndexedDB) | `portal-workflow/attachment-store.ts`, `AttachmentLink.tsx`, `LocalAttachmentField.tsx` | ไม่มี — เก็บแค่ชื่อไฟล์/ภาพย่อ | เจ้าหน้าที่เปิดดู PDF หลักฐานได้จริง | **นำเข้า (Phase 1)** |
| หน้าสถานะสมาชิกของผู้สมัคร | `StudentMembershipPage.tsx`, `app/member/membership` | มีแค่บรรทัดสถานะในหน้าใบสมัคร | หน้าเดียวเห็นสถานะ/วันหมดอายุ/ประวัติ | **นำเฉพาะ UI (Phase 2)** ต่อ `useMembership` |
| ทะเบียนสมาชิก (เจ้าหน้าที่) | `app/staff/members` | มีแค่คิวส่งต่อทะเบียนในหน้าผลสอบ | ดูทะเบียนทั้งหมด สามัญ/วิสามัญ/ขาดสมาชิกภาพ | **นำเฉพาะ UI (Phase 2)** |
| สมุดรายการชำระเงิน | `PaymentLedgerPage.tsx`, `app/member/payments` | `/staff/finance` เดิมไม่เห็นการชำระของใบสมัครใหม่ | รวมการชำระจาก `application.payments` | **นำเฉพาะ UI (Phase 2)** |
| คิวงาน/สรุปงานสถาบัน | `InstitutionWorkflowQueue.tsx`, `InstitutionWorkflowSummary.tsx` | ไม่มีมุมมองใบสมัครใหม่ฝั่งสถาบัน | สถาบันเห็นใบสมัครที่เลือกสถาบันตน | **นำเฉพาะ UI (Phase 2)** |
| ภาพรวมงานเจ้าหน้าที่ | `OfficerMonitorPage.tsx` | dashboard เดิมไม่นับใบสมัครใหม่ | เห็นงานค้างตามสถานะ | **นำเฉพาะ UI (Phase 2)** |
| คำขอเปิดหลักสูตรฝั่งสถาบัน + กลั่นกรองระดับวิทยาลัย | `InstitutionCourseProposalsPage.tsx`, `CourseProposalQueue.tsx` | มี `short-course-proposals` (ราชฯ พิจารณาอย่างเดียว · มี TODO เรื่องวิทยาลัยกลั่นกรอง) | ปิด TODO "วิทยาลัย (หรือส่งตรง) → ราชวิทยาลัย" | **นำ UI + แนวคิด (Phase 2–3)** ใช้ store proposals ของระบบหลัก |
| สิทธิ์จัดรอบสอบ = เจ้าหน้าที่ราชฯ | `admission-exam-access.ts`, การแก้ `admission-exam-workflow.ts` | หน้า `AdmissionExamRoundsPage` เดิมให้ institution_admin จัดรอบ | ตรงมติ "เปิด/ปิดรอบได้เฉพาะเจ้าหน้าที่ราชฯ" | **ตัดสินใจ แล้วนำ logic (Phase 3)** |
| ประเมินผลรายวิชา/ชั้นปี + สอบแก้ตัว | `TeacherAssessmentPage.tsx`, `OfficerResultReviewPage.tsx`, `StudentAssessmentResults.tsx`, `operations-model.ts` | หน้าผลการเรียนเดิม (mock-db) | อาจารย์ลงคะแนน → เจ้าหน้าที่ประกาศ | **ตัดสินใจ** — เกณฑ์ 80/80/70/70 ต้องยืนยันแหล่ง ห้ามใช้เกณฑ์ที่ไม่มีที่มา |
| e-request (สอบแก้ตัว/ค่าธรรมเนียม) | `StudentRequestsPage.tsx`, `StudentRequestHistory.tsx`, `OfficerRequestQueuePage.tsx` | `/member/requests` เดิม | — | **ตัดสินใจ** ซ้อนระบบคำร้องเดิม |
| ลงทะเบียนรายเทอม/ใบลงทะเบียน/ตารางเรียน | `StudentRegistrationPage.tsx`, `StudentRegistrationSlipPage.tsx`, `StudentTimetablePage.tsx` | `/member/registration`, `/member/schedule` เดิม | ใบลงทะเบียนพิมพ์ได้ | **ตัดสินใจ** ซ้อนของเดิม |
| กล่องลงนามประธาน | `PortalSignatureInbox.tsx` | `PresidentSignaturesPage` เดิม | — | **ตัดสินใจ** |
| วิทยาลัย/รอบรับสมัคร/ผลสอบ+มติสภาฯ | `admin/colleges`, `staff/colleges`, `staff/admission-rounds`, `staff/council-results` | มีแล้วใน Master Data และ `/staff/exam-results` | — | **ห้ามนำมา** (ซ้ำ) |
| ระบบสมัครทั้งชุด | `StudentApplicationPage`, `StudentDemoProvider`, `portal-workflow/model.ts`, `admissions-model.ts`, routes `apply/learn·exam·board` | ApplyWizard + domain/applications | — | **ห้ามนำมา** (workflow รุ่นเก่า + store คู่ขนาน `pcor.portal-workflow.v1`) |

## 4. ไฟล์ชนกันที่เสี่ยงสูง

| ไฟล์ | สิ่งที่เวอร์ชันเพื่อนทำ | ผลถ้ารับเวอร์ชันเพื่อน | ข้อสรุป |
|---|---|---|---|
| `src/providers/mock-db-provider.tsx` | ลบ 321 บรรทัด เพิ่ม 16 (ตัด approval/study application, short course enrollment, invoice เดิม) | หน้า `/member/admission`, short course, การเงินเดิมพัง | **ใช้ของหลัก** |
| `src/app/layout.tsx` | กลับไป `next/font/google` + ครอบทั้งแอปด้วย `PortalWorkflowProvider` | build ล้มเมื่อไม่มีเน็ต (bug ที่แก้แล้ว) + store คู่ขนานโหลดทุกหน้า | **ใช้ของหลัก** |
| `src/app/member/apply/study/page.tsx` | เปลี่ยนเป็น `StudentApplicationPage` | ระบบสมัครใหม่หาย | **ใช้ของหลัก** |
| `src/app/member/applications/page.tsx` | ใช้ `StudentDemoProvider` | ใบสมัครจริงไม่แสดง | **ใช้ของหลัก** |
| `src/app/member/credit-bank/page.tsx` | ชี้ `StudentCreditBankPage` | credit record หาย | **ใช้ของหลัก** |
| `src/app/staff/exam-results/page.tsx` | ชี้ระบบสอบเดิม | บันทึกผลสอบ/มติสภาฯ/ทะเบียนสมาชิกใหม่หาย | **ใช้ของหลัก** |
| `src/app/staff/layout.tsx`, `staff-access.ts`, `StaffCentralAccessBoundary.tsx` | = commit แรก `ca99f7b` | `college_staff` เข้า Staff Portal ไม่ได้ | **ใช้ของหลัก** |
| `src/roles/shared/features/roles/access-model.ts` | ไม่มี `college_staff` + ตัดรายชื่อสถาบันฝึกอบรมตามใบสมัคร | ตรวจสิทธิ์สอบระดับวิทยาลัยพัง, dropdown สถาบันหาย | **ใช้ของหลัก** |
| `src/roles/shared/features/roles/access-control.ts` | ตัด `college_staff`, `/admin/master-data` | เมนูหลักหาย | **ใช้ของหลัก** |
| `src/roles/staff/staff-workspace.ts` | แทนเมนูด้วย colleges/admission-rounds/council-results/members | เมนู Master Data/ตรวจใบสมัคร/ผลสอบหาย | **ใช้ของหลัก** แล้วเพิ่มเมนูใหม่ทีละรายการ (Phase 3) |
| `src/roles/shared/features/admissions/admission-exam-workflow.ts` | ย้ายสิทธิ์จัดรอบสอบจากสถาบันไปเจ้าหน้าที่ราชฯ | — | **ใช้ของหลัก** แต่ตัดสินใจเรื่องสิทธิ์ (ข้อ 8) |
| `src/roles/shared/features/admissions/documents.ts` | = `49a463b` | ถอยรายการเอกสาร | **ใช้ของหลัก** |
| `src/roles/member/features/student-portal/StudentEntryPage.tsx`, `TopNav.tsx`, `Sidebar.tsx` | ชี้ route รุ่นเก่า (`apply/learn·exam·board`) + ตัดเมนูลงทะเบียน | ลิงก์ผิดเส้นทาง | **ใช้ของหลัก** |
| `src/roles/shared/data/college-directory.ts` | ย่อชื่อ CPPM | ชื่อไม่ตรงทางการ | **ใช้ของหลัก** |
| `src/app/member/**` อื่น ๆ (dashboard, finance, results, schedule ฯลฯ) | แก้ UI/ผูก store เพื่อน | ต้องตรวจทีละไฟล์ | **ใช้ของหลัก** · หยิบเฉพาะ UI ที่ไม่ผูก store |
| `src/app/staff/**`, `src/app/institution/**` | ผูก store เพื่อน / ระบบสอบเดิม | — | **ใช้ของหลัก** |
| `package.json` | = HEAD (ไม่มี `import:curriculum`) · dependency เหมือนกัน | ถอยสคริปต์ | **ใช้ของหลัก** · ไม่ต้องเพิ่ม dependency |
| `README.md` | = HEAD | วิธีรันภาษาไทยหาย | **ใช้ของหลัก** |

## 5. แผนรวมเป็น Phase (ทุกขั้นทำใน branch แยก · ไม่แตะไฟล์ที่ห้ามเขียนทับ)

### Phase 1 — component/UI ที่แยกตัวได้
| ฟีเจอร์ | Source (เพื่อน) | Target (หลัก) | Dependency ที่ต้องย้ายตาม | ความเสี่ยงต่อ Flow สมัคร/Master Data | Test |
|---|---|---|---|---|---|
| เก็บไฟล์แนบจริง | `portal-workflow/attachment-store.ts` | `src/data/attachments/attachment-store.ts` | ไม่มี (ใช้ `file-metadata.ts` ที่มีอยู่แล้ว) | กลาง — ต้องเพิ่มฟิลด์ `ref?` ใน `FileValue` แบบ optional; ใบสมัครเก่ายังอ่านได้ | ย้าย `attachment-store.test.tsx` (stub IndexedDB ในตัว) + test `FormRenderer` ว่าแนบแล้วได้ ref |
| ลิงก์เปิดไฟล์ | `AttachmentLink.tsx` | `src/roles/shared/components/forms/AttachmentLink.tsx` | attachment-store | ต่ำ | render test |
| ช่องแนบไฟล์ | `LocalAttachmentField.tsx` | ไม่สร้างใหม่ — ผนวกพฤติกรรมเข้า `FileUploadField.tsx` | attachment-store | กลาง — `FileUploadField` ใช้ทั้งฟอร์มใหม่และหน้าเดิม | test เดิมของ FileUploadField + เคส ref |
| Panel/Badge | `OperationsUI.tsx` | ไม่นำ — ใช้ `WorkspacePrimitives` ที่มีอยู่ | — | — | — |

### Phase 2 — หน้าที่ระบบหลักยังไม่มี (นำเฉพาะ JSX แล้วต่อข้อมูลระบบหลัก)
| ฟีเจอร์ | Source | Target | อ่านข้อมูลจาก (ระบบหลัก) | ความเสี่ยง | Test |
|---|---|---|---|---|---|
| หน้าสถานะสมาชิก | `StudentMembershipPage.tsx` | `src/roles/member/features/membership/MemberMembershipPage.tsx` + `src/app/member/membership/page.tsx` | `useMembership`, `effectiveMembershipStatus`, `membershipPolicy` | ต่ำ (อ่านอย่างเดียว) · ปุ่มต่ออายุรอข้อ 8 | render ตามสถานะ none/วิสามัญ/สามัญ/ขาดสมาชิกภาพ |
| ทะเบียนสมาชิก | `app/staff/members` | `src/roles/staff/features/membership/StaffMemberRegistryPage.tsx` + route | `LocalMembershipRepository` + `registryQueue` | ต่ำ | role: เฉพาะ royal_college_staff |
| สมุดรายการชำระเงิน | `PaymentLedgerPage.tsx` | `src/roles/shared/features/finance/ApplicationPaymentLedger.tsx` | `application.payments` | ต่ำ — ห้ามสร้าง payment ใหม่จากหน้านี้ | รวมยอดตาม purpose · ผู้สมัครเห็นเฉพาะของตน |
| คิว/สรุปงานสถาบัน | `InstitutionWorkflowQueue/Summary.tsx` | `src/roles/institution/features/workspace/` (ไฟล์ใหม่) | `useApplications` + ขอบเขต `institutionId` | กลาง — ต้องไม่ให้สถาบันเห็นใบสมัครนอกขอบเขต | scope test |
| ภาพรวมงานเจ้าหน้าที่ | `OfficerMonitorPage.tsx` | `src/roles/staff/features/operations/StaffApplicationsMonitor.tsx` | `useApplications` | ต่ำ | นับตามสถานะ |
| คำขอเปิดหลักสูตรฝั่งสถาบัน | `InstitutionCourseProposalsPage.tsx` | `src/app/institution/course-proposals/page.tsx` → `ProposalsPage` ของระบบหลัก | `short-course-proposals` | กลาง — ต้องไม่สร้างหลักสูตรนอก Master Data | proposals model test เดิม + route test |

### Phase 3 — เชื่อม domain model และ role access
- เพิ่ม route ใหม่ใน `access-control.ts` (`/member/membership`, `/staff/members`, `/staff/payments`, `/institution/course-proposals`) โดย**แก้ไฟล์ของระบบหลัก** ไม่รับไฟล์เพื่อน
- เพิ่มเมนูใน `staff-workspace.ts`, `Sidebar.tsx`, `institution-workspace.ts` ทีละรายการ
- (ถ้าอนุมัติ) เพิ่มขั้น "วิทยาลัยกลั่นกรอง" ใน `short-course-proposals/model.ts` ให้ `college_staff` ทำได้เฉพาะวิทยาลัยตน
- (ถ้าอนุมัติ) จำกัดการจัดรอบสอบเดิมให้เจ้าหน้าที่ราชฯ ตามแนวคิด `assertOfficerExamScope` — หรือยุบรอบสอบเดิมเข้ารอบใน Master Data
- ห้ามเพิ่ม `PortalWorkflowProvider` และ key `pcor.portal-workflow.v1`

### Phase 4 — ทดสอบ
- route: ทุก route ใหม่เปิดได้ตาม role และถูกปฏิเสธเมื่อ role ไม่ตรง (`access-control.test.ts`, `staff-access.test.ts`, `member-shell.test.tsx`)
- role access: `college_staff` ยังเห็นเฉพาะวิทยาลัยตน · `institution_admin` เห็นเฉพาะสถาบันตน
- regression flow หลัก: test เดิมทั้งหมดของ workflow/master-data/curriculum-import/credit-records/membership ต้องผ่าน
- browser E2E: เปิดรอบ → สมัคร → ตรวจสิทธิ์ → บันทึกผล → ทะเบียนสมาชิก (ตาม docs/round-system.md)
- คำสั่ง: `npm run typecheck`, `npx eslint src`, `npm run lint:design`, `NODE_OPTIONS=--no-experimental-webstorage npx vitest run --dir src` (รัน 3 รอบ), `npm run build`
- (เลือกได้) ปรับ `scripts/student-ui-smoke.mjs` ให้ใช้ route ของระบบหลัก

## 6. สรุป

**แนะนำให้นำเข้าก่อน (เรียงลำดับ)**
1. attachment-store + AttachmentLink (Phase 1)
2. หน้าสถานะสมาชิกของผู้สมัคร
3. ทะเบียนสมาชิกของเจ้าหน้าที่
4. สมุดรายการชำระเงินจากใบสมัคร
5. คิว/สรุปงานสถาบัน และภาพรวมงานเจ้าหน้าที่

**ไม่ควรนำเข้า**
- `StudentApplicationPage`, `StudentDemoProvider`, `student-demo-data`, `applicant-form-model`, `StudentApplicantForm`, `CentralCatalogChoices`, `ApplicationPdfPreview`, `StudentCreditBankPage`, routes `apply/learn·exam·board`
- `portal-workflow/model.ts`, `admissions-model.ts`, `PortalWorkflowProvider.tsx`, `AdmissionsManagementPage.tsx`, `ProgramConfigurationPanel.tsx` และ test ของ store นี้
- `admin/colleges`, `staff/colleges`, `staff/admission-rounds`, `staff/council-results`
- เวอร์ชันเพื่อนของไฟล์ชนกันทั้ง 77 ไฟล์ (โดยเฉพาะ 12 ไฟล์ที่เป็นรุ่นเก่า และ `mock-db-provider.tsx`, `layout.tsx`, ไฟล์ roles)
- `docs/SRS_PCOR.md` (ว่าง), `docs/curriculum-source-data.*` และ `stage-curriculum-sources.py` (ใช้อ้างอิงได้ แต่ระบบหลักมีตัวนำเข้าพร้อม SHA-256 แล้ว)

**ความขัดแย้งที่ต้องให้เจ้าของงานตัดสินใจ**
1. **`college_staff`** — ระบบหลักมี role นี้ตามมติประชุม แต่โปรเจกต์เพื่อนไม่มี (ไฟล์ roles ของเพื่อนเป็นรุ่นก่อนเพิ่ม role) · เพื่อนต้องทำงานต่อบนโครงสร้าง role ของระบบหลัก
2. **ใครจัดรอบสอบเดิม** — เพื่อน: เจ้าหน้าที่ราชฯ เท่านั้น · ระบบหลัก (หน้าเดิม): institution_admin · มติ: เจ้าหน้าที่ราชฯ เปิด/ปิดรอบ → แนะนำยุบเข้ารอบของ Master Data
3. **วิทยาลัยกลั่นกรองคำขอเปิดหลักสูตรหรือไม่** — เพื่อนมีขั้น screening ระดับวิทยาลัย · ระบบหลักยังเป็น TODO
4. **เกณฑ์ผ่านประเมินผล 80/80/70/70 และสอบแก้ตัว** — ไม่พบแหล่งอ้างอิงในไฟล์หลักสูตร ต้องยืนยันก่อนนำเข้า
5. **e-request / ลงทะเบียนรายเทอม / ตารางเรียน / กล่องลงนามประธาน** — ของเพื่อนซ้อนกับหน้าเดิมของระบบหลัก: เลือกชุดเดียว
6. **ต่ออายุสมาชิกวิสามัญจากหน้าผู้สมัคร** — เพื่อนให้ผู้สมัครกดต่ออายุเอง · ระบบหลักให้ผ่านคิวเจ้าหน้าที่ (อนุมัติขึ้นทะเบียน)
7. **ชื่อวิทยาลัย CPPM** — เพื่อนใช้ชื่อย่อ ระบบหลักใช้ชื่อเต็มตามไฟล์หลักสูตร

**วิธีทำงานร่วมกันต่อ (แนะนำ)** — ให้เพื่อนเริ่มจากสำเนา baseline ของระบบหลัก แล้วส่งงานเป็นฟีเจอร์ละ branch/PR ตาม Phase ข้างบน แทนการรวมทั้งโฟลเดอร์

## 7. สถานะการรวมงาน (ดำเนินการแล้ว 27 พ.ย. 2569)

| Phase | ผล |
|---|---|
| 1 ไฟล์แนบ IndexedDB | เสร็จ — `src/data/attachments/attachment-store.ts`, `AttachmentLink.tsx`, `FileValue.ref`, ลบไฟล์ฉบับร่าง + Audit Log `attachment.delete` |
| 2 หน้าใหม่ | เสร็จ — `/member/membership`, `/member/payments`, `/staff/members`, `/staff/payments`, `/staff/work-overview`, `/institution/work-queue`, การ์ดคิวงานในหน้า "งานวิทยาลัย" · คำขอเปิดหลักสูตรจากสถาบัน: ระบบหลักมีครบแล้ว ไม่เขียนใหม่ |
| 3 เมนู/สิทธิ์ | เสร็จ — เมนูผู้สมัครแยก 3 เส้นทาง + ทะเบียนสมาชิก · เมนูเจ้าหน้าที่/สถาบันเพิ่มทีละรายการ · route ใหม่ของ `/staff` ถูกจำกัดโดย `StaffCentralAccessBoundary` เดิม |
| 4 ทดสอบ | เสร็จ — typecheck / lint / lint:design / test / build ผ่าน · browser test 6 ข้อผ่าน (ดูรายงาน) |

รายละเอียดการตัดสินใจและเรื่องที่รอมติ: `docs/merge/decision-log.md` · สถานะก่อนเริ่ม: `docs/merge/pre-merge-status.md`
