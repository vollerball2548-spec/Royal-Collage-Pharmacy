"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { WorkflowStateTimeline, type WorkflowStateStep } from "@/roles/shared/components/workspace/WorkflowStateTimeline";
import { EmptyState, ForbiddenState, LoadingState } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { formatCollegeCourseCode } from "@/roles/shared/data/college-directory";
import { programCoursesForTerm } from "@/domain/training/plan";
import { registrationStatusMeta } from "@/roles/shared/features/registration/workflow";
import { COURSE_SCHEDULE_DETAILS } from "@/roles/shared/features/academic/course-schedule";
import { getRegistrationWindowStatus } from "@/roles/shared/features/registration/registration-window";
import { invoiceCoversRegistration, normalizeAcademicTerm, TERM_REGISTRATION_FEE, termRegistrationProgram } from "@/roles/shared/features/registration/term-registration";
import { useApplications } from "@/roles/shared/forms/use-applications";
import {
  canPayRegistration,
  courseCategoryMeta,
  findDuplicateRegistration,
  isScheduleVisible,
  portalStageMeta,
  resolveCourseCategory,
  resolveRegistrationStage,
  type CourseCategory,
} from "@/roles/shared/features/registration/student-portal";
import {
  buildOpenRegistrationCourses,
  filterOpenRegistrationCourses,
  type OpenRegistrationCourse,
} from "@/roles/member/features/registration/open-registration-catalog";
import { useStudentPortal } from "@/roles/member/features/portal/use-student-portal";

const filterSelectClassName = "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";
const CATEGORY_ORDER: readonly CourseCategory[] = ["required", "elective", "practice"];
const termFeeLabel = `฿${TERM_REGISTRATION_FEE.toLocaleString("en-US")}`;

function courseCategory(course: OpenRegistrationCourse): CourseCategory {
  return resolveCourseCategory({
    classification: course.definition.classification,
    scheduleMode: COURSE_SCHEDULE_DETAILS[course.offering.id]?.mode,
  });
}

