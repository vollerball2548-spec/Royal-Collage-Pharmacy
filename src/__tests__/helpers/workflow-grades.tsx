import { fireEvent, render, screen, within, type RenderResult } from "@testing-library/react";
import type { ComponentType } from "react";
import { expect, vi } from "vitest";

import TrainingResultsPage from "@/app/announcements/training-results/page";
import InstitutionReportsPage from "@/app/institution/grade-reports/page";
import MemberCertificatesPage from "@/app/member/certificates/page";
import PresidentReportsPage from "@/app/president/grade-reports/page";
import RoyalPresidentResultsPage from "@/app/president/training-results/page";
import OfficerReportsPage from "@/app/staff/grade-reports/page";
import TeacherReportsPage from "@/app/teacher/grade-reports/page";
import type { GradeReport } from "@/domain/grade-reports";
import { GRADE_REPORT_STORAGE_KEY, listPublicGradeAnnouncements } from "@/domain/grade-reports/repository";
import { MockDbProvider } from "@/providers/mock-db-provider";
import {
  clearPortalSession, readPortalSession, resolvePortalLogin, savePortalSession,
} from "@/roles/shared/features/roles/mock-login";

function quoted(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

const createWorkflows = (student: { studentId: string; studentName: string }) => [
  {
    title: "ผลการฝึกอบรมจากสถาบัน",
    term: 1,
    submitter: "institution",
    SubmissionPage: InstitutionReportsPage,
    publisher: "officer",
    PublicationPage: OfficerReportsPage,
    rows: [
      { ...student, grade: "S" },
      { studentId: "GRADE-002", studentName: "ผู้เรียนยังไม่ผ่าน", grade: "U" },
      { studentId: "GRADE-003", studentName: "ผู้เรียนกำลังอบรม", grade: "IP" },
      { studentId: "GRADE-004", studentName: "ผู้เรียนรอผล", grade: "GP" },
      { studentId: "GRADE-005", studentName: "ผู้เรียนสอบไม่ผ่าน", grade: "F" },
      { studentId: "GRADE-006", studentName: 'กานดา, "สายใจ"', grade: "S" },
    ],
    passNames: [student.studentName, 'กานดา, "สายใจ"'],
    csvBody: `1,${quoted(student.studentName)}\r\n2,"กานดา, ""สายใจ"""`,
  },
  {
    title: "ผลการฝึกอบรมจากอาจารย์",
    term: 2,
    submitter: "teacher",
    SubmissionPage: TeacherReportsPage,
    publisher: "royalpresident",
    PublicationPage: RoyalPresidentResultsPage,
    rows: [{ studentId: "GRADE-007", studentName: "มาลี ตั้งใจ", grade: "S" }],
    passNames: ["มาลี ตั้งใจ"],
    csvBody: '1,"มาลี ตั้งใจ"',
  },
] as const;

function storedReport(title: string) {
  const reports = JSON.parse(window.localStorage.getItem(GRADE_REPORT_STORAGE_KEY) ?? "[]") as GradeReport[];
  const report = reports.find((item) => item.title === title);
  if (!report) throw new Error(`ไม่พบรายงานในพื้นที่จัดเก็บ: ${title}`);
  return report;
}

export async function verifyGrades(
  downloads: readonly { blob: Blob; name: string }[],
  student: { studentId: string; studentName: string },
) {
  const gradeWorkflows = createWorkflows(student);
  const previousSession = readPortalSession({ persistMigration: false });
  let view: RenderResult | undefined;

  function openPage(account: string, Page: ComponentType) {
    view?.unmount();
    const { session } = resolvePortalLogin(account, "2222");
    savePortalSession(session);
    view = render(<Page />, Page === MemberCertificatesPage ? { wrapper: MockDbProvider } : undefined);
    return session;
  }

  function expectNotPublic(title: string) {
    expect(listPublicGradeAnnouncements(window.localStorage)).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ title })]),
    );
  }

  try {
    for (const workflow of gradeWorkflows) {
      const { title, term, rows, SubmissionPage, PublicationPage } = workflow;

      const submitter = openPage(workflow.submitter, SubmissionPage);
      fireEvent.click(await screen.findByRole("button", { name: "สร้างรายงานผลการเรียน" }));
      fireEvent.change(screen.getByLabelText("ชื่อรายงาน"), { target: { value: title } });
      fireEvent.change(screen.getByLabelText("ปีการศึกษา (พ.ศ.)"), { target: { value: "2569" } });
      fireEvent.change(screen.getByLabelText("ภาคเรียน"), { target: { value: String(term) } });
      if (workflow.submitter === "institution") {
        const csv = ["studentId,studentName,grade", ...rows.map(({ studentId, studentName, grade }) =>
          `${studentId},${quoted(studentName)},${grade}`)].join("\r\n");
        const file = new File([csv], "training-grades.csv", { type: "text/csv" });
        fireEvent.change(screen.getByLabelText("นำเข้าผลการเรียนจากไฟล์ CSV"), { target: { files: [file] } });
        await screen.findByText("นำเข้าแล้ว 6 รายการ กรุณาตรวจสอบก่อนส่ง");
      } else {
        const [row] = rows;
        fireEvent.change(screen.getByLabelText("รหัสผู้เรียน"), { target: { value: row.studentId } });
        fireEvent.change(screen.getByLabelText("ชื่อผู้เข้าอบรม"), { target: { value: row.studentName } });
        fireEvent.change(screen.getByLabelText("เกรด"), { target: { value: row.grade } });
      }
      fireEvent.click(screen.getByRole("button", { name: "ส่งรายงานให้ประธานวิทยาลัย" }));
      await screen.findByText("ส่งรายงานให้ประธานวิทยาลัยรับรองแล้ว");
      expect(storedReport(title)).toMatchObject({
        title, term, academicYear: 2569, rows, status: "submitted",
        submitted: { userId: submitter.userId },
      });
      expectNotPublic(title);

      openPage(workflow.publisher, PublicationPage);
      await screen.findByRole("heading", { name: "รายงานผลการเรียน" });
      expect(screen.queryByText(title)).toBeNull();
      expect(screen.queryByRole("button", { name: "อนุมัติและเผยแพร่" })).toBeNull();

      const president = openPage("president", PresidentReportsPage);
      await screen.findByRole("heading", { name: title });
      const gradeTable = within(screen.getByRole("table", { name: "ผลการเรียนของผู้เข้าอบรม" }));
      expect(gradeTable.getAllByRole("row").slice(1).map((row) =>
        within(row).getAllByRole("cell").map((cell) => cell.textContent),
      )).toEqual(rows.map(({ studentId, studentName, grade }) => [studentId, studentName, grade]));
      fireEvent.click(screen.getByRole("button", { name: "รับรองรายงานผล" }));
      await screen.findByText("รับรองรายงานผลและส่งต่อให้ราชวิทยาลัยแล้ว");
      expect(storedReport(title)).toMatchObject({
        status: "president_certified", presidentCertification: { userId: president.userId },
      });
      expectNotPublic(title);

      const downloadLabel = `ดาวน์โหลดรายชื่อ (CSV): ${title}`;
      openPage("student", TrainingResultsPage);
      await screen.findByRole("heading", { name: "ประกาศผลการฝึกอบรม" });
      expect(screen.queryByRole("button", { name: downloadLabel })).toBeNull();

      const publisher = openPage(workflow.publisher, PublicationPage);
      await screen.findByRole("heading", { name: title });
      fireEvent.click(screen.getByRole("button", { name: "อนุมัติและเผยแพร่" }));
      fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "ยืนยันการเผยแพร่" }));
      await screen.findByText("อนุมัติและประกาศรายชื่อผู้ผ่านการฝึกอบรมแล้ว");
      expect(storedReport(title)).toMatchObject({
        status: "published", rows, publication: { userId: publisher.userId },
      });
      expect(screen.queryByRole("button", { name: "อนุมัติและเผยแพร่" })).toBeNull();
    }

    openPage("student", MemberCertificatesPage);
    const resultsLink = await screen.findByRole("link", { name: "เปิดหน้าประกาศผลการฝึกอบรม" });
    expect(resultsLink.getAttribute("href")).toBe("/announcements/training-results");
    openPage("student", TrainingResultsPage);
    const announcements = within(await screen.findByRole("list", { name: "ประกาศที่เผยแพร่แล้ว" }));

    for (const { title, term, rows, passNames, csvBody } of gradeWorkflows) {
      const announcement = within(announcements.getByRole("heading", { name: title }).closest("li")!);
      const summary = announcement.getByText(`รายชื่อผู้ผ่านการฝึกอบรม (${passNames.length} คน)`);
      fireEvent.click(summary);
      expect(announcement.getAllByRole("listitem").map((item) => item.textContent)).toEqual(passNames);
      for (const { studentId, studentName, grade } of rows) {
        expect(announcement.queryByText(studentId)).toBeNull();
        expect(announcement.queryByText(grade)).toBeNull();
        if (grade !== "S") expect(announcement.queryByText(studentName)).toBeNull();
      }

      const downloadButton = announcement.getByRole("button", { name: `ดาวน์โหลดรายชื่อ (CSV): ${title}` });
      const downloadCount = downloads.length;
      // Clear the object URL's delayed revocation timer after this jsdom download.
      const timeouts = vi.spyOn(window, "setTimeout");
      try {
        fireEvent.click(downloadButton);
      } finally {
        timeouts.mock.calls.forEach(([, delay], index) => {
          const result = timeouts.mock.results[index];
          if (delay === 60_000 && result.type === "return") window.clearTimeout(result.value);
        });
        timeouts.mockRestore();
      }
      expect(downloads).toHaveLength(downloadCount + 1);
      const { blob, name } = downloads[downloadCount];
      expect(name).toBe(`training-results-2569-${term}-${storedReport(title).id}.csv`);
      expect(blob.type).toBe("text/csv;charset=utf-8");
      expect(new TextDecoder("utf-8", { ignoreBOM: true }).decode(await blob.arrayBuffer()))
        .toBe(`\uFEFFลำดับ,ชื่อผู้ผ่านการฝึกอบรม\r\n${csvBody}`);
    }
  } finally {
    view?.unmount();
    if (previousSession) savePortalSession(previousSession);
    else clearPortalSession();
  }
}
