import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { clearPortalSession, resolvePortalLogin, savePortalSession } from "@/roles/shared/features/roles/mock-login";

import { GradeReportsPage } from "./GradeReportsPage";
import { PublishedTrainingResults } from "./PublishedTrainingResults";
import { parseGradeCsv, trainingResultsCsv } from "./grade-csv";

function signIn(account: string) {
  act(() => { savePortalSession(resolvePortalLogin(account, "2222").session); });
}

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-08T00:00:00Z"));
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.useRealTimers();
});

it("imports and edits grades, shows the next action per role, and publishes only pass names", async () => {
  const title = "ผลการอบรมเภสัชกรรม";
  const passName = "ผู้ผ่านการอบรม";
  const failName = "ผู้ไม่ผ่านการอบรม";
  signIn("institution");
  const view = render(<><GradeReportsPage mode="institution" /><PublishedTrainingResults /></>);
  const action = (name: string) => screen.getByRole("button", { name });
  fireEvent.click(action("สร้างรายงานผลการเรียน"));
  fireEvent.change(screen.getByLabelText("ชื่อรายงาน"), { target: { value: title } });
  fireEvent.change(screen.getByLabelText("ปีการศึกษา (พ.ศ.)"), { target: { value: "2569" } });
  fireEvent.change(screen.getByLabelText("ภาคเรียน"), { target: { value: "2" } });

  const content = `studentId,studentName,grade\r\nSECRET-1,${passName},S`;
  const file = new File([content], "grades.csv", { type: "text/csv" });
  fireEvent.change(screen.getByLabelText("นำเข้าผลการเรียนจากไฟล์ CSV"), { target: { files: [file] } });
  await screen.findByDisplayValue(passName);
  fireEvent.click(action("เพิ่มรายการ"));
  const rows = within(screen.getByRole("list", { name: "รายการผลการเรียน" })).getAllByRole("listitem");
  fireEvent.change(within(rows[1]).getByLabelText("รหัสผู้เรียน"), { target: { value: "SECRET-2" } });
  fireEvent.change(within(rows[1]).getByLabelText("ชื่อผู้เข้าอบรม"), { target: { value: failName } });
  fireEvent.change(within(rows[1]).getByLabelText("เกรด"), { target: { value: "F" } });
  fireEvent.click(action("ส่งรายงานให้ประธานวิทยาลัย"));
  await screen.findByText("ส่งรายงานให้ประธานวิทยาลัยรับรองแล้ว");
  expect(screen.getByText("ยังไม่มีประกาศผลการฝึกอบรมที่เผยแพร่")).toBeTruthy();

  signIn("president");
  view.rerender(<><GradeReportsPage mode="president" /><PublishedTrainingResults /></>);
  fireEvent.click(action("รับรองรายงานผล"));
  await waitFor(() => expect(screen.getAllByText("รอราชวิทยาลัยอนุมัติและประกาศ")).toHaveLength(2));
  expect(screen.queryByRole("button", { name: /ดาวน์โหลดรายชื่อ/ })).toBeNull();

  signIn("officer");
  view.rerender(<><GradeReportsPage mode="staff" /><PublishedTrainingResults /></>);
  fireEvent.click(action("อนุมัติและเผยแพร่"));
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "ยืนยันการเผยแพร่" }));
  await screen.findByRole("button", { name: `ดาวน์โหลดรายชื่อ (CSV): ${title}` });

  act(() => { clearPortalSession(); });
  view.rerender(<PublishedTrainingResults />);
  expect(screen.getByText(passName)).toBeTruthy();
  expect(screen.queryByText(failName)).toBeNull();
  expect(screen.queryByText(/SECRET-/)).toBeNull();
});

it("reads spreadsheet CSV quoting and emits public names as literal spreadsheet values", () => {
  expect(parseGradeCsv('\uFEFFstudentId,studentName,grade\r\n001,"ชื่อ, ""นามสกุล""",s\r\n')).toEqual([
    { studentId: "001", studentName: 'ชื่อ, "นามสกุล"', grade: "S" },
  ]);
  expect(() => parseGradeCsv('studentId,studentName,grade\n001,"ชื่อ,S')).toThrow("รูปแบบ CSV");
  expect(() => parseGradeCsv("studentId,studentName,grade\n001,ชื่อ,A")).toThrow("ข้อมูล CSV แถวที่ 2");
  expect(trainingResultsCsv({
    id: "report",
    title: "ผล",
    academicYear: 2569,
    term: 1,
    institutionName: "สถาบัน",
    collegeName: "วิทยาลัย",
    publishedAt: "2026-12-08T00:00:00Z",
    passList: [{ studentName: '=SUM("1,2")' }],
  })).toBe('\uFEFFลำดับ,ชื่อผู้ผ่านการฝึกอบรม\r\n1,"\'=SUM(""1,2"")"');
});
