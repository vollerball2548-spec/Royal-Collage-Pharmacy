# Baseline before merge (27 พ.ย. 2569)

HEAD: 4eec6a5

```
 M README.md
 M package.json
 M scripts/import-curriculum.py
 M src/app/admin/layout.tsx
 M src/app/globals.css
 M src/app/institution/applications/page.tsx
 M src/app/layout.tsx
 M src/app/staff/applications/page.tsx
 M src/domain/applications/catalog.ts
 M src/domain/applications/model.ts
 M src/domain/applications/workflow.test.ts
 M src/domain/applications/workflow.ts
 M src/domain/forms/engine.test.ts
 M src/domain/forms/evaluate.ts
 M src/domain/forms/schema.ts
 M src/domain/forms/templates/documents.ts
 M src/domain/forms/templates/index.ts
 M src/roles/member/features/credit-bank/MemberCreditBankPage.tsx
 M src/roles/member/features/student-portal/ApplicationWorkspace.tsx
 M src/roles/member/features/student-portal/ApplyWizard.tsx
 M src/roles/member/features/student-portal/StudentEntryPage.tsx
 M src/roles/shared/components/forms/FileUploadField.tsx
 M src/roles/shared/components/layout/TopNav.tsx
 M src/roles/shared/data/curriculum/curriculum.json
 M src/roles/shared/data/curriculum/index.ts
 M src/roles/shared/features/admissions/program-offerings.ts
 M src/roles/shared/features/admissions/study-application.test.ts
 M src/roles/shared/features/roles/access-control.ts
 M src/roles/shared/features/short-course-proposals/model.test.ts
 M src/roles/shared/features/short-course-proposals/model.ts
 M src/roles/shared/forms/ApplicationParts.tsx
 M src/roles/shared/forms/ApplicationPrintPage.tsx
 M src/roles/shared/forms/ApplicationReviewPage.tsx
 M src/roles/shared/forms/FormRenderer.tsx
 M src/roles/staff/features/college/CollegeStaffWorkspacePage.tsx
 M src/roles/staff/staff-workspace.ts
?? docs/merge/
?? docs/round-system.md
?? src/app/admin/master-data/
?? src/app/fonts/
?? src/app/member/apply/entrance/
?? src/app/staff/exam-results/
?? src/app/staff/master-data/
?? src/data/council/
?? src/data/master-data/
?? src/data/notifications/
?? src/domain/applications/credit-records.ts
?? src/domain/applications/follow-up.ts
?? src/domain/master-data/
?? src/roles/member/features/student-portal/ApplicationWorkspace.test.tsx
?? src/roles/shared/data/curriculum/short-course-subjects.json
?? src/roles/shared/features/master-data/
?? src/roles/shared/forms/FormRenderer.test.tsx
?? src/roles/shared/forms/use-unsaved-changes.test.tsx
?? src/roles/shared/forms/use-unsaved-changes.ts

 README.md                                          |  53 ++-
 package.json                                       |   3 +-
 scripts/import-curriculum.py                       |  96 +++++-
 src/app/admin/layout.tsx                           |   1 +
 src/app/globals.css                                |   4 +-
 src/app/institution/applications/page.tsx          |   2 +-
 src/app/layout.tsx                                 |  34 +-
 src/app/staff/applications/page.tsx                |   2 +-
 src/domain/applications/catalog.ts                 |  61 ++--
 src/domain/applications/model.ts                   |  67 +++-
 src/domain/applications/workflow.test.ts           | 158 ++++++++-
 src/domain/applications/workflow.ts                | 199 +++++++++--
 src/domain/forms/engine.test.ts                    |  85 ++++-
 src/domain/forms/evaluate.ts                       |  66 +++-
 src/domain/forms/schema.ts                         |  37 ++-
 src/domain/forms/templates/documents.ts            |   5 +-
 src/domain/forms/templates/index.ts                | 259 +++++++--------
 .../features/credit-bank/MemberCreditBankPage.tsx  |  38 +++
 .../student-portal/ApplicationWorkspace.tsx        |  90 ++++-
 .../member/features/student-portal/ApplyWizard.tsx | 362 ++++++++++++---------
 .../features/student-portal/StudentEntryPage.tsx   |  72 +++-
 .../shared/components/forms/FileUploadField.tsx    |   6 +-
 src/roles/shared/components/layout/TopNav.tsx      |   6 +-
 src/roles/shared/data/curriculum/curriculum.json   |   1 +
 src/roles/shared/data/curriculum/index.ts          |  13 +
 .../features/admissions/program-offerings.ts       |   4 +-
 .../features/admissions/study-application.test.ts  |   2 +-
 src/roles/shared/features/roles/access-control.ts  |   1 +
 .../features/short-course-proposals/model.test.ts  |  12 +
 .../features/short-course-proposals/model.ts       |  22 ++
 src/roles/shared/forms/ApplicationParts.tsx        |  11 +-
 src/roles/shared/forms/ApplicationPrintPage.tsx    |  24 +-
 src/roles/shared/forms/ApplicationReviewPage.tsx   | 210 +++++++++---
 src/roles/shared/forms/FormRenderer.tsx            | 194 ++++++++++-
 .../features/college/CollegeStaffWorkspacePage.tsx |   4 +-
 src/roles/staff/staff-workspace.ts                 |   6 +-
 36 files changed, 1668 insertions(+), 542 deletions(-)
```
