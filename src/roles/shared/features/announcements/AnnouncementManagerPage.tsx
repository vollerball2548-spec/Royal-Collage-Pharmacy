"use client";

import { useState } from "react";

import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { attachmentStorage } from "@/data/attachments/attachment-store";
import {
  ANNOUNCEMENT_CATEGORIES,
  announcementCategoryLabel,
  type Announcement,
  type AnnouncementAttachment,
  type AnnouncementCategory,
  type CreateAnnouncementInput,
} from "@/domain/announcements";
import { FileUploadField } from "@/roles/shared/components/forms/FileUploadField";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import {
  EmptyState, ErrorState, ForbiddenState, LoadingState, WorkspaceHeader,
} from "@/roles/shared/components/workspace/WorkspacePrimitives";
import type { FileMetadata } from "@/roles/shared/features/file-metadata";

import { useAnnouncementManager } from "./use-announcements";

const dateFormatter = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" });
const PDF_TYPES = ["application/pdf"] as const;

interface FormState {
  title: string;
  category: AnnouncementCategory;
  summary: string;
  body: string;
  publishedAt: string;
  pinned: boolean;
}

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

function emptyForm(): FormState {
  return {
    title: "",
    category: "recruitment",
    summary: "",
    body: "",
    publishedAt: todayInputValue(),
    pinned: false,
  };
}

function formOf(item: Announcement): FormState {
  return {
    title: item.title,
    category: item.category,
    summary: item.summary,
    body: item.body ?? "",
    publishedAt: item.publishedAt.slice(0, 10),
    pinned: Boolean(item.pinned),
  };
}

function metadataOf(attachment?: AnnouncementAttachment): FileMetadata | undefined {
  return attachment
    ? { name: attachment.name, type: attachment.type, size: attachment.size, lastModified: 0 }
    : undefined;
}

