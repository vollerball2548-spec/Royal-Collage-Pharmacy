import type { KeyValueStore } from "@/data/applications/repository";
import { ORGANISATION_LIST } from "@/roles/shared/features/roles/access-model";

import { GradeReportError, GRADE_REPORT_STATUSES, type CreateGradeReportInput, type GradeReport, type GradeReportAction } from "./model";
import {
  canReadGradeReport,
  normalizeGradeReportInput,
  submitGradeReport,
  toGradeReportAnnouncement,
  transitionGradeReport,
  type GradeReportAuthority,
  type GradeReportCommand,
} from "./workflow";

export const GRADE_REPORT_STORAGE_KEY = "pcor_grade_reports_v1";

type GradeReportLock = <T>(operation: () => T) => Promise<T>;

interface GradeReportRepositoryOptions {
  readonly store: KeyValueStore;
  readonly getAuthority: () => GradeReportAuthority;
  readonly makeId: () => string;
  readonly notify?: () => void;
  readonly withWriteLock?: GradeReportLock;
}

function isRecordedAction(value: unknown): value is GradeReportAction {
  if (!value || typeof value !== "object") return false;
  const action = value as Partial<GradeReportAction>;
  return typeof action.at === "string" && Number.isFinite(Date.parse(action.at)) &&
    typeof action.userId === "string" && Boolean(action.userId.trim()) &&
    typeof action.userName === "string" && Boolean(action.userName.trim());
}

function isStoredReport(value: unknown): value is GradeReport {
  if (!value || typeof value !== "object") return false;
  const report = value as GradeReport;
  const institution = ORGANISATION_LIST.find(({ id }) => id === report.institutionId);
  const college = ORGANISATION_LIST.find(({ id }) => id === report.collegeId);
  const stage = GRADE_REPORT_STATUSES.indexOf(report.status);
  if (typeof report.id !== "string" || !report.id ||
      institution?.kind !== "institution" || college?.kind !== "college" ||
      institution.parentId !== college.id ||
      typeof report.institutionName !== "string" || typeof report.collegeName !== "string" ||
      stage < 0 || !isRecordedAction(report.submitted)) return false;

  // ขั้นเจ้าหน้าที่วิทยาลัยเป็นข้อมูลเก่าที่อาจมีหรือไม่มีก็ได้
  if (report.staffCertification !== undefined && !isRecordedAction(report.staffCertification)) return false;
  if (stage >= 2 ? !isRecordedAction(report.presidentCertification) : report.presidentCertification !== undefined) return false;
  if (stage >= 3 ? !isRecordedAction(report.publication) : report.publication !== undefined) return false;
  normalizeGradeReportInput(report);
  return true;
}

type ReadStore = Pick<KeyValueStore, "getItem">;

function readReports(store: ReadStore): GradeReport[] {
  try {
    const raw = store.getItem(GRADE_REPORT_STORAGE_KEY);
    if (raw === null) return [];
    const reports: unknown = JSON.parse(raw);
    if (!Array.isArray(reports) || !reports.every(isStoredReport) ||
        new Set(reports.map(({ id }) => id)).size !== reports.length) {
      throw new Error("Invalid grade report storage");
    }
    return reports;
  } catch {
    throw new GradeReportError("storage", "อ่านข้อมูลรายงานผลการเรียนไม่สำเร็จ");
  }
}

/** Public reads have their own projection; raw storage is only the local mock adapter. */
export function listPublicGradeAnnouncements(store: ReadStore) {
  return readReports(store).flatMap((report) => {
    const announcement = toGradeReportAnnouncement(report);
    return announcement ? [announcement] : [];
  }).sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
}

export function listVisibleGradeReports(store: ReadStore, authority: GradeReportAuthority) {
  return readReports(store).filter((report) => canReadGradeReport(authority, report));
}

export function createGradeReportRepository({
  store, getAuthority, makeId, notify, withWriteLock = async (operation) => operation(),
}: GradeReportRepositoryOptions) {
  function persist(reports: readonly GradeReport[]) {
    try {
      store.setItem(GRADE_REPORT_STORAGE_KEY, JSON.stringify(reports));
    } catch {
      throw new GradeReportError("storage", "บันทึกรายงานผลการเรียนไม่สำเร็จ");
    }
    notify?.();
  }

  return {
    listReports() {
      return listVisibleGradeReports(store, getAuthority());
    },
    createReport(input: CreateGradeReportInput) {
      return withWriteLock(() => {
        const authority = getAuthority();
        const reports = readReports(store);
        const report = submitGradeReport(authority, makeId(), input);
        if (reports.some(({ id }) => id === report.id)) {
          throw new GradeReportError("storage", "สร้างหมายเลขรายงานผลการเรียนไม่สำเร็จ");
        }
        persist([report, ...reports]);
        return report;
      });
    },
    transitionReport(reportId: string, command: GradeReportCommand) {
      return withWriteLock(() => {
        const authority = getAuthority();
        const reports = readReports(store);
        const report = reports.find((item) => item.id === reportId);
        if (!report || !canReadGradeReport(authority, report)) {
          throw new GradeReportError("not_found", "ไม่พบรายงานผลการเรียนที่เข้าถึงได้");
        }
        const next = transitionGradeReport(authority, report, command);
        persist(reports.map((item) => item.id === reportId ? next : item));
        return next;
      });
    },
  };
}
