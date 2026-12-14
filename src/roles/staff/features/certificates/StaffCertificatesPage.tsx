"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import { markReadyForCouncil, recordCouncilDecision, scheduleCouncilMeeting, submitToCouncil, type CertificateCase, type CertificateStatus } from "@/roles/shared/features/certificates/certificate-workflow";
import { useCertificateCases } from "./certificate-store";

const statusMeta: Record<CertificateStatus, { label: string; variant: "neutral" | "info" | "warning" | "success" | "danger" }> = {
  review: { label: "ตรวจข้อมูล", variant: "warning" }, ready_for_council: { label: "พร้อมเสนอเข้าสภา", variant: "info" }, submitted_to_council: { label: "เสนอเข้าสภาแล้ว", variant: "info" }, scheduled_for_council: { label: "บรรจุวาระแล้ว", variant: "warning" }, council_rejected: { label: "สภาไม่อนุมัติ", variant: "danger" }, issuance_pending: { label: "กำลังออกวุฒิบัตร", variant: "warning" }, issued: { label: "ออกวุฒิบัตรแล้ว", variant: "success" }, issuance_failed: { label: "ออกเอกสารไม่สำเร็จ", variant: "danger" },
};

const certificateHistoryLabel: Record<string, string> = {
  review_completed: "ตรวจข้อมูลครบถ้วน",
  submitted_to_council: "เสนอเข้าสภา",
  scheduled_for_council: "บรรจุเข้าวาระประชุม",
  council_approved: "สภาอนุมัติ",
  council_rejected: "สภาไม่อนุมัติ",
  certificate_issued: "ออกวุฒิบัตรแล้ว",
};

