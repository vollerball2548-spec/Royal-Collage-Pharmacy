"use client";

import Link from "next/link";

import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { LoadingState, WorkspaceHeader } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { useMasterData } from "@/roles/shared/features/master-data/use-master-data";
import { useShortCourseProposals } from "@/roles/shared/features/short-course-proposals/store";
import { ApplicationWorkQueue } from "@/roles/shared/features/work-queue/ApplicationWorkQueue";
import { useApplications } from "@/roles/shared/forms/use-applications";

/** ภาพรวมงานเจ้าหน้าที่ราชวิทยาลัย — นับจากข้อมูลจริงของ workflow (Master Data, คำขอหลักสูตร, ใบสมัคร) */
export default function StaffWorkOverviewPage() {
  const { applications, isReady } = useApplications();
  const { data } = useMasterData();
  const { proposals, isReady: proposalsReady } = useShortCourseProposals();
  if (!isReady || !data || !proposalsReady) return <PageShell className="py-10"><LoadingState label="กำลังโหลดงานค้าง" /></PageShell>;

  const draftRounds = data.rounds.filter((round) => round.status === "draft").length;
  const approvedProposals = proposals.filter((proposal) => proposal.status === "approved").length;
  const reviewingProposals = proposals.filter((proposal) => proposal.status === "submitted" || proposal.status === "under_review").length;
  const cards = [
    { label: "รอบรับสมัครฉบับร่างที่ยังไม่เปิดรับสมัคร", value: draftRounds, href: "/staff/master-data" },
    { label: "คำขอหลักสูตรที่อนุมัติแล้ว รอเปิดรอบ/เผยแพร่", value: approvedProposals, href: "/staff/short-course-proposals" },
    { label: "รอตรวจคำขอเปิดหลักสูตร", value: reviewingProposals, href: "/staff/short-course-proposals" },
  ];

  return (
    <PageShell size="wide" bottom="roomy" className="space-y-5">
      <WorkspaceHeader eyebrow="ภาพรวมงาน" title="งานค้างตามขั้นตอน" description="เปิดรอบ → สมัคร → ตรวจเอกสาร → ประธานอนุมัติ → ผลสอบ → ฝึกอบรม → รายงานผล" />
      <section aria-label="งานรอบและหลักสูตร" className="grid gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="rounded-xl border border-border bg-card p-4 hover:border-primary">
            <span className="block text-xs text-muted-foreground">{card.label}</span>
            <span className="text-2xl font-semibold tabular-nums">{card.value}</span>
          </Link>
        ))}
      </section>
      <section aria-label="งานใบสมัคร" className="space-y-3">
        <h2 className="font-semibold">งานใบสมัคร</h2>
        <ApplicationWorkQueue applications={applications.filter((application) => application.status !== "draft")} tasks={["verify_payment", "review", "president", "record_approval", "selection", "result", "propose_result", "council", "registry", "certify_term", "resubmit_report", "propose_report", "endorse", "forward", "certify", "revision", "payment"]} reviewHref="/staff/applications" />
        <p className="text-xs text-muted-foreground">บันทึกผลสอบ มติสภาฯ และขึ้นทะเบียนที่เมนู <Link className="text-primary underline" href="/staff/exam-results">ผลสอบและหนังสืออนุมัติ</Link> / <Link className="text-primary underline" href="/staff/members">ทะเบียนสมาชิก</Link></p>
      </section>
    </PageShell>
  );
}
