"use client";

import { useState } from "react";

import { attachmentStorage, type AttachmentStorage } from "@/data/attachments/attachment-store";
import { canViewApplicationFiles } from "@/domain/applications/attachments";
import type { Application, ApplicationActor } from "@/domain/applications/model";
import type { FileValue } from "@/domain/forms/schema";
import { formatFileSize } from "@/roles/shared/features/file-metadata";
import { useApplicationActor } from "@/roles/shared/forms/use-applications";

/** ชื่อไฟล์ + ปุ่มเปิดไฟล์จริง (ตรวจสิทธิ์ตามใบสมัคร) — ใบสมัครเก่าที่ไม่มี ref แสดงเฉพาะชื่อไฟล์ */
export function AttachmentLink({ file, application, reviewActor, published = false, storage = attachmentStorage }: {
  file: FileValue;
  application: Application;
  reviewActor?: ApplicationActor;
  /** ประกาศที่เผยแพร่แล้ว — ทุกคนเปิดได้ */
  published?: boolean;
  storage?: AttachmentStorage;
}) {
  const sessionActor = useApplicationActor();
  const actor = reviewActor ?? sessionActor;
  const [error, setError] = useState("");
  const allowed = published || Boolean(actor && canViewApplicationFiles(actor, application));

  const open = async () => {
    if (!allowed) return;
    setError("");
    try {
      const url = URL.createObjectURL(await storage.get(file.ref!));
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "เปิดไฟล์ไม่ได้");
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
      <span className="break-all">ไฟล์: {file.name} ({formatFileSize(file.size)})</span>
      {file.ref && allowed ? (
        <button type="button" className="min-h-8 text-primary underline" onClick={() => void open()}>เปิดไฟล์</button>
      ) : file.ref ? null : <span>(ไม่มีสำเนาไฟล์ในระบบ)</span>}
      {error ? <span role="alert" className="text-danger">{error}</span> : null}
    </span>
  );
}
