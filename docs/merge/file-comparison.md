> หมายเหตุ (27 พ.ย. 2569): ตารางนี้สร้างแบบอ่านอย่างเดียวก่อนรวมงาน — ไม่มีไฟล์ใดของเพื่อนถูกคัดลอกเข้ามา
> ฟีเจอร์ที่ทำเครื่องหมาย "UI" / "Business logic" ถูกเขียนใหม่ในไฟล์ของระบบหลัก (ดู `decision-log.md` หัวข้อ "ไฟล์ของเพื่อนที่ใช้เป็น reference")

# ตารางเปรียบเทียบไฟล์ (สร้างอัตโนมัติ · read-only)

ไม่นับ node_modules, .next, .git, .role-demo · เทียบโดยตัดความต่าง CRLF/LF ออก · ไฟล์เหมือนกันทุกตัวอักษร 354 ไฟล์ไม่แสดง

## ไฟล์ชนกัน (77) — ค่าเริ่มต้น: ใช้ของระบบหลัก

| ไฟล์ | ใครแก้ | ความเสี่ยง | หมายเหตุ |
|---|---|---|---|
| `.gitignore` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `README.md` | หลักแก้ · ของเพื่อน = รุ่นเก่า `4eec6a5` | สูง | เพื่อนเป็นรุ่น HEAD (ไม่มีวิธีรันภาษาไทย) |
| `package.json` | หลักแก้ · ของเพื่อน = รุ่นเก่า `4eec6a5` | สูง | เพื่อนเป็นรุ่น HEAD (ไม่มี import:curriculum) |
| `src/app/admin/layout.tsx` | แก้ทั้งคู่ | ปกติ | เพื่อนแทน master-data ด้วย /admin/colleges |
| `src/app/admission/page.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/globals.css` | หลักแก้ · ของเพื่อน = รุ่นเก่า `4eec6a5` | ปกติ | เพื่อนเป็นรุ่น HEAD (ฟอนต์ Google) |
| `src/app/institution/admission-exams/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/institution/admission-results/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/layout.tsx` | แก้ทั้งคู่ | สูง | เพื่อนกลับไปใช้ next/font/google (build ล้มเมื่อไม่มีเน็ต) + ครอบ PortalWorkflowProvider |
| `src/app/member/admission/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/applications/page.tsx` | เพื่อนแก้ | สูง | เพื่อนเปลี่ยนเป็น StudentDemoProvider |
| `src/app/member/apply/study/page.tsx` | เพื่อนแก้ | สูง | เพื่อนเปลี่ยนเป็น StudentApplicationPage (รุ่นเก่า) |
| `src/app/member/credit-bank/page.tsx` | เพื่อนแก้ | สูง | เพื่อนเปลี่ยนเป็น StudentCreditBankPage (ไม่มี credit record) |
| `src/app/member/dashboard/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/finance/page.test.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/finance/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/passport/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/programs/by-college/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/programs/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/registration/courses/page.test.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/registration/courses/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/registration/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/results/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/schedule/page.test.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/member/schedule/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/staff/dashboard/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/staff/exam-results/page.tsx` | สร้างใหม่ทั้งคู่ | สูง | เพื่อนชี้ไป AdmissionExamResultsPage ระบบสอบเดิม |
| `src/app/staff/exams/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/staff/finance/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/staff/layout.tsx` | เพื่อนแก้ · ของเพื่อน = รุ่นเก่า `ca99f7b` | สูง | เพื่อนเป็นไฟล์รุ่นแรก (ca99f7b) ไม่มี college_staff |
| `src/app/staff/requests/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/staff/signatures/page.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/app/teacher/results/page.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/providers/mock-db-provider.test.ts` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/providers/mock-db-provider.tsx` | เพื่อนแก้ | สูง | เพื่อนลบ 321 บรรทัด (approval/study/short course/invoice เดิม) |
| `src/roles/admin/features/governance/SuperAdminGovernancePage.tsx` | เพื่อนแก้ · ของเพื่อน = รุ่นเก่า `ca99f7b` | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/admin/features/governance/governance-configuration.test.ts` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/institution/features/admission-exams/AdmissionExamDeleteActions.test.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/institution/features/admission-exams/AdmissionExamResultsPage.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/institution/features/admission-exams/AdmissionExamRoundsPage.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/institution/features/workspace/InstitutionCoursesSection.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/institution/features/workspace/InstitutionDashboardSection.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/institution/features/workspace/InstitutionRegistrationsSection.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/institution/features/workspace/InstitutionWorkspacePage.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/institution/institution-workspace.test.ts` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/institution/institution-workspace.ts` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/member/components/layout/Sidebar.tsx` | เพื่อนแก้ | ปกติ | ตัดเมนูลงทะเบียนเดิม + ชี้ route รุ่นเก่า |
| `src/roles/member/components/layout/member-shell.test.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/member/features/results/MemberResultsPage.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/member/features/student-portal/StudentEntryPage.tsx` | แก้ทั้งคู่ | สูง | ทั้งสองฝั่งแก้ — ของเพื่อนชี้ route รุ่นเก่า |
| `src/roles/member/features/student-portal/StudentUI.tsx` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/president/features/signatures/PresidentSignaturesPage.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/shared/components/forms/FileUploadField.tsx` | หลักแก้ · ของเพื่อน = รุ่นเก่า `4eec6a5` | ปกติ | เพื่อนเป็นรุ่น HEAD (ไม่มี onFile) |
| `src/roles/shared/components/layout/TopNav.tsx` | แก้ทั้งคู่ | ปกติ | ทั้งสองฝั่งแก้ — ของเพื่อนชี้ route รุ่นเก่า |
| `src/roles/shared/data/college-directory.test.ts` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/shared/data/college-directory.ts` | เพื่อนแก้ | ปกติ | เพื่อนย่อชื่อ CPPM (ไม่ตรงชื่อทางการ) |
| `src/roles/shared/features/admissions/admission-exam-workflow.test.ts` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/shared/features/admissions/admission-exam-workflow.ts` | เพื่อนแก้ | สูง | เพื่อนย้ายสิทธิ์รอบสอบไปเจ้าหน้าที่ราชฯ — นำแนวคิดมา (ดู Phase 3) |
| `src/roles/shared/features/admissions/documents.ts` | เพื่อนแก้ · ของเพื่อน = รุ่นเก่า `49a463b` | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/shared/features/courses/course-catalog.ts` | เพื่อนแก้ | ปกติ | เพื่อนตัด creditBankCode/fee |
| `src/roles/shared/features/finance/invoice.ts` | เพื่อนแก้ | ปกติ | เพื่อนตัดประเภทใบแจ้งหนี้ |
| `src/roles/shared/features/registration/index.ts` | เพื่อนแก้ | ปกติ | เพื่อนตัด export student-portal |
| `src/roles/shared/features/requests/request-schema.ts` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/shared/features/roles/access-control.test.ts` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/shared/features/roles/access-control.ts` | แก้ทั้งคู่ | สูง | เพื่อนตัด college_staff และ /admin/master-data |
| `src/roles/shared/features/roles/access-model.ts` | เพื่อนแก้ | สูง | เพื่อนไม่มี college_staff และสถาบันฝึกอบรมตามใบสมัคร |
| `src/roles/shared/features/roles/governance-configuration.ts` | เพื่อนแก้ · ของเพื่อน = รุ่นเก่า `ca99f7b` | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/shared/features/roles/mock-login.test.ts` | เพื่อนแก้ · ของเพื่อน = รุ่นเก่า `ca99f7b` | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/shared/features/roles/mock-login.ts` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/shared/features/roles/role-assignment-store.ts` | เพื่อนแก้ | สูง | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/staff/components/StaffCentralAccessBoundary.tsx` | เพื่อนแก้ · ของเพื่อน = รุ่นเก่า `ca99f7b` | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/staff/features/courses/StaffCourseProposalsPage.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/staff/features/registrations/StaffRegistrationOversightPage.tsx` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/staff/staff-access.test.ts` | เพื่อนแก้ · ของเพื่อน = รุ่นเก่า `ca99f7b` | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/staff/staff-access.ts` | เพื่อนแก้ · ของเพื่อน = รุ่นเก่า `ca99f7b` | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |
| `src/roles/staff/staff-workspace.ts` | แก้ทั้งคู่ | ปกติ | เพื่อนตัดเมนู master-data/applications/exam-results ของระบบหลัก |
| `vitest.config.mts` | เพื่อนแก้ | ปกติ | ใช้ของระบบหลัก · ดูความต่างรายบรรทัดก่อนหยิบเฉพาะ UI |