export function AnnouncementManagerPage() {
  const { announcements, isReady, error, canManage, createAnnouncement, updateAnnouncement, removeAnnouncement } = useAnnouncementManager();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string>();
  const [attachment, setAttachment] = useState<AnnouncementAttachment>();
  const [file, setFile] = useState<File>();
  const [fileMeta, setFileMeta] = useState<FileMetadata>();
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [feedback, setFeedback] = useState<string>();

  if (!isReady) return <LoadingState label="กำลังโหลดประกาศ" />;
  if (!canManage) return <ForbiddenState description="เฉพาะเจ้าหน้าที่ราชวิทยาลัยส่วนกลางและผู้ดูแลระบบเท่านั้นที่จัดการประกาศได้" />;

  const editing = editingId ? announcements.find((item) => item.id === editingId) : undefined;

  function resetForm() {
    setForm(emptyForm());
    setEditingId(undefined);
    setAttachment(undefined);
    setFile(undefined);
    setFileMeta(undefined);
    setFormError(undefined);
  }

  function startEdit(item: Announcement) {
    setEditingId(item.id);
    setForm(formOf(item));
    setAttachment(item.attachment);
    setFile(undefined);
    setFileMeta(metadataOf(item.attachment));
    setFormError(undefined);
    setFeedback(undefined);
    if (typeof document !== "undefined") {
      document.getElementById("announcement-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFormError(undefined);
    setFeedback(undefined);
    try {
      let nextAttachment = attachment;
      if (file) {
        const ref = await attachmentStorage.put(file);
        nextAttachment = { name: file.name, type: "application/pdf", size: file.size, ref };
      }
      const input: CreateAnnouncementInput = {
        title: form.title,
        category: form.category,
        summary: form.summary,
        body: form.body,
        publishedAt: `${form.publishedAt}T00:00:00.000Z`,
        pinned: form.pinned,
        ...(nextAttachment ? { attachment: nextAttachment } : {}),
      };
      if (editingId) {
        await updateAnnouncement(editingId, input);
        if (editing?.attachment?.ref && editing.attachment.ref !== nextAttachment?.ref) {
          await attachmentStorage.remove(editing.attachment.ref).catch(() => undefined);
        }
        setFeedback("แก้ไขประกาศเรียบร้อยแล้ว");
      } else {
        await createAnnouncement(input);
        setFeedback("เผยแพร่ประกาศใหม่เรียบร้อยแล้ว");
      }
      resetForm();
    } catch (problem) {
      setFormError(problem instanceof Error ? problem.message : "บันทึกประกาศไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: Announcement) {
    setBusy(true);
    setFeedback(undefined);
    try {
      await removeAnnouncement(item.id);
      if (item.attachment?.ref) await attachmentStorage.remove(item.attachment.ref).catch(() => undefined);
      if (editingId === item.id) resetForm();
      setFeedback("ลบประกาศเรียบร้อยแล้ว");
    } catch (problem) {
      setFormError(problem instanceof Error ? problem.message : "ลบประกาศไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell size="wide" bottom="roomy" className="space-y-5">
      <WorkspaceHeader
        eyebrow="ประชาสัมพันธ์"
        title="จัดการข่าวสารและประกาศ"
        description="เพิ่ม แก้ไข ลบ และแนบไฟล์ PDF ประกาศ ข้อมูลจะแสดงบนหน้า Landing Page ของราชวิทยาลัยทันที"
      />
      {error && <ErrorState message={error} />}
      {feedback && <p role="status" className="rounded-xl border border-success-border bg-success-soft px-4 py-3 text-sm text-success-on-soft">{feedback}</p>}

      <Card id="announcement-form">
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{editing ? "แก้ไขประกาศ" : "เพิ่มประกาศใหม่"}</h2>
            {editing && <Button type="button" variant="ghost" size="sm" onClick={resetForm}>ยกเลิกการแก้ไข</Button>}
          </div>

          <form className="space-y-4" onSubmit={(event) => void submit(event)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="announcement-title" className="text-sm font-medium">ชื่อประกาศ</label>
                <Input
                  id="announcement-title"
                  value={form.title}
                  maxLength={200}
                  required
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  placeholder="เช่น ประกาศรายชื่อผู้มีสิทธิ์สอบ รุ่นที่ 4/2569"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="announcement-category" className="text-sm font-medium">หมวดหมู่</label>
                <select
                  id="announcement-category"
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value as AnnouncementCategory })}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {ANNOUNCEMENT_CATEGORIES.map((category) => (
                    <option key={category.id} value={category.id}>{category.label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="announcement-date" className="text-sm font-medium">วันที่เผยแพร่</label>
                <Input
                  id="announcement-date"
                  type="date"
                  value={form.publishedAt}
                  required
                  onChange={(event) => setForm({ ...form, publishedAt: event.target.value })}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="announcement-summary" className="text-sm font-medium">สรุปประกาศ</label>
                <Textarea
                  id="announcement-summary"
                  value={form.summary}
                  maxLength={600}
                  required
                  rows={3}
                  onChange={(event) => setForm({ ...form, summary: event.target.value })}
                  placeholder="ข้อความสั้นที่แสดงบนหน้า Landing Page"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="announcement-body" className="text-sm font-medium">รายละเอียดเพิ่มเติม (ไม่บังคับ)</label>
                <Textarea
                  id="announcement-body"
                  value={form.body}
                  maxLength={5000}
                  rows={4}
                  onChange={(event) => setForm({ ...form, body: event.target.value })}
                  placeholder="รายละเอียดฉบับเต็มหรือขั้นตอนการดำเนินการ"
                />
              </div>
            </div>

            <FileUploadField
              label="ไฟล์ PDF ประกาศ"
              description="แนบไฟล์ PDF เพื่อให้ผู้สนใจดาวน์โหลดจากหน้า Landing Page (สูงสุด 5 MB)"
              value={fileMeta}
              acceptedTypes={PDF_TYPES}
              onChange={(meta) => {
                setFileMeta(meta);
                if (!meta) {
                  setFile(undefined);
                  setAttachment(undefined);
                }
              }}
              onFile={(next) => setFile(next)}
            />

            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(event) => setForm({ ...form, pinned: event.target.checked })}
                className="size-4 accent-primary"
              />
              ปักหมุดประกาศนี้ไว้ด้านบนหน้า Landing Page
            </label>

            {formError && <p role="alert" className="rounded-xl border border-danger-border bg-danger-soft px-3 py-2 text-sm text-danger">{formError}</p>}

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>{busy ? "กำลังบันทึก..." : editing ? "บันทึกการแก้ไข" : "เผยแพร่ประกาศ"}</Button>
              {editing && <Button type="button" variant="outline" disabled={busy} onClick={resetForm}>ยกเลิก</Button>}
            </div>
          </form>
        </CardContent>
      </Card>

      <section className="space-y-3" aria-label="รายการประกาศทั้งหมด">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">รายการประกาศ</h2>
          <span className="text-sm text-muted-foreground">{announcements.length} รายการ</span>
        </div>
        {!announcements.length ? (
          <EmptyState title="ยังไม่มีประกาศ" description="เพิ่มประกาศแรกเพื่อแสดงบนหน้า Landing Page" />
        ) : (
          <ul className="space-y-3">
            {announcements.map((item) => (
              <li key={item.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{announcementCategoryLabel(item.category)}</Badge>
                      {item.pinned && <Badge variant="warning">ปักหมุด</Badge>}
                      <time dateTime={item.publishedAt} className="text-xs text-muted-foreground">{dateFormatter.format(new Date(item.publishedAt))}</time>
                    </div>
                    <h3 className="break-words font-semibold">{item.title}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">{item.summary}</p>
                    {item.attachment && (
                      <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <span aria-hidden="true" className="material-symbols-outlined text-base text-danger">picture_as_pdf</span>
                        {item.attachment.name}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => startEdit(item)}>แก้ไข</Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button type="button" variant="outline" size="sm" disabled={busy} className="text-danger">ลบ</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>ยืนยันการลบประกาศ</AlertDialogTitle>
                          <AlertDialogDescription>ประกาศนี้จะหายจากหน้า Landing Page ทันที และไม่สามารถกู้คืนได้</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel asChild><Button type="button" variant="outline">ยกเลิก</Button></AlertDialogCancel>
                          <AlertDialogAction asChild><Button type="button" className="bg-danger text-destructive-foreground hover:bg-danger/90" onClick={() => void remove(item)}>ลบประกาศ</Button></AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageShell>
  );
}
