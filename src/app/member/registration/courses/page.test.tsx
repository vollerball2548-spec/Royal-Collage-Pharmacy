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
    id: "REG-EXISTING", studentId: "student-demo", courseCode: "TEST-2", courseTitle: "วิชาทดสอบ 2", credits: 4, term: "1/2569", status: "pending", history: [],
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
    dropStudentTermCourse: vi.fn(),
    submitStudentTermRegistration: vi.fn((): { created: { id: string }[]; skippedDuplicates: string[] } => ({
      created: [{ id: "REG-FIRST" }, { id: "REG-NEW" }],
      skippedDuplicates: [],
    })),
  },
}));

vi.mock("@/roles/member/features/portal/use-student-portal", () => ({ useStudentPortal: () => portal }));
const applications = vi.hoisted(() => ({ list: [{ id: "APP-1", applicantId: "student-demo", kind: "entrance_exam", offeringId: "board:วภท.", offeringTitle: "วุฒิบัตรเภสัชบำบัด", status: "enrolled" }] as Record<string, string>[] }));
vi.mock("@/domain/training/plan", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/domain/training/plan")>()),
  programCoursesForTerm: (_program: unknown, term: string) => ({ "1/2569": ["TEST-1", "TEST-3"], "2/2569": ["TEST-4"] } as Record<string, string[]>)[term] ?? [],
}));
vi.mock("@/roles/shared/forms/use-applications", () => ({ useApplications: () => ({ applications: applications.list, isReady: true }) }));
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
const cartItems = () => within(screen.getByRole("list", { name: "รายวิชาที่เลือก" })).getAllByRole("listitem");

describe("student course registration workflow", () => {
  it("prefills the first open term with the program's courses and groups them by type", () => {
    render(<CourseRegistrationPage />);
    expect(screen.getByRole("list", { name: "ขั้นตอนการลงทะเบียนเรียน" })).toBeTruthy();
    expect((screen.getByLabelText("ภาคเรียน") as HTMLSelectElement).value).toBe("1/2569");
    expect(screen.getByRole("heading", { name: "รายวิชาตามหลักสูตร ภาคเรียน 1/2569" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /วิชาบังคับ/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /วิชาเลือก/ })).toBeTruthy();
    expect(cartItems().map((item) => item.textContent)).toEqual([expect.stringContaining("วิชาทดสอบ 1"), expect.stringContaining("วิชาทดสอบ 3")]);
    expect(screen.queryByRole("heading", { name: "วิชาทดสอบ 4" })).toBeNull();
    expect(screen.getByRole("link", { name: "หลักสูตรระยะสั้น (CPE / Credit Bank)" }).getAttribute("href")).toBe("/member/apply/training");
  });

  it("marks an already-requested course in the same term and does not let it be selected again", () => {
    render(<CourseRegistrationPage />);
    expect(courseCard(2).getByText("รออนุมัติ")).toBeTruthy();
    expect(courseCard(2).queryByRole("button", { name: /เพิ่มรายวิชา/ })).toBeNull();
    expect(courseCard(2).getByRole("link", { name: "ดูสถานะ" })).toBeTruthy();
  });

  it("uses a shared invoice to show the correct status, action and drop button for an existing course", () => {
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
    fireEvent.click(courseCard(2).getByRole("button", { name: "ถอนรายวิชา CPhT 302" }));
    expect(portal.db.dropStudentTermCourse).toHaveBeenCalledWith(portal.actor, "REG-EXISTING");
  });

  it("charges one fixed fee for the prefilled courses and offers finance until the shared invoice is paid", () => {
    const { rerender } = render(<CourseRegistrationPage />);
    expect(cartItems()).toHaveLength(2);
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

  it("drops a prefilled course and adds it back through code/name search", () => {
    render(<CourseRegistrationPage />);
    fireEvent.click(courseCard(3).getByRole("button", { name: "ถอนออกจากรายการ CPhT 303" }));
    expect(cartItems()).toHaveLength(1);
    fireEvent.change(screen.getByLabelText("ค้นหาเพื่อเพิ่มรายวิชา"), { target: { value: "303" } });
    expect(screen.getByRole("heading", { name: "ผลการค้นหารายวิชา" })).toBeTruthy();
    fireEvent.click(courseCard(3).getByRole("button", { name: "เพิ่มรายวิชา CPhT 303" }));
    expect(cartItems()).toHaveLength(2);
  });

  it("switching term loads that term's program courses", () => {
    render(<CourseRegistrationPage />);
    fireEvent.change(screen.getByLabelText("ภาคเรียน"), { target: { value: "2/2569" } });
    expect(screen.queryByRole("heading", { name: "วิชาทดสอบ 1" })).toBeNull();
    expect(cartItems().map((item) => item.textContent)).toEqual([expect.stringContaining("วิชาทดสอบ 4")]);
    fireEvent.click(screen.getByRole("button", { name: "ตรวจสอบรายการและยืนยัน" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("ค่าลงทะเบียนภาคเรียน 2/2569")).toBeTruthy();
  });

  it("shows skipped duplicates without sending the student to finance if none were created", () => {
    portal.db.submitStudentTermRegistration.mockReturnValueOnce({ created: [], skippedDuplicates: ["TEST-1"] });
    render(<CourseRegistrationPage />);
    fireEvent.click(screen.getByRole("button", { name: "ตรวจสอบรายการและยืนยัน" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "ยืนยันลงทะเบียน" }));

    expect(dialog.getByRole("heading", { name: "ไม่มีรายวิชาใหม่ที่ลงทะเบียน" })).toBeTruthy();
    expect(dialog.getByText("ข้ามรายการ: TEST-1")).toBeTruthy();
    expect(dialog.queryByRole("link", { name: "ไปที่การเงิน" })).toBeNull();
  });

  it("disables submission outside the registration window", () => {
    windowStatus.canRegister = false;
    render(<CourseRegistrationPage />);
    expect(screen.getByRole("button", { name: "ตรวจสอบรายการและยืนยัน" }).hasAttribute("disabled")).toBe(true);
    expect(portal.db.submitStudentTermRegistration).not.toHaveBeenCalled();
  });

  it("explains why confirming is disabled when no course is selected", () => {
    render(<CourseRegistrationPage />);
    fireEvent.change(screen.getByLabelText("ภาคเรียน"), { target: { value: "2/2569" } });
    expect(screen.queryByRole("note")).toBeNull();
    fireEvent.click(courseCard(4).getByRole("button", { name: /ถอนออกจากรายการ/ }));
    expect((screen.getByRole("button", { name: "ตรวจสอบรายการและยืนยัน" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("note").textContent).toContain("อย่างน้อย 1 วิชา");
  });

  it("keeps a record of registered courses", () => {
    render(<CourseRegistrationPage />);
    const record = within(screen.getByRole("table"));
    expect(record.getByText("TEST-2")).toBeTruthy();
    expect(record.getByText("รอตรวจสอบ")).toBeTruthy();
  });

  it("blocks term registration until the member is enrolled in a 1-year or 4-year program", () => {
    const saved = applications.list;
    applications.list = [{ ...saved[0], status: "passed" }];
    render(<CourseRegistrationPage />);
    expect(screen.getByText("ยังลงทะเบียนรายภาคไม่ได้")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "ตรวจสอบรายการและยืนยัน" })).toBeNull();
    applications.list = saved;
  });
});