## ใช้เฉพาะโปรเจกต์เพื่อน (71)

| ไฟล์ | คำแนะนำ | เหตุผล | ความเสี่ยง |
|---|---|---|---|
| `docs/SRS_PCOR.md` | ห้ามนำมา | ไฟล์ว่าง (0 ไบต์) | ปกติ |
| `docs/curriculum-source-data.json` | อ้างอิงเท่านั้น | ระบบหลักนำเข้า Excel พร้อม SHA-256 แล้ว | ปกติ |
| `docs/curriculum-source-data.md` | อ้างอิงเท่านั้น | ระบบหลักนำเข้า Excel พร้อม SHA-256 แล้ว | ปกติ |
| `scripts/stage-curriculum-sources.py` | อ้างอิงเท่านั้น | ซ้ำ scripts/import-curriculum.py | ปกติ |
| `scripts/student-ui-smoke.mjs` | ทดสอบ (Phase 4) | smoke test ผ่าน Chrome/Edge — ต้องแก้ route ให้ตรงระบบหลัก | ปกติ |
| `src/app/admin/colleges/page.tsx` | ห้ามนำมา | ซ้ำ Master Data > วิทยาลัย | ปกติ |
| `src/app/institution/course-proposals/page.tsx` | UI (ต่อ data ใหม่) | route ของหน้าข้างบน | สูง |
| `src/app/member/apply/board/page.tsx` | ห้ามนำมา | route สมัครรุ่นเก่า (ระบบหลักใช้ /member/apply/approval) | สูง |
| `src/app/member/apply/exam/page.tsx` | ห้ามนำมา | route สมัครรุ่นเก่า (ระบบหลักใช้ /member/apply/entrance) | สูง |
| `src/app/member/apply/learn/page.tsx` | ห้ามนำมา | route สมัครรุ่นเก่า (ระบบหลักใช้ /member/apply/study) | สูง |
| `src/app/member/e-requests/page.tsx` | ตัดสินใจ | route e-request | สูง |
| `src/app/member/learning/page.tsx` | ตัดสินใจ | route ลงทะเบียนรายเทอม | สูง |
| `src/app/member/learning/registration-slip/page.tsx` | ตัดสินใจ | route ใบลงทะเบียน | สูง |
| `src/app/member/learning/timetable/page.tsx` | ตัดสินใจ | route ตารางเรียน | สูง |
| `src/app/member/membership/page.tsx` | UI (ต่อ data ใหม่) | route หน้าสถานะสมาชิก | สูง |
| `src/app/member/payments/page.tsx` | UI (ต่อ data ใหม่) | route ของ PaymentLedgerPage ฝั่งสมาชิก | สูง |
| `src/app/staff/admission-rounds/page.tsx` | ห้ามนำมา | ซ้ำ Master Data > รอบรับสมัคร | สูง |
| `src/app/staff/colleges/page.tsx` | ห้ามนำมา | ซ้ำ Master Data > วิทยาลัย | สูง |
| `src/app/staff/council-results/page.tsx` | ห้ามนำมา | ซ้ำ /staff/exam-results (ผลสอบ+มติสภาฯ) | สูง |
| `src/app/staff/exam-rounds/page.tsx` | ตัดสินใจ | ย้ายการจัดรอบสอบไปเจ้าหน้าที่ราชฯ — ซ้อนกับรอบสอบใน Master Data | สูง |
| `src/app/staff/members/page.tsx` | UI (ต่อ data ใหม่) | ทะเบียนสมาชิก — อ่าน membership repository + registryQueue | สูง |
| `src/roles/institution/features/admission-exams/InstitutionExamOversightPage.tsx` | ตัดสินใจ | ดูรอบสอบแบบอ่านอย่างเดียวของสถาบัน (ระบบสอบเดิม) | ปกติ |
| `src/roles/institution/features/course-proposals/InstitutionCourseProposalsPage.tsx` | UI (ต่อ data ใหม่) | ฝั่งสถาบันของคำขอเปิดหลักสูตร — ใช้ store proposals ของระบบหลัก | ปกติ |
| `src/roles/institution/features/workspace/InstitutionWorkflowQueue.tsx` | UI (ต่อ data ใหม่) | คิวงานสถาบัน — อ่านใบสมัครในขอบเขตสถาบัน | ปกติ |
| `src/roles/institution/features/workspace/InstitutionWorkflowSummary.tsx` | UI (ต่อ data ใหม่) | สรุปงานสถาบัน | ปกติ |
| `src/roles/member/features/student-portal/ApplicationPdfPreview.tsx` | ห้ามนำมา | ซ้ำ ApplicationPrintPage | สูง |
| `src/roles/member/features/student-portal/CentralCatalogChoices.tsx` | ห้ามนำมา | ซ้ำ ApplyWizard (เลือกหลักสูตร) | สูง |
| `src/roles/member/features/student-portal/StudentApplicantForm.tsx` | ห้ามนำมา | ซ้ำ FormRenderer | สูง |
| `src/roles/member/features/student-portal/StudentApplicationFeedback.tsx` | ห้ามนำมา | ซ้ำ ApplicationWorkspace/MyApplications | สูง |
| `src/roles/member/features/student-portal/StudentApplicationPage.tsx` | ห้ามนำมา | ระบบสมัครรุ่นเก่า แทน ApplyWizard | สูง |
| `src/roles/member/features/student-portal/StudentAssessmentResults.tsx` | ตัดสินใจ | ผลประเมินรายวิชาฝั่งผู้เรียน | สูง |
| `src/roles/member/features/student-portal/StudentCouncilOutcome.tsx` | ห้ามนำมา | ซ้ำแผงผลอนุมัติใน ApplicationWorkspace | สูง |
| `src/roles/member/features/student-portal/StudentCreditBankPage.tsx` | ห้ามนำมา | ซ้ำ MemberCreditBankPage + credit record | สูง |
| `src/roles/member/features/student-portal/StudentDashboardPage.tsx` | ห้ามนำมา | ผูก StudentDemoProvider | สูง |
| `src/roles/member/features/student-portal/StudentDemoProvider.tsx` | ห้ามนำมา | store เดโมรุ่นเก่า | สูง |
| `src/roles/member/features/student-portal/StudentLearningEntryPage.tsx` | ห้ามนำมา | หน้าเข้าเส้นทางเรียนแบบเก่า | สูง |
| `src/roles/member/features/student-portal/StudentMembershipPage.tsx` | UI (ต่อ data ใหม่) | หน้าสถานะสมาชิก — อ่าน useMembership ของระบบหลัก | สูง |
| `src/roles/member/features/student-portal/StudentRegistrationPage.tsx` | ตัดสินใจ | ลงทะเบียนรายเทอม — ซ้อน /member/registration เดิม | สูง |
| `src/roles/member/features/student-portal/StudentRegistrationSlipPage.tsx` | ตัดสินใจ | ใบลงทะเบียน | สูง |
| `src/roles/member/features/student-portal/StudentRequestHistory.tsx` | ตัดสินใจ | ประวัติ e-request | สูง |
| `src/roles/member/features/student-portal/StudentRequestsPage.tsx` | ตัดสินใจ | e-request (สอบแก้ตัว/ค่าธรรมเนียม) — ซ้อน /member/requests เดิม | สูง |
| `src/roles/member/features/student-portal/StudentTimetablePage.tsx` | ตัดสินใจ | ตารางเรียน — ซ้อน /member/schedule เดิม | สูง |
| `src/roles/member/features/student-portal/applicant-form-model.ts` | ห้ามนำมา | ซ้ำ Form Engine | สูง |
| `src/roles/member/features/student-portal/student-demo-data.ts` | ห้ามนำมา | ข้อมูลเดโมรุ่นเก่า | สูง |
| `src/roles/member/features/student-portal/student-portal.test.tsx` | ห้ามนำมา | test ของระบบสมัครรุ่นเก่า | สูง |
| `src/roles/president/features/signatures/PortalSignatureInbox.tsx` | ตัดสินใจ | กล่องลงนามประธาน — ซ้อน PresidentSignaturesPage เดิม | ปกติ |
| `src/roles/shared/features/admissions/admission-exam-access.ts` | Business logic | สิทธิ์จัดรอบสอบ = เจ้าหน้าที่ราชฯ ส่วนกลาง (ตรงมติประชุม) | สูง |
| `src/roles/shared/features/portal-workflow/AdmissionsManagementPage.tsx` | ห้ามนำมา | ซ้ำ MasterDataPage | ปกติ |
| `src/roles/shared/features/portal-workflow/AttachmentLink.tsx` | UI | ลิงก์เปิดไฟล์จาก attachment-store | ปกติ |
| `src/roles/shared/features/portal-workflow/CourseProposalQueue.tsx` | ห้ามนำมา (เอาแนวคิด) | ใช้แนวคิดกลั่นกรองระดับวิทยาลัยใน proposals ของระบบหลักแทน | ปกติ |
| `src/roles/shared/features/portal-workflow/LocalAttachmentField.tsx` | UI | ช่องแนบไฟล์ที่เก็บไฟล์จริง — ผูก FileUploadField ของระบบหลัก | ปกติ |
| `src/roles/shared/features/portal-workflow/OperationsUI.tsx` | UI | Panel/Badge ทั่วไป ไม่มี dependency | ปกติ |
| `src/roles/shared/features/portal-workflow/PaymentLedgerPage.tsx` | UI (ต่อ data ใหม่) | สมุดรายการชำระเงิน — อ่านจาก application.payments ของระบบหลัก | ปกติ |
| `src/roles/shared/features/portal-workflow/PortalWorkflowProvider.tsx` | ห้ามนำมา | provider ของ store คู่ขนาน | ปกติ |
| `src/roles/shared/features/portal-workflow/ProgramConfigurationPanel.tsx` | ห้ามนำมา | ซ้ำ Master Data (quota/สถาบัน) | ปกติ |
| `src/roles/shared/features/portal-workflow/WorkflowUI.tsx` | UI | ชิ้นส่วนแสดงผล — ตัดส่วนที่ผูก store | ปกติ |
| `src/roles/shared/features/portal-workflow/admissions-model.test.ts` | ห้ามนำมา | test ของ store คู่ขนาน | ปกติ |
| `src/roles/shared/features/portal-workflow/admissions-model.ts` | ห้ามนำมา | ซ้ำ domain/applications + master-data | ปกติ |
| `src/roles/shared/features/portal-workflow/admissions.integration.test.tsx` | ห้ามนำมา | test ของ store คู่ขนาน | ปกติ |
| `src/roles/shared/features/portal-workflow/attachment-store.test.tsx` | Business logic | test ของ attachment-store | ปกติ |
| `src/roles/shared/features/portal-workflow/attachment-store.ts` | Business logic | เก็บไฟล์จริงใน IndexedDB (ระบบหลักเก็บแค่ชื่อไฟล์) | ปกติ |
| `src/roles/shared/features/portal-workflow/model.test.ts` | ห้ามนำมา | test ของ store คู่ขนาน | ปกติ |
| `src/roles/shared/features/portal-workflow/model.ts` | ห้ามนำมา | store คู่ขนาน pcor.portal-workflow.v1 | ปกติ |
| `src/roles/shared/features/portal-workflow/operations-model.test.ts` | Business logic (เฉพาะแนวคิด) | ใช้เป็น spec ของ test ใหม่ | ปกติ |
| `src/roles/shared/features/portal-workflow/operations-model.ts` | Business logic (เฉพาะแนวคิด) | ประเมินผล/สอบแก้ตัว/ledger/ต่ออายุสมาชิก — ต้องเขียนใหม่บน domain หลัก; เกณฑ์ 80/80/70/70 ต้องยืนยันแหล่ง | ปกติ |
| `src/roles/shared/features/portal-workflow/role-consolidation.test.tsx` | ห้ามนำมา | ทดสอบ role ชุดที่ไม่มี college_staff | ปกติ |
| `src/roles/shared/features/portal-workflow/workflow.integration.test.tsx` | ห้ามนำมา | test ของ store คู่ขนาน | ปกติ |
| `src/roles/staff/features/operations/OfficerMonitorPage.tsx` | UI (ต่อ data ใหม่) | ภาพรวมงานเจ้าหน้าที่ — อ่านใบสมัครระบบหลัก | ปกติ |
| `src/roles/staff/features/operations/OfficerRequestQueuePage.tsx` | ตัดสินใจ | คิว e-request ของเจ้าหน้าที่ | ปกติ |
| `src/roles/staff/features/operations/OfficerResultReviewPage.tsx` | ตัดสินใจ | เจ้าหน้าที่ประกาศผลประเมินรายวิชา — ผูกเกณฑ์เดียวกัน | ปกติ |
| `src/roles/teacher/features/results/TeacherAssessmentPage.tsx` | ตัดสินใจ | อาจารย์บันทึกคะแนนประเมิน — ต้องยืนยันเกณฑ์ผ่าน | ปกติ |

