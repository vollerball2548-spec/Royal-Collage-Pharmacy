import type { KeyValueStore } from "@/data/applications/repository";
import type { MasterData } from "@/domain/master-data/model";
import { migrateMasterData } from "@/domain/master-data/migrate";
import { seedMasterData } from "@/domain/master-data/seed";

/** Data layer ของ Master Data — UI เรียกผ่าน interface นี้ เปลี่ยนเป็น API ได้โดยไม่แก้หน้าจอ */
export interface MasterDataRepository {
  load(): Promise<MasterData>;
  save(data: MasterData): Promise<void>;
}

export const MASTER_DATA_KEY = "pcor_master_data_v1";
export const MASTER_DATA_EVENT = "pcor:master-data-updated";

function isMasterData(value: unknown): value is MasterData {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return data.version === 1 && ["colleges", "units", "programs", "subjects", "rounds", "audit"].every((key) => Array.isArray(data[key]));
}

export class LocalMasterDataRepository implements MasterDataRepository {
  constructor(private readonly store: KeyValueStore, private readonly notify: () => void = () => {}) {}

  async load() {
    const raw = this.store.getItem(MASTER_DATA_KEY);
    if (!raw) return seedMasterData();
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isMasterData(parsed)) return seedMasterData();
      const migrated = migrateMasterData(parsed, new Date().toISOString());
      // บันทึกผล migrate ครั้งเดียว (มี audit "data.migrate") — ข้อมูลที่เจ้าหน้าที่แก้ไว้ยังอยู่ครบ
      if (migrated.data !== parsed) await this.save(migrated.data);
      return migrated.data;
    } catch {
      return seedMasterData();
    }
  }

  async save(data: MasterData) {
    if (!isMasterData(data)) throw new Error("ข้อมูลหลักไม่ถูกต้อง");
    this.store.setItem(MASTER_DATA_KEY, JSON.stringify(data));
    this.notify();
  }
}

export function browserMasterDataRepository() {
  return new LocalMasterDataRepository(window.localStorage, () => window.dispatchEvent(new Event(MASTER_DATA_EVENT)));
}
