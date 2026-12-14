export const GRADE_CODES = ["S", "U", "IP", "GP", "F"] as const;
export type GradeCode = (typeof GRADE_CODES)[number];
export type GradeReportTerm = 1 | 2;

export const GRADE_REPORT_TERM_LABELS = {
  1: "มิถุนายน–พฤศจิกายน",
  2: "ธันวาคม–พฤษภาคม",
} as const satisfies Record<GradeReportTerm, string>;

export function getGradeReportTermRange(academicYear: number, term: GradeReportTerm) {
  return term === 1
    ? { startMonth: 6, startYear: academicYear, endMonth: 11, endYear: academicYear }
    : { startMonth: 12, startYear: academicYear, endMonth: 5, endYear: academicYear + 1 };
}

export interface GradeReportRow {
  readonly studentId: string;
  readonly studentName: string;
  readonly grade: GradeCode;
}

export interface CreateGradeReportInput {
  readonly title: string;
  readonly academicYear: number;
  readonly term: GradeReportTerm;
  readonly rows: readonly GradeReportRow[];
}

export const GRADE_REPORT_STATUSES = [
  "submitted",
  "staff_certified",
  "president_certified",
  "published",
] as const;
export type GradeReportStatus = (typeof GRADE_REPORT_STATUSES)[number];

export interface GradeReportAction {
  readonly at: string;
  readonly userId: string;
  readonly userName: string;
}

export interface GradeReport extends CreateGradeReportInput {
  readonly id: string;
  readonly institutionId: string;
  readonly institutionName: string;
  readonly collegeId: string;
  readonly collegeName: string;
  readonly status: GradeReportStatus;
  readonly submitted: GradeReportAction;
  readonly staffCertification?: GradeReportAction;
  readonly presidentCertification?: GradeReportAction;
  readonly publication?: GradeReportAction;
}

export interface GradeReportAnnouncement {
  readonly id: string;
  readonly title: string;
  readonly academicYear: number;
  readonly term: GradeReportTerm;
  readonly institutionName: string;
  readonly collegeName: string;
  readonly publishedAt: string;
  readonly passList: readonly { readonly studentName: string }[];
}

export class GradeReportError extends Error {
  constructor(
    readonly code: "forbidden" | "not_found" | "invalid_input" | "invalid_transition" | "storage",
    message: string,
  ) {
    super(message);
    this.name = "GradeReportError";
  }
}