## ใช้เฉพาะโปรเจกต์หลัก (114) — คงไว้ทั้งหมด

| ไฟล์ | |
|---|---|
| `.claude/launch.json` | คงไว้ (ระบบหลัก) |
| `docs/phase-1-design.md` | คงไว้ (ระบบหลัก) |
| `docs/round-system.md` | คงไว้ (ระบบหลัก) |
| `next-env.d.ts` | คงไว้ (ระบบหลัก) |
| `scripts/import-curriculum.py` | คงไว้ (ระบบหลัก) |
| `src/app/admin/master-data/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/fonts/README.md` | คงไว้ (ระบบหลัก) |
| `src/app/fonts/geist-latin-variable.woff2` | คงไว้ (ระบบหลัก) |
| `src/app/fonts/kanit-latin-300.woff2` | คงไว้ (ระบบหลัก) |
| `src/app/fonts/kanit-latin-400.woff2` | คงไว้ (ระบบหลัก) |
| `src/app/fonts/kanit-latin-500.woff2` | คงไว้ (ระบบหลัก) |
| `src/app/fonts/kanit-latin-600.woff2` | คงไว้ (ระบบหลัก) |
| `src/app/fonts/kanit-thai-300.woff2` | คงไว้ (ระบบหลัก) |
| `src/app/fonts/kanit-thai-400.woff2` | คงไว้ (ระบบหลัก) |
| `src/app/fonts/kanit-thai-500.woff2` | คงไว้ (ระบบหลัก) |
| `src/app/fonts/kanit-thai-600.woff2` | คงไว้ (ระบบหลัก) |
| `src/app/institution/applications/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/institution/short-course-proposals/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/member/applications/[id]/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/member/apply/approval/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/member/apply/entrance/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/member/apply/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/member/apply/study/legacy/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/member/certificates/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/member/short-courses/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/print/application/[id]/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/staff/applications/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/staff/college/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/staff/master-data/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/app/staff/short-course-proposals/page.tsx` | คงไว้ (ระบบหลัก) |
| `src/data/applications/repository.ts` | คงไว้ (ระบบหลัก) |
| `src/data/council/registry.test.ts` | คงไว้ (ระบบหลัก) |
| `src/data/council/registry.ts` | คงไว้ (ระบบหลัก) |
| `src/data/master-data/repository.ts` | คงไว้ (ระบบหลัก) |
| `src/data/notifications/adapter.ts` | คงไว้ (ระบบหลัก) |
| `src/data/payments/adapter.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/applications/catalog.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/applications/credit-records.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/applications/follow-up.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/applications/model.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/applications/workflow.test.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/applications/workflow.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/forms/engine.test.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/forms/evaluate.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/forms/prefill.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/forms/schema.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/forms/templates/applicant-fields.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/forms/templates/documents.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/forms/templates/index.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/master-data/applicant-subjects.test.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/master-data/curriculum-import.test.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/master-data/curriculum-import.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/master-data/migrate.test.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/master-data/migrate.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/master-data/model.test.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/master-data/model.ts` | คงไว้ (ระบบหลัก) |
| `src/domain/master-data/seed.ts` | คงไว้ (ระบบหลัก) |
| `src/providers/mock-db-provider.student-portal.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/approval-exam/ApprovalExamFormSteps.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/certificates/MemberCertificatesPage.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/credit-bank/MemberCreditBankPage.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/portal/ApprovalTimeline.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/portal/ProfileTrainingHistory.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/portal/student-schedule.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/portal/use-student-portal.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/short-course/MemberShortCoursesPage.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/student-portal/ApplicationWorkspace.test.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/student-portal/ApplicationWorkspace.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/student-portal/ApplyWizard.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/member/features/student-portal/MyApplicationsPage.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/data/curriculum/curriculum.json` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/data/curriculum/curriculum.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/data/curriculum/index.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/data/curriculum/short-course-subjects.json` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/admissions/application.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/admissions/application.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/admissions/approval-exam.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/admissions/approval-exam.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/admissions/program-offerings.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/admissions/program-offerings.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/admissions/study-application.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/admissions/study-application.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/applicant/profile.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/credit-bank/index.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/credit-bank/summary.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/credit-bank/summary.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/master-data/MasterDataPage.test.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/master-data/MasterDataPage.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/master-data/use-master-data.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/membership/index.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/membership/model.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/membership/model.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/registration/student-portal.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/registration/student-portal.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/short-course-proposals/ProposalsPage.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/short-course-proposals/model.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/short-course-proposals/model.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/short-course-proposals/store.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/short-course/ShortCourseReviewPanel.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/short-course/index.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/short-course/workflow.test.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/features/short-course/workflow.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/forms/ApplicationParts.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/forms/ApplicationPrintPage.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/forms/ApplicationReviewPage.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/forms/FormRenderer.test.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/forms/FormRenderer.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/forms/use-applications.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/forms/use-unsaved-changes.test.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/shared/forms/use-unsaved-changes.ts` | คงไว้ (ระบบหลัก) |
| `src/roles/staff/components/StaffWorkspaceLayout.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/staff/features/college/CollegeStaffWorkspacePage.tsx` | คงไว้ (ระบบหลัก) |
| `src/roles/staff/features/exams/StaffApprovalExamPanel.tsx` | คงไว้ (ระบบหลัก) |
| `tsconfig.tsbuildinfo` | คงไว้ (ระบบหลัก) |
