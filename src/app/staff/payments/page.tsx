"use client";

import { paymentLedger } from "@/domain/applications/ledger";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { LoadingState, WorkspaceHeader } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { ApplicationPaymentLedger } from "@/roles/shared/features/finance/ApplicationPaymentLedger";
import { useApplications } from "@/roles/shared/forms/use-applications";

/** สมุดรายการชำระเงินของใบสมัครทั้งหมด — StaffCentralAccessBoundary จำกัดให้เจ้าหน้าที่ราชวิทยาลัย */
export default function Page() {
  const { applications, isReady } = useApplications();
  if (!isReady) return <PageShell className="py-10"><LoadingState label="กำลังโหลดรายการชำระเงิน" /></PageShell>;
  return (
    <PageShell size="wide" bottom="roomy" className="space-y-5">
      <WorkspaceHeader eyebrow="การเงิน" title="รายการชำระเงินของใบสมัคร" description="ค่าสมัคร ค่าลงทะเบียนเรียน และค่าสมาชิกที่บันทึกผ่าน Payment Adapter ของใบสมัคร" />
      <ApplicationPaymentLedger showApplicant rows={paymentLedger(applications)} />
    </PageShell>
  );
}
