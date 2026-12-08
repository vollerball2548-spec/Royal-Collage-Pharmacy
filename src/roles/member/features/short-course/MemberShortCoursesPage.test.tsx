import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import MemberShortCoursesPage from "./MemberShortCoursesPage";

const portal = vi.hoisted(() => ({
  isReady: true,
  isStudent: true,
  studentId: "student-test",
  actor: { userId: "student-test" },
  shortCourseEnrollments: [],
  db: { applyShortCourse: vi.fn() },
}));

vi.mock("@/roles/member/features/portal/use-student-portal", () => ({ useStudentPortal: () => portal }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it.each([
  {
    track: "CPE",
    title: "การดูแลผู้ป่วยโรคเรื้อรังสำหรับเภสัชกร",
    courseId: "short-chronic-care",
    institution: "สถาบันฝึกอบรมโรงพยาบาลศิริราช",
  },
  {
    track: "Credit Bank",
    title: "ภาวะผู้นำสำหรับงานเภสัชกรรม",
    courseId: "short-pharmacy-leadership",
    institution: "สถาบันฝึกอบรมจุฬาลงกรณ์มหาวิทยาลัย",
  },
])("shows the approving institution and submits an application for $track", ({ title, courseId, institution }) => {
  portal.db.applyShortCourse.mockReturnValueOnce({ status: "pending_approval", institutionName: institution });
  render(<MemberShortCoursesPage />);

  const card = within(screen.getByRole("article", { name: title }));
  expect(card.getByText("สถาบันผู้รับผิดชอบและอนุมัติ")).toBeTruthy();
  expect(card.getByText(institution)).toBeTruthy();
  fireEvent.click(card.getByRole("button", { name: "ส่งคำขอลงทะเบียน" }));

  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText(`ส่งคำขอให้ ${institution} พิจารณาอนุมัติ`)).toBeTruthy();
  expect(dialog.getByText("ชำระค่าหลักสูตรหลังอนุมัติ")).toBeTruthy();
  fireEvent.click(dialog.getByRole("button", { name: "ยืนยัน" }));

  expect(portal.db.applyShortCourse).toHaveBeenCalledWith(portal.actor, courseId);
});
