"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { attachmentStorage } from "@/data/attachments/attachment-store";
import type { Application } from "@/domain/applications/model";
import { allFields, checkedEvidenceItems, isQualificationAnswer, isVisible } from "@/domain/forms/evaluate";
import type { FileValue, FormAnswers, FormTemplate } from "@/domain/forms/schema";
import { Panel, SectionTitle } from "./StudentUI";

export function ApplicationRevisionPanel({ application, template, onSubmit, busy, onDirty }: {
  application: Application;
  template: FormTemplate;
  onSubmit: (answers: FormAnswers) => void;
  busy: boolean;
  onDirty: (dirty: boolean) => void;
}) {
  const [replacements, setReplacements] = useState<Record<string, FileValue>>({});
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const flagged = application.documents.filter(({ status }) => status === "needs_revision" || status === "rejected");
  const documentList = flagged.length ? flagged : application.documents;
  const note = application.history
    .filter(({ action }) => action === "request_revision" || action === "return_to_staff")
    .at(-1)?.note;
  const fields = allFields(template).filter((field) => isVisible(field, application.answers, application.context));
  function target(id: string) {
    for (const field of fields) {
      if (field.type === "file" && field.documentId === id) return { id: field.id, accept: field.accept };
      if (field.type === "qualifications" && id.startsWith("qual:")) {
        const nodeId = id.slice(5);
        if (checkedEvidenceItems(field, application.answers[field.id]).some(({ node }) => node.id === nodeId)) {
          return { id: field.id, nodeId, accept: "pdf" as const };
        }
      }
    }
    return undefined;
  }
  async function upload(id: string, file: File, accept?: "pdf" | "image") {
    setError("");
    setUploading(true);
    try {
      if (accept === "pdf" && file.type !== "application/pdf") throw new Error("กรุณาเลือกไฟล์ PDF");
      if (accept === "image" && !["image/jpeg", "image/png"].includes(file.type)) throw new Error("กรุณาเลือกไฟล์ JPG หรือ PNG");
      const ref = await attachmentStorage.put(file);
      setReplacements((current) => ({ ...current, [id]: { ref, name: file.name, size: file.size, type: file.type, uploadedAt: new Date().toISOString() } }));
      onDirty(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "อัปโหลดเอกสารไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  }
  function submit() {
    const answers = { ...application.answers };
    for (const [id, file] of Object.entries(replacements)) {
      const field = target(id);
      if (!field) continue;
      if ("nodeId" in field && field.nodeId) {
        const previous = answers[field.id];
        answers[field.id] = { ...(isQualificationAnswer(previous) ? previous : {}), [field.nodeId]: { file } };
      } else {
        answers[field.id] = file;
      }
    }
    onSubmit(answers);
  }
  const ready = flagged.length ? flagged.every(({ documentId }) => Boolean(replacements[documentId])) : Object.keys(replacements).length > 0;
  return (
    <Panel>
      <SectionTitle icon="edit_document" title="รอแก้ไขเอกสาร" subtitle="อ่านหมายเหตุของเจ้าหน้าที่ อัปโหลดไฟล์ใหม่ แล้วส่งกลับให้เจ้าหน้าที่ตรวจสอบ ไม่ต้องชำระเงินซ้ำ" />
      {note ? <p className="mb-4 whitespace-pre-wrap text-sm"><strong>หมายเหตุจากเจ้าหน้าที่:</strong> {note}</p> : null}
      {!flagged.length && documentList.length ? <p className="mb-4 text-sm">เจ้าหน้าที่ไม่ได้ระบุเอกสารรายชิ้น กรุณาเลือกอัปโหลดไฟล์ตามหมายเหตุข้างต้น</p> : null}
      {(!documentList.length || documentList.some(({ documentId }) => !target(documentId))) ? <p className="mb-4 text-sm text-muted-foreground">หากไม่พบช่องสำหรับแนบเอกสารที่ต้องแก้ไข กรุณาติดต่อเจ้าหน้าที่</p> : null}
      <ul className="space-y-3">
        {documentList.map((item) => {
          const field = target(item.documentId);
          const accept = field?.accept;
          return (
            <li key={item.documentId} className="space-y-2 rounded-xl border border-border p-4 text-sm">
              <p className="font-semibold">{item.label}</p>
              {item.note ? <p className="whitespace-pre-wrap">{item.note}</p> : null}
              {item.file ? <p className="text-muted-foreground">ไฟล์เดิม: {item.file.name}</p> : null}
              {field ? <label className="block">
                <span className="mb-1 block">อัปโหลดไฟล์ใหม่: {item.label}</span>
                <input type="file" disabled={busy || uploading} accept={accept === "pdf" ? "application/pdf" : accept === "image" ? "image/jpeg,image/png" : "application/pdf,image/jpeg,image/png"}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    if (file) void upload(item.documentId, file, accept);
                  }} />
              </label> : null}
              {replacements[item.documentId] ? <p role="status">พร้อมส่ง: {replacements[item.documentId].name}</p> : null}
            </li>
          );
        })}
      </ul>
      {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
      <Button className="mt-5 min-h-11" disabled={!ready || busy || uploading} onClick={submit}>ส่งเอกสารเพื่อตรวจสอบอีกครั้ง</Button>
    </Panel>
  );
}
