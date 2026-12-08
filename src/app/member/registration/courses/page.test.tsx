import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CourseRegistrationPage from "./page";

const windowStatus = vi.hoisted(() => ({ canRegister: true }));
const portal = vi.hoisted(() => ({
  isReady: true,
  isStudent: true,
  studentId: "student-demo",
  collegeCode: "วภท.",
  actor: { userId: "student-demo", displayName: "ผู้เรียนทดสอบ", role: "student", organisationId: "org-inst-siriraj" },
  registrations: [{
    id: "REG-EXISTING", studentId: "student-demo", courseCode: "TEST-2", term: "1/2569", status: "pending", history: [],
  }],
  invoices: [{ id: "INV-REG-EXISTING", registrationId: "REG-EXISTING", status: "locked" }] as {
    id: string; registrationId: string; registrationIds?: string[]; status: string;
  }[],
  payments: [],
  subjectResults: [],
  db: {
    settings: { registrationOpen: true, registrationOpensAt: "", registrationClosesAt: "" },
    academicInstitutions: [],
    courseOfferings: [],
    submitStudentTermRegistration: vi.fn((): { created: { id: string }[]; skippedDuplicates: string[] } => ({
      created: [{ id: "REG-FIRST" }, { id: "REG-NEW" }],
      skippedDuplicates: [],
    })),
  },
}));

