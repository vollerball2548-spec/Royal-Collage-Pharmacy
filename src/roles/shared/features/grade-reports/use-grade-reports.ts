"use client";

import { useMemo, useSyncExternalStore } from "react";

import { GradeReportError, type CreateGradeReportInput } from "@/domain/grade-reports";
import {
  createGradeReportRepository,
  GRADE_REPORT_STORAGE_KEY,
  listPublicGradeAnnouncements,
  listVisibleGradeReports,
} from "@/domain/grade-reports/repository";
import {
  canPublishTrainingResults,
  canSubmitGradeReports,
  isCollegePresident,
  isInstitutionAccount,
  isTrainingInstitution,
} from "@/roles/shared/features/roles/education-workflow-access";
import { readPortalSession } from "@/roles/shared/features/roles/mock-login";
import { DEFAULT_ROLE_ASSIGNMENTS, type RoleAssignment } from "@/roles/shared/features/roles/role-assignment";
import {
  normalizeStoredRoleAssignment,
  ROLE_ASSIGNMENT_STORAGE_KEY,
  useRoleAssignmentStore,
} from "@/roles/shared/features/roles/role-assignment-store";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";

const GRADE_REPORT_EVENT = "pcor:grade-reports-updated";
const SERVER_SNAPSHOT = Symbol("grade reports server");
const STORAGE_ERROR = Symbol("grade reports storage error");
const READ_ERROR = "อ่านข้อมูลรายงานผลการเรียนไม่สำเร็จ";
const LEGACY_ROLE_ASSIGNMENT_KEY = "royal-college.mock-role-assignments.v1";
type GradeReportSnapshot = string | null | typeof SERVER_SNAPSHOT | typeof STORAGE_ERROR;

function subscribe(onStoreChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === GRADE_REPORT_STORAGE_KEY || event.key === null) onStoreChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(GRADE_REPORT_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(GRADE_REPORT_EVENT, onStoreChange);
  };
}

function getSnapshot(): GradeReportSnapshot {
  try {
    return window.localStorage.getItem(GRADE_REPORT_STORAGE_KEY);
  } catch {
    return STORAGE_ERROR;
  }
}

function getServerSnapshot(): GradeReportSnapshot {
  return SERVER_SNAPSHOT;
}

function subscribeToPresidentClock(onStoreChange: () => void) {
  const interval = window.setInterval(onStoreChange, 30_000);
  return () => window.clearInterval(interval);
}

function getClockBucket() {
  return Math.floor(Date.now() / 30_000);
}

function noClockSubscription() {
  return () => {};
}

function getServerClockBucket() {
  return 0;
}

function readRoleAssignments(): readonly RoleAssignment[] {
  const stored = window.localStorage.getItem(ROLE_ASSIGNMENT_STORAGE_KEY)
    ?? window.localStorage.getItem(LEGACY_ROLE_ASSIGNMENT_KEY);
  if (stored === null) return DEFAULT_ROLE_ASSIGNMENTS;
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed)) throw new GradeReportError("storage", "อ่านข้อมูลวาระไม่สำเร็จ");
  return parsed.map((item) => {
    const assignment = normalizeStoredRoleAssignment(item);
    if (!assignment) throw new GradeReportError("storage", "อ่านข้อมูลวาระไม่สำเร็จ");
    return assignment;
  });
}

function browserGradeReportRepository() {
  return createGradeReportRepository({
    store: window.localStorage,
    getAuthority: () => {
      const session = readPortalSession({ persistMigration: false });
      const assignments = session?.role === "president" ? readRoleAssignments() : [];
      return { session, assignments, now: new Date() };
    },
    makeId: () => window.crypto.randomUUID(),
    notify: () => window.dispatchEvent(new Event(GRADE_REPORT_EVENT)),
    // Keep the read, workflow check and write together across tabs.
    withWriteLock: async (operation) => navigator.locks
      ? navigator.locks.request(GRADE_REPORT_STORAGE_KEY, { mode: "exclusive" }, operation)
      : operation(),
  });
}

async function runGradeReportWrite<T>(operation: (repository: ReturnType<typeof browserGradeReportRepository>) => Promise<T>) {
  try {
    return await operation(browserGradeReportRepository());
  } catch (error) {
    if (error instanceof GradeReportError) throw error;
    throw new GradeReportError("storage", "บันทึกรายงานผลการเรียนไม่สำเร็จ");
  }
}

function createReport(input: CreateGradeReportInput) {
  return runGradeReportWrite((repository) => repository.createReport(input));
}

function certifyByPresident(reportId: string) {
  return runGradeReportWrite((repository) => repository.transitionReport(reportId, "certifyByPresident"));
}

function publishReport(reportId: string) {
  return runGradeReportWrite((repository) => repository.transitionReport(reportId, "publishReport"));
}

export function usePublicGradeAnnouncements() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => {
    if (snapshot === SERVER_SNAPSHOT) return { announcements: [], isReady: false, error: "" };
    if (snapshot === STORAGE_ERROR) return { announcements: [], isReady: true, error: READ_ERROR };
    try {
      return {
        announcements: listPublicGradeAnnouncements({ getItem: () => snapshot }),
        isReady: true,
        error: "",
      };
    } catch {
      return { announcements: [], isReady: true, error: READ_ERROR };
    }
  }, [snapshot]);
}

export function useGradeReports() {
  const { session, isReady: sessionReady } = usePortalSession();
  const { assignments, isReady: assignmentsReady, storageError } = useRoleAssignmentStore();
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const { announcements } = usePublicGradeAnnouncements();
  const hasEducationRole = Boolean(session && (
    session.role === "teacher" || isInstitutionAccount(session) || session.role === "president" ||
    session.role === "royal_college_staff"
  ));
  const isPresident = isCollegePresident(session);
  const clockBucket = useSyncExternalStore(
    isPresident ? subscribeToPresidentClock : noClockSubscription,
    isPresident ? getClockBucket : getServerClockBucket,
    getServerClockBucket,
  );
  const isReady = snapshot !== SERVER_SNAPSHOT && sessionReady && (!isPresident || assignmentsReady);
  const { reports, error } = useMemo(() => {
    if (snapshot === SERVER_SNAPSHOT || !isReady || !hasEducationRole) return { reports: [], error: "" };
    if (snapshot === STORAGE_ERROR || (isPresident && storageError)) {
      return { reports: [], error: READ_ERROR };
    }
    try {
      return {
        reports: listVisibleGradeReports({ getItem: () => snapshot }, {
          session,
          assignments,
          now: new Date(clockBucket * 30_000),
        }),
        error: "",
      };
    } catch {
      return { reports: [], error: READ_ERROR };
    }
  }, [assignments, clockBucket, hasEducationRole, isPresident, isReady, session, snapshot, storageError]);

  return {
    reports,
    announcements,
    isReady,
    error,
    access: {
      canSubmit: canSubmitGradeReports(session),
      canViewInstitutionReports: isTrainingInstitution(session) || isInstitutionAccount(session) ||
        session?.role === "teacher",
      canPresidentCertify: isPresident,
      canPublish: canPublishTrainingResults(session),
    },
    createReport,
    certifyByPresident,
    publishReport,
  };
}
