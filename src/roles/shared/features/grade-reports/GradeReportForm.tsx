"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GRADE_CODES, GRADE_REPORT_TERM_LABELS, type CreateGradeReportInput, type GradeCode } from "@/domain/grade-reports";

import { GRADE_CSV_HEADER, parseGradeCsv } from "./grade-csv";

interface DraftRow {
  id: number;
  studentId: string;
  studentName: string;
  grade: GradeCode | "";
}

const emptyRow = { studentId: "", studentName: "", grade: "" } as const;
const selectClassName = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm";

export function GradeReportForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (input: CreateGradeReportInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [rows, setRows] = useState<DraftRow[]>([{ ...emptyRow, id: 0 }]);
  const nextId = useRef(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [importedCount, setImportedCount] = useState<number>();

  function updateRow<K extends "studentId" | "studentName" | "grade">(id: number, key: K, value: DraftRow[K]) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, [key]: value } : row));
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || busy) return;
    setBusy(true);
    setError("");
    setImportedCount(undefined);
    try {
      const imported = parseGradeCsv(await file.text());
      setRows(imported.map((row) => ({ ...row, id: nextId.current++ })));
      setImportedCount(imported.length);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "นำเข้าไฟล์ CSV ไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await onSubmit({
        title: String(form.get("title") ?? ""),
        academicYear: Number(form.get("academicYear")),
        term: form.get("term") === "2" ? 2 : 1,
        rows: rows.map(({ studentId, studentName, grade }) => {
          if (!grade) throw new Error("กรุณาเลือกเกรดให้ครบทุกคน");
          return { studentId, studentName, grade };
        }),
      });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "ส่งรายงานไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="rounded-2xl border border-border bg-card p-5">
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <legend className="mb-4 text-lg font-semibold">สร้างรายงานผลการเรียน</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            ชื่อรายงาน
            <Input name="title" required />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            ปีการศึกษา (พ.ศ.)
            <Input name="academicYear" type="number" min={1} max={9998} placeholder="เช่น 2569" required />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            ภาคเรียน
            <select name="term" className={selectClassName} defaultValue="1">
              <option value="1">ภาคเรียนที่ 1 ({GRADE_REPORT_TERM_LABELS[1]})</option>
              <option value="2">ภาคเรียนที่ 2 ({GRADE_REPORT_TERM_LABELS[2]} ข้ามปี)</option>
            </select>
          </label>
        </div>
        <div className="space-y-2 rounded-xl border border-border p-4">
          <label htmlFor="training-grade-csv" className="text-sm font-medium">นำเข้าผลการเรียนจากไฟล์ CSV</label>
          <p id="training-grade-csv-help" className="text-xs text-muted-foreground">
            ใช้ไฟล์ CSV แบบ UTF-8 ที่มีหัวคอลัมน์ <code>{GRADE_CSV_HEADER}</code> ไฟล์ที่นำเข้าสำเร็จจะแทนที่รายการที่กรอกไว้
          </p>
          <Input id="training-grade-csv" type="file" accept=".csv,text/csv" aria-describedby="training-grade-csv-help" onChange={(event) => void importFile(event)} />
          <a className="text-sm text-primary underline" href={`data:text/csv;charset=utf-8,${encodeURIComponent(`${GRADE_CSV_HEADER}\r\n`)}`} download="grade-report-template.csv">
            ดาวน์โหลดแม่แบบ CSV
          </a>
          {importedCount !== undefined && <p role="status" className="text-sm text-success">นำเข้าแล้ว {importedCount} รายการ กรุณาตรวจสอบก่อนส่ง</p>}
        </div>
        <ol aria-label="รายการผลการเรียน" className="space-y-3">
          {rows.map(({ id, studentId, studentName, grade }, index) => (
            <li key={id} className="rounded-xl border border-border p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-medium">รายการที่ {index + 1}</p>
                {rows.length > 1 && (
                  <Button type="button" variant="ghost" size="sm" aria-label={`ลบรายการที่ ${index + 1}`} onClick={() => setRows((current) => current.filter((row) => row.id !== id))}>
                    ลบ
                  </Button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_2fr_1fr]">
                <label className="grid gap-1 text-sm">
                  รหัสผู้เรียน
                  <Input value={studentId} onChange={(event) => updateRow(id, "studentId", event.target.value)} required />
                </label>
                <label className="grid gap-1 text-sm">
                  ชื่อผู้เข้าอบรม
                  <Input value={studentName} onChange={(event) => updateRow(id, "studentName", event.target.value)} required />
                </label>
                <label className="grid gap-1 text-sm">
                  เกรด
                  <select value={grade} onChange={(event) => updateRow(id, "grade", event.target.value as DraftRow["grade"])} className={selectClassName} required>
                    <option value="">เลือกเกรด</option>
                    {GRADE_CODES.map((code) => <option key={code} value={code}>{code}</option>)}
                  </select>
                </label>
              </div>
            </li>
          ))}
        </ol>
        <Button type="button" variant="outline" onClick={() => {
          const id = nextId.current++;
          setRows((current) => [...current, { ...emptyRow, id }]);
        }}>
          เพิ่มรายการ
        </Button>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">ส่งรายงานให้ประธานวิทยาลัย</Button>
          <Button type="button" variant="outline" onClick={onCancel}>ยกเลิก</Button>
          {busy && <p role="status" className="self-center text-sm text-muted-foreground">กำลังดำเนินการ…</p>}
        </div>
      </fieldset>
    </form>
  );
}