export default function CourseRegistrationPage() {
  const portal = useStudentPortal();
  const { db, actor, registrations, invoices, payments, subjectResults } = portal;
  const { applications, isReady: applicationsReady } = useApplications();
  const program = actor ? termRegistrationProgram(applications, actor.userId) : undefined;
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [cartInitialized, setCartInitialized] = useState(false);
  const [cart, setCart] = useState<Set<string>>(new Set());
  const [expandedOfferingId, setExpandedOfferingId] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState<{ term: string; registrationIds: string[]; skipped: string[] } | null>(null);
  const [syllabusPreviewCourse, setSyllabusPreviewCourse] = useState<OpenRegistrationCourse | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const reviewTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const registrationWindow = getRegistrationWindowStatus({
    enabled: db.settings.registrationOpen,
    opensAt: db.settings.registrationOpensAt,
    closesAt: db.settings.registrationClosesAt,
    now,
  });
  const openCourses = useMemo(
    () => buildOpenRegistrationCourses(db.courseOfferings, db.academicInstitutions)
      .filter((course) => normalizeAcademicTerm(course.offering.term) !== null),
    [db.academicInstitutions, db.courseOfferings],
  );
  const termOptions = useMemo(() => [...new Set(openCourses.map((course) => normalizeAcademicTerm(course.offering.term)!))]
    .sort((left, right) => left.localeCompare(right, "th", { numeric: true })), [openCourses]);

  const passedCodes = useMemo(() => new Set(subjectResults.flatMap((result) => {
    if (result.currentValue !== "S" || (result.status !== "published" && result.status !== "revised")) return [];
    const offering = db.courseOfferings.find((item) => item.id === result.courseOfferingId);
    return offering ? [offering.courseCode] : [];
  })), [db.courseOfferings, subjectResults]);

  const courseState = (course: OpenRegistrationCourse) => {
    const existing = findDuplicateRegistration(registrations, {
      studentId: portal.studentId,
      courseCode: course.offering.courseCode,
      term: course.offering.term,
    });
    if (existing && existing.status !== "withdrawn" && existing.status !== "rejected") {
      const invoice = invoices.find((item) => invoiceCoversRegistration(item, existing.id));
      const payment = invoice ? payments.find((item) => item.invoiceId === invoice.id) : undefined;
      return {
        kind: "existing" as const,
        registrationId: existing.id,
        canDrop: registrationWindow.canRegister && (["approved", "awaiting_payment", "enrolled"] as const).some((status) => status === existing.status),
        stage: resolveRegistrationStage(existing, { invoiceStatus: invoice?.status, paymentStatus: payment?.status }),
        canPay: canPayRegistration(existing, invoice?.status),
        canViewSchedule: isScheduleVisible(existing, invoice?.status),
      };
    }
    if (passedCodes.has(course.offering.courseCode)) return { kind: "passed" as const };
    return { kind: "available" as const };
  };
  const termOf = (course: OpenRegistrationCourse) => normalizeAcademicTerm(course.offering.term);
  // วิชาตามหลักสูตรของภาคที่ยังไม่ได้ลง — ระบบเลือกให้ตั้งต้น นิสิตถอนออกหรือค้นหาเพิ่มเองได้
  const planSelection = (forTerm: string) => (program ? openCourses.filter((course) => termOf(course) === forTerm
    && programCoursesForTerm(program, forTerm).includes(course.offering.courseCode) && courseState(course).kind === "available") : []);
  if (!cartInitialized && program && portal.isReady && openCourses.length > 0) {
    setCartInitialized(true);
    const firstTerm = termOptions.find((option) => planSelection(option).length > 0) ?? termOptions[0] ?? "";
    setTerm(firstTerm);
    setCart(new Set(planSelection(firstTerm).map((course) => course.offering.id)));
  }
  const changeTerm = (next: string) => {
    setTerm(next);
    setSubmitted(null);
    setCart(new Set(planSelection(next).map((course) => course.offering.id)));
  };
  const planCodes = program && term ? programCoursesForTerm(program, term) : [];
  const coursesInTerm = openCourses.filter((course) => termOf(course) === term);
  const displayedCourses = query.trim()
    ? filterOpenRegistrationCourses(coursesInTerm, { query })
    : coursesInTerm.filter((course) => planCodes.includes(course.offering.courseCode) || cart.has(course.offering.id) || courseState(course).kind === "existing");
  const termHasInvoice = invoices.some((invoice) => invoice.term === term && invoice.status !== "cancelled");
  const history = registrations
    .filter((registration) => registration.studentId === portal.studentId)
    .sort((left, right) => right.term.localeCompare(left.term, "th", { numeric: true }) || left.courseCode.localeCompare(right.courseCode));
  const handleDrop = (registrationId: string, code: string) => {
    if (!actor) return;
    try {
      db.dropStudentTermCourse(actor, registrationId);
      toast.success(`ถอนรายวิชา ${code} แล้ว`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "ถอนรายวิชาไม่สำเร็จ");
    }
  };

  const cartCourses = openCourses.filter((course) => cart.has(course.offering.id));
  const cartTerms = new Set(cartCourses.map((course) => normalizeAcademicTerm(course.offering.term)));
  const [cartTerm] = cartTerms;
  const cartCredits = cartCourses.reduce((sum, course) => sum + course.definition.credits, 0);
  const canSubmit = registrationWindow.canRegister && cartTerms.size === 1;
  const submittedCount = submitted?.registrationIds.length ?? 0;
  const submissionPaid = Boolean(submittedCount && submitted?.registrationIds.every((id) => (
    invoices.some((invoice) => invoice.status === "paid" && invoiceCoversRegistration(invoice, id))
  )));
  const submissionStatus = submissionPaid
    ? "ชำระเงินแล้ว รายวิชาแสดงในตารางเรียน"
    : "รอชำระเงิน — ชำระได้ที่เมนูการเงิน";
  const submissionLink = submissionPaid
    ? { href: "/member/schedule", label: "ดูตารางเรียน" }
    : { href: "/member/finance", label: "ไปที่การเงิน" };

  const steps: WorkflowStateStep[] = [
    { id: "program", label: "หลักสูตร", description: program?.offeringTitle ?? "ยังไม่มีหลักสูตร", state: program ? "completed" : "waiting" },
    { id: "term", label: "ปีการศึกษา / ภาคเรียน", description: cartTerm ?? submitted?.term ?? "ยังไม่เลือกรายวิชาในภาคเรียน", state: cartTerm || submitted ? "completed" : "waiting" },
    { id: "courses", label: "เลือกรายวิชา", description: `${cart.size} รายวิชา`, state: cart.size > 0 || submitted ? "completed" : "waiting" },
    { id: "review", label: "ตรวจสอบรายการ", description: submitted ? "ตรวจสอบแล้ว" : "รอตรวจสอบ", state: submitted ? "completed" : "waiting" },
    { id: "submit", label: "ยืนยันลงทะเบียน", description: submittedCount ? submissionStatus : "ยังไม่ยืนยัน", state: submittedCount ? "completed" : "waiting" },
  ];
  const currentStepId = submitted ? "submit" : reviewOpen ? "review" : steps.find((step) => step.state !== "completed")?.id;
  const progressSteps = steps.map((step) => ({ ...step, current: step.id === currentStepId }));

  const toggleCart = (course: OpenRegistrationCourse) => {
    setSubmitted(null);
    setCart((previous) => {
      const next = new Set(previous);
      if (next.has(course.offering.id)) {
        next.delete(course.offering.id);
        return next;
      }
      const term = normalizeAcademicTerm(course.offering.term);
      const selectedCourses = openCourses.filter((item) => next.has(item.offering.id));
      if (selectedCourses.some((item) => normalizeAcademicTerm(item.offering.term) !== term)) return previous;
      // ภาคเรียนเดียวกันเลือกวิชาเดียวกันได้เพียง 1 รายการ
      for (const other of selectedCourses) {
        if (other.offering.courseCode === course.offering.courseCode) next.delete(other.offering.id);
      }
      next.add(course.offering.id);
      return next;
    });
  };

  const handleSubmit = () => {
    if (!actor || !cartTerm || !canSubmit || isSubmitting) return;
    setSubmitError("");
    setIsSubmitting(true);
    try {
      const result = db.submitStudentTermRegistration(actor, cartCourses.map((course) => ({
        studentId: actor.userId,
        studentName: actor.displayName,
        courseId: course.definition.id,
        courseCode: course.offering.courseCode,
        courseTitle: course.offering.courseTitle,
        credits: course.offering.credits,
        term: course.offering.term,
        courseOfferingId: course.offering.id,
        institutionId: course.offering.institutionId,
      })));
      setSubmitted({ term: cartTerm, registrationIds: result.created.map((registration) => registration.id), skipped: result.skippedDuplicates });
      setCart(new Set());
      if (result.created.length > 0) {
        toast.success(`ส่งรายการลงทะเบียน ${result.created.length} รายวิชาแล้ว`, { description: "ชำระค่าลงทะเบียนได้ที่เมนูการเงิน" });
      } else {
        toast.warning("ไม่มีรายวิชาใหม่ถูกส่ง", { description: "รายวิชาที่เลือกลงทะเบียนในภาคเรียนนี้แล้ว" });
      }
    } catch (error) {
      setSubmitError(error instanceof Error && error.message === "ยังไม่เปิดรับลงทะเบียนในขณะนี้"
        ? "ขณะนี้ไม่อยู่ในช่วงเวลาลงทะเบียน"
        : error instanceof Error ? error.message : "ส่งรายการลงทะเบียนไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!portal.isReady || !applicationsReady) {
    return <PageShell className="py-10"><LoadingState label="กำลังโหลดข้อมูลการลงทะเบียน" /></PageShell>;
  }
  if (!portal.isStudent) {
    return <PageShell className="py-10"><ForbiddenState description="หน้าลงทะเบียนเรียนใช้ได้เฉพาะผู้เรียนที่เข้าสู่ระบบ" /></PageShell>;
  }
  if (!program) {
    return (
      <PageShell className="space-y-4 py-10">
        <EmptyState icon="how_to_reg" title="ยังลงทะเบียนรายภาคไม่ได้" description="ลงทะเบียนรายภาคได้หลังสอบคัดเลือกผ่านและยืนยันเข้ารับการฝึกอบรมหลักสูตร ป.ชั้นสูง (1 ปี) หรือวุฒิบัตร (4 ปี) แล้ว · หลักสูตรระยะสั้นชำระค่าลงทะเบียนที่สถาบันโดยตรง" />
        <div className="text-center"><Button asChild><Link href="/member/applications">ไปที่ใบสมัครของฉัน</Link></Button></div>
      </PageShell>
    );
  }

  const grouped = CATEGORY_ORDER.map((category) => ({
    category,
    courses: displayedCourses.filter((course) => courseCategory(course) === category),
  })).filter((group) => group.courses.length > 0);

  return (
    <PageShell size="wide" bottom="roomy" className="space-y-5">
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="material-symbols-outlined text-xl text-primary">schedule</span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-sm font-semibold">ช่วงเวลาลงทะเบียนรายเทอม</h2>
                  <Badge variant={registrationWindow.tone}>{registrationWindow.label}</Badge>
                </div>
                <p role="timer" aria-live="off" className="mt-0.5 text-xs tabular-nums text-muted-foreground">{registrationWindow.detail}</p>
              </div>
            </div>
            <Button asChild variant="outline" className="min-h-11 sm:min-h-9">
              <Link href="/member/registration"><span aria-hidden="true" className="material-symbols-outlined text-lg">how_to_reg</span>สถานะการลงทะเบียน</Link>
            </Button>
          </div>
          <WorkflowStateTimeline steps={progressSteps} label="ขั้นตอนการลงทะเบียนเรียน" />
          <p className="text-xs text-muted-foreground">
            ค่าลงทะเบียนภาคเรียนที่ 1 และ 2 ภาคเรียนละ {termFeeLabel} ชำระได้ทันทีหลังยืนยัน และรายวิชาจะแสดงในตารางเรียนเมื่อยืนยันการชำระเงินแล้ว
            {" "}หลักสูตรระยะสั้นไม่ต้องลงทะเบียนรายภาค สมัครได้ที่ <Link href="/member/apply/training" className="font-medium text-primary underline-offset-4 hover:underline">หลักสูตรระยะสั้น (CPE / Credit Bank)</Link>
          </p>
        </CardContent>
      </Card>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="open-courses-heading" className="min-w-0 space-y-4">
          <div>
            <h2 id="open-courses-heading" className="font-heading text-xl font-semibold text-foreground sm:text-2xl">{query.trim() ? "ผลการค้นหารายวิชา" : `รายวิชาตามหลักสูตร ภาคเรียน ${term || "-"}`}</h2>
            <p className="mt-1 text-sm text-muted-foreground">ระบบเลือกรายวิชาตามหลักสูตรของภาคเรียนให้แล้ว ถอนออกได้ หรือค้นหาด้วยรหัส/ชื่อรายวิชาเพื่อเพิ่ม (ช่วงเพิ่ม-ถอน)</p>
          </div>

          <Card>
            <CardContent className="p-5">
              <form role="search" onSubmit={(event) => event.preventDefault()} className="grid gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
                <div><label htmlFor="course-term" className="mb-1.5 block text-sm font-medium">ภาคเรียน</label><select id="course-term" value={term} onChange={(event) => changeTerm(event.target.value)} className={filterSelectClassName}>{termOptions.map((option) => <option key={option} value={option}>ภาคเรียน {option}</option>)}</select></div>
                <div>
                  <label htmlFor="course-search" className="mb-1.5 block text-sm font-medium">ค้นหาเพื่อเพิ่มรายวิชา</label>
                  <Input id="course-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="พิมพ์รหัสหรือชื่อรายวิชา เช่น 304 หรือ ความปลอดภัย" className="h-11 rounded-xl text-sm" />
                </div>
              </form>
              <div className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{query.trim() ? "พบ" : "รายวิชาตามหลักสูตร"} <strong className="font-semibold tabular-nums text-foreground">{displayedCourses.length}</strong> รายวิชา{query.trim() ? `ที่เปิดสอนในภาคเรียน ${term}` : ""}</p>
                {query.trim() ? <Button type="button" variant="ghost" className="min-h-11" onClick={() => setQuery("")}><span aria-hidden="true" className="material-symbols-outlined text-lg">close</span>กลับไปรายวิชาตามหลักสูตร</Button> : null}
              </div>
            </CardContent>
          </Card>

          {grouped.length === 0 ? (
            <EmptyState icon="search_off" title={query.trim() ? "ไม่พบรายวิชาที่ค้นหา" : "ภาคเรียนนี้ยังไม่มีรายวิชาตามหลักสูตรที่เปิดสอน"} description={query.trim() ? "ลองพิมพ์รหัสหรือชื่อรายวิชาอื่น หรือเปลี่ยนภาคเรียน" : "ค้นหาด้วยรหัสหรือชื่อรายวิชาเพื่อเพิ่มรายวิชาอื่น"} />
          ) : grouped.map((group) => (
            <section key={group.category} aria-labelledby={`category-${group.category}`} className="space-y-3">
              <h3 id={`category-${group.category}`} className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Badge variant={courseCategoryMeta[group.category].variant}>{courseCategoryMeta[group.category].label}</Badge>
                <span className="text-muted-foreground">{group.courses.length} รายวิชา</span>
              </h3>
              {group.courses.map((course) => {
                const state = courseState(course);
                const inCart = cart.has(course.offering.id);
                const outsideCartTerm = Boolean(cartTerm && cartTerm !== normalizeAcademicTerm(course.offering.term));
                const isExpanded = expandedOfferingId === course.offering.id;
                const detailsId = `course-details-${course.offering.id}`;
                const code = formatCollegeCourseCode(course.definition.code, course.definition.collegeCode);
                return (
                  <article key={course.offering.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-app-card">
                    <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-primary">{code}</span>
                          <Badge variant="outline">{course.definition.collegeCode}</Badge>
                          {state.kind === "existing" ? <Badge variant={portalStageMeta[state.stage].variant}>{portalStageMeta[state.stage].label}</Badge> : null}
                          {state.kind === "passed" ? <Badge variant="success">ผ่านแล้ว</Badge> : null}
                          {inCart ? <Badge variant="brand">อยู่ในรายการลงทะเบียน</Badge> : null}
                        </div>
                        <h4 className="mt-2 text-base font-semibold leading-6 text-foreground">{course.definition.titleTh}</h4>
                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                          <span>ภาคเรียน {course.offering.term}</span>
                          <span>{course.universityName}</span>
                          <span>{course.definition.credits} หน่วยกิต</span>
                          <span>{course.schedule}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        <Button variant="ghost" className="min-h-11" aria-expanded={isExpanded} aria-controls={detailsId} onClick={() => setExpandedOfferingId(isExpanded ? null : course.offering.id)}>
                          {isExpanded ? "ซ่อนรายละเอียด" : "ดูรายละเอียด"}
                          <span aria-hidden="true" className="material-symbols-outlined text-lg">{isExpanded ? "expand_less" : "expand_more"}</span>
                        </Button>
                        {state.kind === "available" ? (
                          <Button
                            className="min-h-11"
                            variant={inCart ? "outline" : "default"}
                            disabled={!inCart && (!registrationWindow.canRegister || outsideCartTerm)}
                            aria-label={`${inCart ? "ถอนออกจากรายการ" : "เพิ่มรายวิชา"} ${code}`}
                            onClick={() => toggleCart(course)}
                          >
                            {inCart ? "ถอนออก" : "เพิ่ม"}
                          </Button>
                        ) : state.kind === "existing" && state.canDrop ? (
                          <>
                            {state.canViewSchedule ? <Button asChild variant="outline" className="min-h-11"><Link href="/member/schedule">ดูตารางเรียน</Link></Button>
                              : state.canPay ? <Button asChild variant="outline" className="min-h-11"><Link href="/member/finance">ไปที่การเงิน</Link></Button> : null}
                            <Button variant="outline" className="min-h-11" aria-label={`ถอนรายวิชา ${code}`} onClick={() => handleDrop(state.registrationId, code)}>ถอนรายวิชา</Button>
                          </>
                        ) : state.kind === "existing" && state.canViewSchedule ? (
                          <Button asChild variant="outline" className="min-h-11"><Link href="/member/schedule">ดูตารางเรียน</Link></Button>
                        ) : state.kind === "existing" && state.canPay ? (
                          <Button asChild variant="outline" className="min-h-11"><Link href="/member/finance">ไปที่การเงิน</Link></Button>
                        ) : (
                          <Button asChild variant="outline" className="min-h-11"><Link href="/member/registration">ดูสถานะ</Link></Button>
                        )}
                      </div>
                    </div>
                    {isExpanded ? (
                      <div id={detailsId} className="border-t border-border bg-surface-container-low p-4">
                        <p className="mb-3 text-xs leading-5 text-muted-foreground">{course.definition.titleEn}</p>
                        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                          <div><dt className="text-xs text-muted-foreground">ประเภทวิชา</dt><dd className="mt-0.5 font-medium">{courseCategoryMeta[courseCategory(course)].label}</dd></div>
                          <div><dt className="text-xs text-muted-foreground">ปี / ภาคการศึกษา</dt><dd className="mt-0.5 font-medium">{course.academicYear} / {course.term}</dd></div>
                          <div><dt className="text-xs text-muted-foreground">สถานที่เรียน</dt><dd className="mt-0.5 font-medium">{course.room}</dd></div>
                          <div><dt className="text-xs text-muted-foreground">หน่วยงานผู้ดูแล</dt><dd className="mt-0.5 font-medium">{course.universityName}</dd></div>
                        </dl>
                        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                          <div className="w-full max-w-xl">
                            <div className="flex justify-between gap-3 text-xs"><span>จำนวนรับ {course.definition.capacity} คน</span><span>ลงทะเบียนแล้ว {course.definition.enrolled} คน</span></div>
                            <Progress value={course.definition.enrolled} max={course.definition.capacity} tone={course.definition.enrolled >= course.definition.capacity ? "warning" : "brand"} className="mt-2" aria-label={`ลงทะเบียนแล้ว ${course.definition.enrolled} จาก ${course.definition.capacity} คน วิชา ${code}`} />
                          </div>
                          {course.syllabus ? (
                            <Button type="button" variant="outline" className="min-h-11 shrink-0" onClick={() => setSyllabusPreviewCourse(course)}>
                              <span aria-hidden="true" className="material-symbols-outlined text-lg">picture_as_pdf</span>เอกสารประกอบรายวิชา (.pdf)
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </section>
          ))}
        </section>

        <aside aria-labelledby="registration-summary-heading" className="xl:sticky xl:top-24">
          <Card>
            <CardHeader className="pb-2"><CardTitle id="registration-summary-heading" className="text-base">สรุปรายการลงทะเบียน</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {submitted ? (
                <div role="status" className="rounded-xl border border-success-border bg-success-soft p-3 text-sm text-success-on-soft">
                  <p className="font-semibold">{submittedCount ? `ส่งรายการลงทะเบียนแล้ว ${submittedCount} รายวิชา` : "ไม่มีรายวิชาใหม่ที่ลงทะเบียน"}</p>
                  {submittedCount > 0 ? <p className="mt-1 text-xs">สถานะ: {submissionStatus}</p> : null}
                  {submitted.skipped.length > 0 ? <p className="mt-1 text-xs">ข้ามรายการที่ลงทะเบียนในภาคเรียนนี้หรือสอบผ่านแล้ว: {submitted.skipped.join(", ")}</p> : null}
                  {submittedCount > 0 ? <Button asChild size="sm" className="mt-3 min-h-11"><Link href={submissionLink.href}>{submissionLink.label}</Link></Button> : null}
                </div>
              ) : null}
              {cartCourses.length === 0 ? (
                <p className="text-sm text-muted-foreground">ยังไม่ได้เลือกรายวิชา</p>
              ) : (
                <ul className="space-y-2" aria-label="รายวิชาที่เลือก">
                  {cartCourses.map((course) => (
                    <li key={course.offering.id} className="flex items-start justify-between gap-2 rounded-xl border border-border p-3 text-sm">
                      <span className="min-w-0"><span className="block font-mono text-xs text-primary">{formatCollegeCourseCode(course.definition.code, course.definition.collegeCode)}</span><span className="block font-medium leading-5">{course.definition.titleTh}</span><span className="block text-xs text-muted-foreground">ภาคเรียน {course.offering.term}</span></span>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="tabular-nums">{course.definition.credits} นก.</span>
                        <Button type="button" size="sm" variant="ghost" className="min-h-11" aria-label={`นำ ${formatCollegeCourseCode(course.definition.code, course.definition.collegeCode)} ออกจากรายการสรุป`} onClick={() => toggleCart(course)}>นำออก</Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <dl className="grid grid-cols-2 gap-3 rounded-xl bg-surface-container-low p-3 text-sm">
                <div><dt className="text-xs text-muted-foreground">รายวิชา</dt><dd className="font-semibold tabular-nums">{cartCourses.length}</dd></div>
                <div><dt className="text-xs text-muted-foreground">หน่วยกิตรวม</dt><dd className="font-semibold tabular-nums">{cartCredits}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-muted-foreground">ค่าลงทะเบียนต่อภาคเรียน</dt><dd className="font-semibold tabular-nums">{termHasInvoice ? "เหมาจ่ายแล้ว — เพิ่มวิชาไม่มีค่าใช้จ่ายเพิ่ม" : termFeeLabel}</dd></div>
              </dl>
              <p className="text-xs text-muted-foreground">รายการลงทะเบียนภาคเรียน {term}</p>
              {!registrationWindow.canRegister ? (
                <p role="note" className="rounded-xl border border-warning-border bg-warning-soft p-3 text-xs text-warning-on-soft">{registrationWindow.label} — ลงทะเบียนได้เฉพาะในช่วงเวลาลงทะเบียน</p>
              ) : cartCourses.length === 0 && !submitted ? (
                <p role="note" className="rounded-xl border border-warning-border bg-warning-soft p-3 text-xs text-warning-on-soft">
                  {termHasInvoice ? `ภาคเรียน ${term} ลงทะเบียนไว้แล้ว ไม่มีรายวิชาใหม่ให้ยืนยัน — ค้นหาเพื่อเพิ่มรายวิชา หรือเลือกภาคเรียนอื่น` : "ยังยืนยันไม่ได้ — กด “เพิ่ม” ที่รายวิชาอย่างน้อย 1 วิชาก่อน"}
                </p>
              ) : null}
              <Button
                ref={reviewTriggerRef}
                className="min-h-11 w-full"
                disabled={!canSubmit}
                onClick={() => { setSubmitError(""); setReviewOpen(true); }}
              >
                ตรวจสอบรายการและยืนยัน
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">บันทึกรายวิชาที่ลงทะเบียน</CardTitle><p className="text-xs text-muted-foreground">ทุกรายวิชาที่ลง เพิ่ม หรือถอนในหลักสูตร {program.offeringTitle}</p></CardHeader>
        <CardContent>
          {history.length === 0 ? <p className="text-sm text-muted-foreground">ยังไม่มีรายวิชาที่ลงทะเบียน</p> : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground"><tr><th className="px-4 py-2 font-medium">ภาคเรียน</th><th className="px-4 py-2 font-medium">รหัสวิชา</th><th className="px-4 py-2 font-medium">รายวิชา</th><th className="px-4 py-2 font-medium">หน่วยกิต</th><th className="px-4 py-2 font-medium">สถานะ</th></tr></thead>
                <tbody className="divide-y">
                  {history.map((registration) => (
                    <tr key={registration.id}>
                      <td className="px-4 py-2 tabular-nums">{registration.term}</td>
                      <td className="px-4 py-2 font-mono text-xs">{registration.courseCode}</td>
                      <td className="px-4 py-2">{registration.courseTitle}</td>
                      <td className="px-4 py-2 tabular-nums">{registration.credits}</td>
                      <td className="px-4 py-2"><Badge variant={registrationStatusMeta[registration.status].variant}>{registrationStatusMeta[registration.status].label}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(syllabusPreviewCourse?.syllabus)} onOpenChange={(open) => { if (!open) setSyllabusPreviewCourse(null); }}>
        <DialogContent className="flex h-[min(90dvh,900px)] max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-hidden p-4 sm:max-w-5xl sm:p-6">
          <DialogHeader className="shrink-0 pr-12">
            <DialogTitle className="text-balance text-xl font-semibold leading-7">
              {syllabusPreviewCourse ? `${formatCollegeCourseCode(syllabusPreviewCourse.definition.code, syllabusPreviewCourse.definition.collegeCode)} · ${syllabusPreviewCourse.definition.titleTh}` : "เอกสารประกอบรายวิชา"}
            </DialogTitle>
            <DialogDescription className="font-normal leading-6">เอกสารประกอบรายวิชา (.pdf)</DialogDescription>
          </DialogHeader>
          {syllabusPreviewCourse?.syllabus ? (
            <iframe title={`เอกสาร Syllabus ${syllabusPreviewCourse.definition.titleTh}`} src={syllabusPreviewCourse.syllabus.url} className="min-h-0 w-full flex-1 rounded-xl border border-border bg-background" />
          ) : null}
          <DialogFooter className="shrink-0"><DialogClose asChild><Button type="button" variant="outline" className="min-h-11">ปิด</Button></DialogClose></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={reviewOpen} onOpenChange={(open) => { if (!isSubmitting) setReviewOpen(open); }}>
        <DialogContent
          className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
          aria-describedby="registration-review-description"
          onCloseAutoFocus={(event) => { event.preventDefault(); reviewTriggerRef.current?.focus(); }}
        >
          <DialogHeader>
            <DialogTitle className="text-xl">{submitted ? (submittedCount ? "ส่งรายการลงทะเบียนแล้ว" : "ไม่มีรายวิชาใหม่ที่ลงทะเบียน") : "ตรวจสอบรายการลงทะเบียน"}</DialogTitle>
            <DialogDescription id="registration-review-description" className="leading-6">
              {submitted
                ? (submittedCount ? submissionStatus : "รายวิชาที่เลือกลงทะเบียนในภาคเรียนนี้หรือสอบผ่านแล้ว")
                : "เมื่อยืนยัน ระบบจะเปิดให้ชำระค่าลงทะเบียนรายภาคเรียนทันที"}
            </DialogDescription>
          </DialogHeader>
          {submitted ? (
            <div className="space-y-3">
              <div role="status" className="flex items-start gap-3 rounded-xl border border-success-border bg-success-soft p-4 text-sm text-success-on-soft">
                <span aria-hidden="true" className="material-symbols-outlined text-2xl">check_circle</span>
                <div>
                  <p>ส่งรายการ {submittedCount} รายวิชา</p>
                  {submitted.skipped.length > 0 ? <p>ข้ามรายการ: {submitted.skipped.join(", ")}</p> : null}
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" className="min-h-11" onClick={() => setReviewOpen(false)}>เลือกวิชาเพิ่ม</Button>
                {submittedCount > 0 ? <Button asChild className="min-h-11"><Link href={submissionLink.href}>{submissionLink.label}</Link></Button> : null}
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-surface-container-low p-4">
                <div><p className="text-xs text-muted-foreground">รายวิชาที่เลือก</p><p className="mt-1 text-lg font-semibold tabular-nums">{cartCourses.length} วิชา</p></div>
                <div><p className="text-xs text-muted-foreground">หน่วยกิตรวม</p><p className="mt-1 text-lg font-semibold tabular-nums">{cartCredits} หน่วยกิต</p></div>
                <div className="col-span-2"><p className="text-xs text-muted-foreground">ค่าลงทะเบียนภาคเรียน {cartTerm}</p><p className="mt-1 text-lg font-semibold tabular-nums">{termFeeLabel}</p></div>
              </div>
              <ul className="max-h-72 space-y-2 overflow-y-auto pr-1" aria-label="รายวิชาที่จะลงทะเบียน">
                {cartCourses.map((course) => (
                  <li key={course.offering.id} className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-semibold text-primary">{formatCollegeCourseCode(course.definition.code, course.definition.collegeCode)}</p>
                        <p className="mt-1 text-sm font-semibold leading-6">{course.definition.titleTh}</p>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">{courseCategoryMeta[courseCategory(course)].label} · {course.universityName} · ภาคเรียน {course.offering.term} · {course.schedule}</p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">{course.definition.credits} หน่วยกิต</span>
                    </div>
                  </li>
                ))}
              </ul>
              {submitError ? <p role="alert" className="rounded-xl border border-danger-border bg-danger-soft p-3 text-sm text-danger-on-soft">{submitError}</p> : null}
              <DialogFooter>
                <Button variant="outline" className="min-h-11" disabled={isSubmitting} onClick={() => setReviewOpen(false)}>แก้ไขรายการ</Button>
                <Button className="min-h-11" onClick={handleSubmit} disabled={!canSubmit || isSubmitting}>
                  {isSubmitting ? "กำลังส่งรายการ…" : "ยืนยันลงทะเบียน"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