vi.mock("@/roles/member/features/portal/use-student-portal", () => ({ useStudentPortal: () => portal }));
vi.mock("@/roles/shared/features/registration/registration-window", () => ({
  getRegistrationWindowStatus: () => ({ canRegister: windowStatus.canRegister, tone: "success", label: windowStatus.canRegister ? "เปิดรับลงทะเบียน" : "ปิดรับลงทะเบียนแล้ว", detail: "ทดสอบ" }),
}));
vi.mock("@/roles/member/features/registration/open-registration-catalog", () => ({
  buildOpenRegistrationCourses: () => ["1/2569", "1/2569", "1/2569", "2/2569", "1/2570", "3/2569"].map((term, index) => {
    const id = index + 1;
    const [semester, academicYear] = term.split("/");
    return {
      definition: { id: `course-${id}`, code: `CPhT-${300 + id}`, collegeCode: "วภท.", titleTh: `วิชาทดสอบ ${id}`, titleEn: `Test ${id}`, credits: 4, capacity: 10, enrolled: 0, classification: id === 3 ? "general" : "required" },
      offering: { id: `offering-${id}`, courseCode: `TEST-${id}`, courseTitle: `วิชาทดสอบ ${id}`, credits: 4, institutionId: "org-inst-siriraj", term },
      universityName: "มหาวิทยาลัยมหิดล",
      institutionName: "สถาบันทดสอบ",
      academicYear, term: semester, schedule: "วันเสาร์", room: "101",
    };
  }),
  filterOpenRegistrationCourses: (courses: unknown[]) => courses,
  openRegistrationFilterOptions: () => ({ universities: [], academicYears: ["2569"], terms: ["1"] }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  windowStatus.canRegister = true;
  portal.registrations[0].status = "pending";
  portal.invoices.splice(0, portal.invoices.length, { id: "INV-REG-EXISTING", registrationId: "REG-EXISTING", status: "locked" });
});

function courseCard(number: number) {
  return within(screen.getByRole("heading", { name: `วิชาทดสอบ ${number}` }).closest("article")!);
}

describe("student course registration workflow", () => {
  it("shows step progress and groups open courses by course type", () => {
    render(<CourseRegistrationPage />);
    expect(screen.getByRole("list", { name: "ขั้นตอนการลงทะเบียนเรียน" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /วิชาบังคับ/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /วิชาเลือก/ })).toBeTruthy();
    expect((screen.getByLabelText("1. หลักสูตร (วิทยาลัย)") as HTMLSelectElement).value).toBe("วภท.");
    expect(screen.getByRole("link", { name: "หลักสูตรระยะสั้น (CPE / Credit Bank)" }).getAttribute("href")).toBe("/member/short-courses");
  });

  it("marks an already-requested course in the same term and does not let it be selected again", () => {
    render(<CourseRegistrationPage />);
    expect(courseCard(2).getByText("รออนุมัติ")).toBeTruthy();
    expect(courseCard(2).queryByRole("button", { name: /เลือกวิชา/ })).toBeNull();
    expect(courseCard(2).getByRole("link", { name: "ดูสถานะ" })).toBeTruthy();
  });

  it("uses a shared invoice to show the correct status and action for an existing course", () => {
    portal.registrations[0].status = "awaiting_payment";
    portal.invoices[0] = { id: "INV-TERM", registrationId: "REG-FIRST", registrationIds: ["REG-FIRST", "REG-EXISTING"], status: "awaiting_payment" };
    const { rerender } = render(<CourseRegistrationPage />);
    expect(courseCard(2).getByText("รอชำระเงิน")).toBeTruthy();
    expect(courseCard(2).getByRole("link", { name: "ไปที่การเงิน" }).getAttribute("href")).toBe("/member/finance");

    portal.registrations[0].status = "enrolled";
    portal.invoices[0].status = "paid";
    rerender(<CourseRegistrationPage />);
    expect(courseCard(2).getByText("ลงทะเบียนสำเร็จ")).toBeTruthy();
    expect(courseCard(2).getByRole("link", { name: "ดูตารางเรียน" }).getAttribute("href")).toBe("/member/schedule");
  });

  it("charges one fixed fee for multiple courses and offers finance until the shared invoice is paid", () => {
    const { rerender } = render(<CourseRegistrationPage />);
    fireEvent.click(courseCard(1).getByRole("button", { name: "เลือกวิชา CPhT 301" }));
    fireEvent.click(courseCard(3).getByRole("button", { name: "เลือกวิชา CPhT 303" }));
    const summary = within(screen.getByRole("list", { name: "รายวิชาที่เลือก" }));
    expect(summary.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("฿30,000", { exact: true })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "ตรวจสอบรายการและยืนยัน" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("8 หน่วยกิต")).toBeTruthy();
    expect(dialog.getByText("฿30,000", { exact: true })).toBeTruthy();
    fireEvent.click(dialog.getByRole("button", { name: "ยืนยันลงทะเบียน" }));

    expect(portal.db.submitStudentTermRegistration).toHaveBeenCalledTimes(1);
    const [actor, selections] = portal.db.submitStudentTermRegistration.mock.calls[0] as unknown as [{ userId: string }, { studentId: string; courseCode: string; term: string }[]];
    expect(actor.userId).toBe("student-demo");
    expect(selections.map((item) => [item.studentId, item.courseCode, item.term])).toEqual([
      ["student-demo", "TEST-1", "1/2569"],
      ["student-demo", "TEST-3", "1/2569"],
    ]);
    expect(dialog.getByRole("heading", { name: "ส่งรายการลงทะเบียนแล้ว" })).toBeTruthy();
    expect(dialog.getByRole("link", { name: "ไปที่การเงิน" }).getAttribute("href")).toBe("/member/finance");
    expect(dialog.queryByRole("link", { name: "ดูตารางเรียน" })).toBeNull();

    portal.invoices.push({ id: "INV-TERM", registrationId: "REG-FIRST", registrationIds: ["REG-FIRST", "REG-NEW"], status: "paid" });
    rerender(<CourseRegistrationPage />);
    expect(dialog.getByRole("link", { name: "ดูตารางเรียน" }).getAttribute("href")).toBe("/member/schedule");
    expect(dialog.queryByRole("link", { name: "ไปที่การเงิน" })).toBeNull();
  });

  it("requires one academic term at a time and lets the user switch after removing the selection", () => {
    render(<CourseRegistrationPage />);
    fireEvent.click(courseCard(1).getByRole("button", { name: "เลือกวิชา CPhT 301" }));
    expect(courseCard(4).getByRole("button", { name: "เลือกวิชา CPhT 304" })).toHaveProperty("disabled", true);
    expect(courseCard(5).getByRole("button", { name: "เลือกวิชา CPhT 305" })).toHaveProperty("disabled", true);
    expect(screen.queryByRole("heading", { name: "วิชาทดสอบ 6" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "นำ CPhT 301 ออกจากรายการสรุป" }));
    fireEvent.click(courseCard(4).getByRole("button", { name: "เลือกวิชา CPhT 304" }));
    fireEvent.click(screen.getByRole("button", { name: "ตรวจสอบรายการและยืนยัน" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("ค่าลงทะเบียนภาคเรียน 2/2569")).toBeTruthy();
    expect(dialog.getByText("฿30,000", { exact: true })).toBeTruthy();
  });

  it("shows skipped duplicates without sending the student to finance if none were created", () => {
    portal.db.submitStudentTermRegistration.mockReturnValueOnce({ created: [], skippedDuplicates: ["TEST-1"] });
    render(<CourseRegistrationPage />);
    fireEvent.click(courseCard(1).getByRole("button", { name: "เลือกวิชา CPhT 301" }));
    fireEvent.click(screen.getByRole("button", { name: "ตรวจสอบรายการและยืนยัน" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "ยืนยันลงทะเบียน" }));

    expect(dialog.getByRole("heading", { name: "ไม่มีรายวิชาใหม่ที่ลงทะเบียน" })).toBeTruthy();
    expect(dialog.getByText("ข้ามรายการ: TEST-1")).toBeTruthy();
    expect(dialog.queryByRole("link", { name: "ไปที่การเงิน" })).toBeNull();
  });

  it("disables selection and submission outside the registration window", () => {
    windowStatus.canRegister = false;
    render(<CourseRegistrationPage />);
    expect(courseCard(1).getByRole("button", { name: "เลือกวิชา CPhT 301" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "ตรวจสอบรายการและยืนยัน" }).hasAttribute("disabled")).toBe(true);
    expect(portal.db.submitStudentTermRegistration).not.toHaveBeenCalled();
  });
});
