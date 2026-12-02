"use client";

import { paymentLedger } from "@/domain/applications/ledger";
import { Panel, StudentHeader, StudentPage } from "@/roles/member/features/student-portal/StudentUI";
import { ApplicationPaymentLedger } from "@/roles/shared/features/finance/ApplicationPaymentLedger";
import { useApplicationActor, useApplications } from "@/roles/shared/forms/use-applications";

/** รายการชำระเงินจากใบสมัครของผู้สมัครเอง (ผู้สมัครเห็นเฉพาะของตน) */
export default function Page() {
  const actor = useApplicationActor();
  const { applications, isReady } = useApplications();
  const rows = paymentLedger(applications.filter((application) => application.applicantId === actor?.userId));
  return (
    <StudentPage>
      <StudentHeader eyebrow="PAYMENTS" title="รายการชำระเงินของใบสมัคร" description="ค่าสมัคร ค่าลงทะเบียนเรียน และค่าสมาชิกจากใบสมัครของคุณ" />
      <Panel>{isReady ? <ApplicationPaymentLedger rows={rows} /> : <p role="status" className="text-sm text-muted-foreground">กำลังโหลด…</p>}</Panel>
    </StudentPage>
  );
}
