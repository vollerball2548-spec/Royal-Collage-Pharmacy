"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

import {
  ANNOUNCEMENT_STORAGE_KEY,
  AnnouncementError,
  canManageAnnouncements,
  createAnnouncementRepository,
  listPublicAnnouncements,
  mergeNewSeedAnnouncements,
  type Announcement,
  type CreateAnnouncementInput,
} from "@/domain/announcements";
import { readPortalSession } from "@/roles/shared/features/roles/mock-login";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";

const ANNOUNCEMENT_EVENT = "pcor:announcements-updated";
const SERVER_SNAPSHOT = Symbol("announcement server");
const STORAGE_ERROR = Symbol("announcement storage error");
const READ_ERROR = "อ่านข้อมูลประกาศไม่สำเร็จ";
type AnnouncementSnapshot = string | null | typeof SERVER_SNAPSHOT | typeof STORAGE_ERROR;

function subscribe(onStoreChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === ANNOUNCEMENT_STORAGE_KEY || event.key === null) onStoreChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(ANNOUNCEMENT_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(ANNOUNCEMENT_EVENT, onStoreChange);
  };
}

function getSnapshot(): AnnouncementSnapshot {
  try {
    return window.localStorage.getItem(ANNOUNCEMENT_STORAGE_KEY);
  } catch {
    return STORAGE_ERROR;
  }
}

function getServerSnapshot(): AnnouncementSnapshot {
  return SERVER_SNAPSHOT;
}

function browserAnnouncementRepository() {
  return createAnnouncementRepository({
    store: window.localStorage,
    getSession: () => readPortalSession({ persistMigration: false }),
    makeId: () => window.crypto.randomUUID(),
    notify: () => window.dispatchEvent(new Event(ANNOUNCEMENT_EVENT)),
    withWriteLock: async (operation) => navigator.locks
      ? navigator.locks.request(`${ANNOUNCEMENT_STORAGE_KEY}:write`, { mode: "exclusive" }, operation)
      : operation(),
  });
}

async function runAnnouncementWrite<T>(operation: (repository: ReturnType<typeof browserAnnouncementRepository>) => Promise<T>) {
  try {
    return await operation(browserAnnouncementRepository());
  } catch (error) {
    if (error instanceof AnnouncementError) throw error;
    throw new AnnouncementError("storage", "บันทึกประกาศไม่สำเร็จ");
  }
}

function createAnnouncement(input: CreateAnnouncementInput) {
  return runAnnouncementWrite((repository) => repository.createAnnouncement(input));
}

function updateAnnouncement(id: string, input: CreateAnnouncementInput) {
  return runAnnouncementWrite((repository) => repository.updateAnnouncement(id, input));
}

function removeAnnouncement(id: string) {
  return runAnnouncementWrite((repository) => repository.removeAnnouncement(id));
}

let seedMergeDone = false;
function useMergeNewSeeds() {
  useEffect(() => {
    if (seedMergeDone) return;
    seedMergeDone = true;
    try {
      if (mergeNewSeedAnnouncements(window.localStorage)) window.dispatchEvent(new Event(ANNOUNCEMENT_EVENT));
    } catch {
      // ข้อมูลเดิมเสีย/อ่านไม่ได้ — ปล่อยให้ hook แสดงข้อผิดพลาดตามปกติ
    }
  }, []);
}

/** ประกาศสาธารณะสำหรับหน้า Landing Page */
export function usePublicAnnouncements() {
  useMergeNewSeeds();
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => {
    if (snapshot === SERVER_SNAPSHOT) return { announcements: [] as Announcement[], isReady: false, error: "" };
    if (snapshot === STORAGE_ERROR) return { announcements: [] as Announcement[], isReady: true, error: READ_ERROR };
    try {
      return {
        announcements: listPublicAnnouncements({ getItem: () => snapshot }),
        isReady: true,
        error: "",
      };
    } catch {
      return { announcements: [] as Announcement[], isReady: true, error: READ_ERROR };
    }
  }, [snapshot]);
}

/** ระบบจัดการประกาศหลังบ้าน — ใช้ร่วมกันทั้งพอร์ทัลเจ้าหน้าที่และผู้ดูแลระบบ */
export function useAnnouncementManager() {
  useMergeNewSeeds();
  const { session, isReady: sessionReady } = usePortalSession();
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isReady = snapshot !== SERVER_SNAPSHOT && sessionReady;
  const { announcements, error } = useMemo(() => {
    if (snapshot === SERVER_SNAPSHOT || !isReady) return { announcements: [] as Announcement[], error: "" };
    if (snapshot === STORAGE_ERROR) return { announcements: [] as Announcement[], error: READ_ERROR };
    try {
      return {
        announcements: listPublicAnnouncements({ getItem: () => snapshot }),
        error: "",
      };
    } catch {
      return { announcements: [] as Announcement[], error: READ_ERROR };
    }
  }, [isReady, snapshot]);

  return {
    announcements,
    isReady,
    error,
    canManage: canManageAnnouncements(session),
    createAnnouncement,
    updateAnnouncement,
    removeAnnouncement,
  };
}