export default function StaffCertificatesPage() {
  const { session } = usePortalSession();
  const actor = session?.displayName ?? "เจ้าหน้าที่ทะเบียน";
  const { records, save } = useCertificateCases();
  const [selectedId, setSelectedId] = useState(records[0]?.id ?? "");
  const [meetingId, setMeetingId] = useState("MEET-08-2569");
  const [meetingDate, setMeetingDate] = useState("2026-08-28");
  const [agendaItem, setAgendaItem] = useState("4.2");
  const [evidence, setEvidence] = useState("DOC-COUNCIL-08-2569");
  const [resolution, setResolution] = useState("8/2569-42");
  const selected = records.find((item) => item.id === selectedId);

  const run = (action: (record: CertificateCase) => CertificateCase) => {
    if (!selected) return;
    try { save(action(selected)); toast.success("บันทึกสถานะเรียบร้อยแล้ว"); } catch (error) { toast.error(error instanceof Error ? error.message : "ไม่สามารถบันทึกสถานะได้"); }
  };

  return <PageShell size="full" className="space-y-6"><header><h1 className="text-2xl font-bold">วุฒิบัตรและมติสภา</h1><p className="mt-1 text-sm text-muted-foreground">ตรวจข้อมูล บันทึกวาระและมติ ก่อนระบบออกวุฒิบัตร</p></header><section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="สรุปสถานะ">{[{ label: "รอตรวจ", value: records.filter((item) => item.status === "review").length }, { label: "รอประชุม", value: records.filter((item) => ["ready_for_council", "submitted_to_council", "scheduled_for_council"].includes(item.status)).length }, { label: "ออกแล้ว", value: records.filter((item) => item.status === "issued").length }, { label: "ทั้งหมด", value: records.length }].map((item) => <Card key={item.label}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{item.label}</p><p className="mt-1 text-2xl font-bold">{item.value}</p></CardContent></Card>)}</section><div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]"><Card><CardHeader><CardTitle className="text-lg">รายการดำเนินการ</CardTitle></CardHeader><CardContent className="divide-y p-0">{records.map((record) => <button key={record.id} onClick={() => setSelectedId(record.id)} className={`grid w-full gap-2 p-4 text-left sm:grid-cols-[140px_1fr_auto] sm:items-center ${selectedId === record.id ? "bg-primary/5" : "hover:bg-muted/40"}`}><span className="font-mono text-xs font-medium">{record.id}</span><span><span className="block font-medium">{record.studentName}</span><span className="mt-1 block text-xs text-muted-foreground">{record.program} · {record.sourceRequestId}</span></span><Badge variant={statusMeta[record.status].variant}>{statusMeta[record.status].label}</Badge></button>)}</CardContent></Card>{selected && <Card className="h-fit"><CardHeader><CardTitle className="text-lg">{selected.id}</CardTitle></CardHeader><CardContent className="space-y-4"><dl className="grid gap-3 text-sm"><div><dt className="text-xs text-muted-foreground">ผู้ขอรับวุฒิบัตร</dt><dd className="font-medium">{selected.studentName}</dd></div><div><dt className="text-xs text-muted-foreground">หลักสูตร</dt><dd>{selected.program}</dd></div><div><dt className="text-xs text-muted-foreground">สถานะ</dt><dd className="mt-1"><Badge variant={statusMeta[selected.status].variant}>{statusMeta[selected.status].label}</Badge></dd></div></dl>{selected.status === "review" && <Button className="w-full" onClick={() => run((record) => markReadyForCouncil(record, actor))}>ยืนยันว่าตรวจข้อมูลครบแล้ว</Button>}{selected.status === "ready_for_council" && <><LabeledInput label="หลักฐานการเสนอเรื่อง" value={evidence} onChange={setEvidence} /><Button className="w-full" onClick={() => run((record) => submitToCouncil(record, actor, evidence))}>ส่งเรื่องเข้าสภา</Button></>}{selected.status === "submitted_to_council" && <><LabeledInput label="รหัสการประชุม" value={meetingId} onChange={setMeetingId} /><LabeledInput label="วันที่ประชุม" type="date" value={meetingDate} onChange={setMeetingDate} /><LabeledInput label="วาระ" value={agendaItem} onChange={setAgendaItem} /><LabeledInput label="หลักฐานวาระ" value={evidence} onChange={setEvidence} /><Button className="w-full" onClick={() => run((record) => scheduleCouncilMeeting(record, actor, { meetingId, meetingDate, agendaItem, evidenceReference: evidence }))}>บันทึกเข้าวาระประชุม</Button></>}{selected.status === "scheduled_for_council" && <><LabeledInput label="เลขมติ" value={resolution} onChange={setResolution} /><LabeledInput label="หลักฐานรายงานการประชุม" value={evidence} onChange={setEvidence} /><div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => run((record) => recordCouncilDecision(record, { meetingId: record.meeting!.meetingId, meetingDate: record.meeting!.meetingDate, agendaItem: record.meeting!.agendaItem, resolutionNumber: resolution, decision: "rejected", decidedAt: new Date().toISOString(), evidenceReference: evidence, recordedBy: actor }))}>ไม่อนุมัติ</Button><Button onClick={() => run((record) => recordCouncilDecision(record, { meetingId: record.meeting!.meetingId, meetingDate: record.meeting!.meetingDate, agendaItem: record.meeting!.agendaItem, resolutionNumber: resolution, decision: "approved", decidedAt: new Date().toISOString(), evidenceReference: evidence, recordedBy: actor }))}>อนุมัติและออกวุฒิบัตร</Button></div></>}{selected.document && <div className="rounded-lg bg-success-soft p-3 text-sm text-success-on-soft"><p className="font-semibold">{selected.document.id}</p><p className="mt-1 break-all font-mono text-xs">{selected.document.fingerprint}</p></div>}<details><summary className="cursor-pointer text-sm font-medium">ประวัติ {selected.history.length} รายการ</summary><ol className="mt-3 space-y-2">{selected.history.map((entry) => <li key={entry.id} className="rounded-lg bg-muted/40 p-3 text-xs"><p className="font-medium">{certificateHistoryLabel[entry.action] ?? entry.action}</p><p className="mt-1 text-muted-foreground">{new Date(entry.occurredAt).toLocaleString("th-TH")} · {entry.actorName}</p></li>)}</ol></details></CardContent></Card>}</div></PageShell>;
}

function LabeledInput({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) { const id = `certificate-${label}`; return <div><label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label><Input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} /></div>; }
