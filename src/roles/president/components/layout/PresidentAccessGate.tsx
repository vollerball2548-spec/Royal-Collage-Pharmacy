"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePresidentAccess } from "@/roles/president/president-access";
import { EDUCATION_WORKFLOW_ROUTES } from "@/roles/shared/features/roles/education-workflow-access";

export default function PresidentAccessGate({ children }: { children: React.ReactNode }) {
  const { assignment, canAccess, hasPresidentRole, isReady, storageError } = usePresidentAccess();
  const pathname = usePathname();

  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <span className="material-symbols-outlined animate-spin">progress_activity</span>
          กำลังตรวจสอบสิทธิ์และวาระ
        </div>
      </div>
    );
  }

  if (!canAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-lg border-danger-border">
          <CardContent className="flex flex-col items-center px-6 py-10 text-center">
            <span className="material-symbols-outlined text-5xl text-danger">lock_clock</span>
            <h1 className="mt-4 text-xl font-semibold text-foreground">
              {hasPresidentRole ? "วาระไม่อยู่ในช่วงที่มีผล" : "ไม่มีสิทธิ์เข้าถึงส่วนของประธาน / ผู้ลงนาม"}
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              {hasPresidentRole
                ? "ระบบไม่พบวาระประธานที่กำลังมีผลสำหรับวิทยาลัยนี้ กรุณาติดต่อผู้ดูแลระบบเพื่อตรวจสอบวันเริ่มต้นและวันสิ้นสุดวาระ"
                : "กรุณาเข้าสู่ระบบด้วยบัญชีประธานที่ได้รับมอบหมายให้ลงนามแทนหน่วยงานและอยู่ในวาระปัจจุบัน"}
            </p>
            {storageError && <p role="alert" className="mt-3 text-xs text-warning-on-soft">{storageError}</p>}
            <Button asChild className="mt-6"><Link href="/login">กลับไปหน้าเข้าสู่ระบบ</Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const collegeOnly = [EDUCATION_WORKFLOW_ROUTES.presidentApplications, EDUCATION_WORKFLOW_ROUTES.presidentGradeReports]
    .some((route) => pathname === route || pathname.startsWith(`${route}/`));
  if (collegeOnly && assignment?.organisationScope.kind !== "college") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold">หน้านี้สำหรับประธานวิทยาลัย</h1>
        <p className="text-muted-foreground">ใช้บัญชีประธานวิทยาลัยที่อยู่ในวาระปัจจุบันเพื่อตรวจใบสมัครและรับรองรายงานของวิทยาลัย</p>
        <Button asChild variant="outline"><Link href="/president/dashboard">กลับไปหน้าภาพรวม</Link></Button>
      </main>
    );
  }
  return children;
}
