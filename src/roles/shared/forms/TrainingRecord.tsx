"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Application, ApplicationActor, TermReport } from "@/domain/applications/model";
import { actionLabel, canActOn, canRecordAssessment, certifyTermReport, paidTerms, recordAssessment, submitTermReport } from "@/domain/applications/workflow";
import { COURSE_GRADES, trainingPlanFor, type CourseType } from "@/domain/training/plan";

const COURSE_TYPE_LABEL: Readonly<Record<CourseType, string>> = { C: "C นับหน่วยกิต", A: "A ไม่นับหน่วยกิตสะสม", N: "N ไม่มีหน่วยกิต" };
const GRADE_LABEL: Readonly<Record<string, string>> = { S: "S (ร้อยละ 70 ขึ้นไป)", U: "U (ต่ำกว่าร้อยละ 70)", IP: "IP (อยู่ระหว่างการศึกษา)" };
const EMPTY_COURSE: TermReport["courses"][number] = { title: "", type: "C", grade: "S" };
const selectClass = "h-10 rounded-xl border border-input bg-background px-3 text-sm";

/** ผลประจำภาคและการสอบรายชั้นปี — ผู้สมัครอ่านอย่างเดียว · เจ้าหน้าที่ส่ง act มาเพื่อบันทึก */
export function TrainingRecord({ application, actor, act }: {
  application: Application;
  actor: ApplicationActor;
  act?: (label: string, work: (application: Application) => Application) => Promise<void>;
}) {
  const plan = trainingPlanFor(application);
  const reports = application.termReports ?? [];
  const pending = reports.at(-1)?.certifiedAt ? undefined : reports.at(-1);
  const [courses, setCourses] = useState<TermReport["courses"]>(pending?.courses ?? [EMPTY_COURSE]);
  if (!plan) return null;
  const now = () => new Date().toISOString();
  const update = (index: number, patch: Partial<TermReport["courses"][number]>) => setCourses(courses.map((course, at) => (at === index ? { ...course, ...patch } : course)));

  return (
    <section aria-label="ผลการฝึกอบรม" className="space-y-3 rounded-xl border border-border p-4 text-sm">
      <p className="font-semibold">ผลการฝึกอบรมประจำภาค ({reports.filter((report) => report.certifiedAt).length}/{plan.terms} ภาค · ชำระแล้ว {paidTerms(application)} ภาค)</p>
      <ol className="space-y-1">
        {reports.map((report, index) => (
          <li key={report.submittedAt}>
            <span className="font-medium">ภาคที่ {index + 1}</span> — {report.courses.map((course) => `${course.title} (${course.type}) ${course.grade}`).join(" · ")}
            <span className={report.certifiedAt ? "text-success" : "text-muted-foreground"}> · {report.certifiedAt ? "วิทยาลัยรับรองแล้ว" : "รอวิทยาลัยรับรอง"}</span>
          </li>
        ))}
        {reports.length === 0 ? <li className="text-muted-foreground">ยังไม่มีผลประจำภาค</li> : null}
      </ol>
      {act && canActOn(actor, application, "certify_term") ? <Button size="sm" onClick={() => void act(actionLabel.certify_term, (app) => certifyTermReport(app, actor, now()))}>{actionLabel.certify_term}</Button> : null}

      {act && canActOn(actor, application, "submit_term") ? (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="font-medium">{pending ? `แก้ไขผลภาคที่ ${reports.length}` : `ส่งผลภาคที่ ${reports.length + 1}`}</p>
          {courses.map((course, index) => (
            <div key={index} className="flex flex-wrap gap-2">
              <Input aria-label={`ชื่อรายวิชาที่ ${index + 1}`} placeholder="ชื่อรายวิชา" className="min-w-48 flex-1" value={course.title} onChange={(event) => update(index, { title: event.target.value })} />
              <select aria-label={`ประเภทรายวิชาที่ ${index + 1}`} className={selectClass} value={course.type} onChange={(event) => { const type = event.target.value as CourseType; update(index, { type, grade: COURSE_GRADES[type][0] }); }}>
                {(Object.keys(COURSE_GRADES) as CourseType[]).map((type) => <option key={type} value={type}>{COURSE_TYPE_LABEL[type]}</option>)}
              </select>
              <select aria-label={`ผลรายวิชาที่ ${index + 1}`} className={selectClass} value={course.grade} onChange={(event) => update(index, { grade: event.target.value })}>
                {COURSE_GRADES[course.type].map((grade) => <option key={grade} value={grade}>{GRADE_LABEL[grade] ?? grade}</option>)}
              </select>
              {courses.length > 1 ? <Button size="sm" variant="outline" onClick={() => setCourses(courses.filter((_, at) => at !== index))}>ลบ</Button> : null}
            </div>
          ))}
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setCourses([...courses, EMPTY_COURSE])}>เพิ่มรายวิชา</Button>
            <Button size="sm" onClick={() => void act(actionLabel.submit_term, (app) => submitTermReport(app, courses, actor, now()))}>{actionLabel.submit_term}</Button>
          </div>
        </div>
      ) : null}

      <p className="border-t border-border pt-3 font-semibold">การสอบประเมิน</p>
      <ul className="space-y-2">
        {plan.exams.map((exam) => {
          const result = application.assessments?.[exam.id];
          return (
            <li key={exam.id} className="flex flex-wrap items-center gap-2">
              <span>ปี {exam.year} · {exam.label}</span>
              <span className={result?.decision === "passed" ? "text-success" : result ? "text-danger" : "text-muted-foreground"}>{result ? (result.decision === "passed" ? "ผ่าน" : "ไม่ผ่าน") : "ยังไม่มีผล"}</span>
              {act && canRecordAssessment(actor, application, exam) ? (["passed", "failed"] as const).map((decision) => (
                <Button key={decision} size="sm" variant="outline" aria-label={`${exam.label}: ${decision === "passed" ? "ผ่าน" : "ไม่ผ่าน"}`} onClick={() => void act(`${actionLabel.record_assessment}: ${exam.label}`, (app) => recordAssessment(app, exam.id, decision, actor, now()))}>{decision === "passed" ? "ผ่าน" : "ไม่ผ่าน"}</Button>
              )) : null}
            </li>
          );
        })}
      </ul>
      {Object.entries(plan.certificates).filter(([year]) => plan.exams.filter((exam) => exam.year === Number(year)).every((exam) => application.assessments?.[exam.id]?.decision === "passed"))
        .map(([year, title]) => <p key={year} className="text-success">ผ่านการสอบชั้นปีที่ {year} — มีสิทธิ์ได้รับประกาศนียบัตร {title}</p>)}
    </section>
  );
}
