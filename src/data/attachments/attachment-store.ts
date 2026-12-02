/**
 * Attachment Adapter — เก็บไฟล์จริง (binary) แยกจากข้อมูลใบสมัคร
 * ใบสมัครใน localStorage เก็บเฉพาะ metadata + `ref` (เช่น "pcor-file:<uuid>")
 * ย้ายไป cloud storage/API ได้โดยเพิ่ม adapter ใหม่ที่ implement interface นี้
 * (แนวคิดจาก attachment-store ของโปรเจกต์เพื่อน เขียนใหม่ให้เข้ากับ data layer ของระบบหลัก)
 */
export interface AttachmentStorage {
  readonly name: string;
  /** เก็บไฟล์แล้วคืน reference ที่ใช้อ้างอิงในใบสมัคร */
  put(file: Blob): Promise<string>;
  get(ref: string): Promise<Blob>;
  remove(ref: string): Promise<void>;
  /** ไฟล์ทั้งหมดที่เก็บไว้ (สำหรับหา orphan) — storedAt ว่างได้สำหรับระเบียนรุ่นแรก */
  list(): Promise<StoredAttachmentInfo[]>;
}

export interface StoredAttachmentInfo {
  ref: string;
  storedAt?: string;
}

export const ATTACHMENT_REF_PREFIX = "pcor-file:";
export const ATTACHMENT_DB_NAME = "pcor_attachments_v1";
export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const ATTACHMENT_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;
const STORE_NAME = "files";

export function isAttachmentRef(value: unknown): value is string {
  return typeof value === "string" && /^pcor-file:[a-zA-Z0-9-]+$/.test(value);
}

/** ตรวจก่อนเก็บ — ขอบเขตความเชื่อถือ (ไฟล์จากเครื่องผู้ใช้) */
export function assertStorableFile(file: Blob) {
  if (!(ATTACHMENT_TYPES as readonly string[]).includes(file.type)) throw new Error("รองรับเฉพาะไฟล์ PDF, JPG และ PNG");
  if (file.size <= 0 || file.size > ATTACHMENT_MAX_BYTES) throw new Error("ไฟล์ต้องมีขนาดไม่เกิน 10 MB");
}

function request<T>(run: (store: IDBObjectStore) => IDBRequest<T>, mode: IDBTransactionMode, factory: IDBFactory): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = factory.open(ATTACHMENT_DB_NAME, 1);
    open.onupgradeneeded = () => {
      if (!open.result.objectStoreNames.contains(STORE_NAME)) open.result.createObjectStore(STORE_NAME);
    };
    open.onblocked = () => reject(new Error("กรุณาปิดแท็บ P-COR อื่นแล้วลองใหม่"));
    open.onerror = () => reject(new Error("เปิดพื้นที่เก็บไฟล์ในเบราว์เซอร์ไม่ได้"));
    open.onsuccess = () => {
      const database = open.result;
      const transaction = database.transaction(STORE_NAME, mode);
      const result = run(transaction.objectStore(STORE_NAME));
      transaction.oncomplete = () => { database.close(); resolve(result.result); };
      transaction.onerror = transaction.onabort = () => {
        database.close();
        reject(new Error(mode === "readwrite" ? "เก็บไฟล์ไม่ได้ พื้นที่เบราว์เซอร์อาจเต็ม" : "อ่านไฟล์แนบไม่ได้"));
      };
    };
  });
}

export class IndexedDbAttachmentStorage implements AttachmentStorage {
  readonly name = "indexeddb";

  constructor(
    private readonly factory: () => IDBFactory = () => indexedDB,
    private readonly newId: () => string = () => crypto.randomUUID(),
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  async put(file: Blob) {
    assertStorableFile(file);
    const ref = `${ATTACHMENT_REF_PREFIX}${this.newId()}`;
    const record: StoredAttachment = { blob: file, storedAt: this.now() };
    await request((store) => store.put(record, ref), "readwrite", this.factory());
    return ref;
  }

  async get(ref: string) {
    if (!isAttachmentRef(ref)) throw new Error("ข้อมูลไฟล์แนบไม่ถูกต้อง");
    const blob = blobOf(await request((store) => store.get(ref) as IDBRequest<unknown>, "readonly", this.factory()));
    if (!blob) throw new Error("ไม่พบไฟล์ในเบราว์เซอร์นี้ (ไฟล์อยู่ในเครื่องที่แนบเท่านั้น)");
    return blob;
  }

  async remove(ref: string) {
    if (!isAttachmentRef(ref)) return;
    await request((store) => store.delete(ref), "readwrite", this.factory());
  }

  async list() {
    const keys = await request((store) => store.getAllKeys(), "readonly", this.factory());
    const values = await request((store) => store.getAll() as IDBRequest<unknown[]>, "readonly", this.factory());
    return keys.flatMap((key, index): StoredAttachmentInfo[] => {
      if (!isAttachmentRef(key)) return [];
      const value = values[index] as Partial<StoredAttachment> | undefined;
      return [{ ref: key, ...(typeof value?.storedAt === "string" ? { storedAt: value.storedAt } : {}) }];
    });
  }
}

/** ระเบียนใน IndexedDB: ไฟล์ + เวลาที่เก็บ (ใช้ตัดสินว่าไฟล์ที่ไม่มีใบสมัครอ้างถึง "เก่าพอ" จะลบได้) */
interface StoredAttachment {
  blob: Blob;
  storedAt: string;
}

/** ระเบียนรุ่นแรกเก็บ Blob ตรง ๆ — อ่านได้ทั้งสองแบบ */
function blobOf(value: unknown) {
  if (value instanceof Blob) return value;
  const blob = (value as Partial<StoredAttachment> | undefined)?.blob;
  return blob instanceof Blob ? blob : undefined;
}

// shortcut: ไฟล์อยู่ใน IndexedDB ของเบราว์เซอร์ที่แนบเท่านั้น (เครื่องอื่นเปิดไม่ได้) — เปลี่ยนเป็น adapter ของ storage จริงเมื่อมี backend
export const attachmentStorage: AttachmentStorage = new IndexedDbAttachmentStorage();
