import { describe, expect, it } from "vitest";

import { ATTACHMENT_MAX_BYTES, IndexedDbAttachmentStorage, isAttachmentRef } from "./attachment-store";

/** IndexedDB จำลองแบบน้อยที่สุด (ไม่เพิ่ม dependency) — การทดสอบ browser ใช้ IndexedDB จริง */
function fakeIndexedDb() {
  const files = new Map<IDBValidKey, unknown>();
  let closed = 0;
  const factory = {
    open: () => {
      const open = {} as IDBOpenDBRequest & { result: IDBDatabase };
      const database = {
        objectStoreNames: { contains: () => true },
        close: () => { closed += 1; },
        transaction: () => {
          const transaction = {} as IDBTransaction;
          const done = <T,>(result: T) => {
            queueMicrotask(() => transaction.oncomplete?.(new Event("complete")));
            return { result } as IDBRequest<T>;
          };
          transaction.objectStore = () => ({
            put: (value: unknown, key: IDBValidKey) => { files.set(key, value); return done(key); },
            get: (key: IDBValidKey) => done(files.get(key)),
            delete: (key: IDBValidKey) => { files.delete(key); return done(undefined); },
            getAllKeys: () => done([...files.keys()]),
            getAll: () => done([...files.values()]),
          }) as unknown as IDBObjectStore;
          return transaction;
        },
      };
      queueMicrotask(() => { Object.defineProperty(open, "result", { value: database }); open.onsuccess?.(new Event("success")); });
      return open;
    },
  } as unknown as IDBFactory;
  return { factory, files, closed: () => closed };
}

describe("IndexedDbAttachmentStorage", () => {
  it("เก็บไฟล์เป็น binary แล้วคืน ref สั้น ๆ — อ่านกลับได้ และลบได้", async () => {
    const db = fakeIndexedDb();
    const storage = new IndexedDbAttachmentStorage(() => db.factory, () => "abc-123", () => "2026-11-27T00:00:00.000Z");
    const pdf = new File([new Uint8Array(2048)], "evidence.pdf", { type: "application/pdf" });

    const ref = await storage.put(pdf);
    expect(ref).toBe("pcor-file:abc-123");
    expect(isAttachmentRef(ref)).toBe(true);
    expect(db.files.get(ref)).toEqual({ blob: pdf, storedAt: "2026-11-27T00:00:00.000Z" });
    expect((await storage.get(ref)).size).toBe(2048);
    expect(await storage.list()).toEqual([{ ref, storedAt: "2026-11-27T00:00:00.000Z" }]);

    await storage.remove(ref);
    expect(db.files.size).toBe(0);
    await expect(storage.get(ref)).rejects.toThrow("ไม่พบไฟล์");
    expect(db.closed()).toBe(6);
  });

  it("อ่านระเบียนรุ่นแรกที่เก็บ Blob ตรง ๆ ได้ และ list ไม่มี storedAt", async () => {
    const db = fakeIndexedDb();
    const legacy = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    db.files.set("pcor-file:legacy-1", legacy);
    db.files.set("not-a-ref", legacy);
    const storage = new IndexedDbAttachmentStorage(() => db.factory);
    expect(await storage.get("pcor-file:legacy-1")).toBe(legacy);
    expect(await storage.list()).toEqual([{ ref: "pcor-file:legacy-1" }]);
  });

  it("ปฏิเสธไฟล์ผิดชนิด ไฟล์ว่าง และไฟล์เกินขนาด โดยไม่เขียนอะไรลงพื้นที่เก็บ", async () => {
    const db = fakeIndexedDb();
    const storage = new IndexedDbAttachmentStorage(() => db.factory);
    await expect(storage.put(new File(["x"], "a.exe", { type: "application/x-msdownload" }))).rejects.toThrow("PDF");
    await expect(storage.put(new File([], "empty.pdf", { type: "application/pdf" }))).rejects.toThrow("10 MB");
    await expect(storage.put(new File([new Uint8Array(ATTACHMENT_MAX_BYTES + 1)], "big.pdf", { type: "application/pdf" }))).rejects.toThrow("10 MB");
    expect(db.files.size).toBe(0);
  });

  it("ไม่ยอมอ่าน reference ที่ไม่ใช่รูปแบบของระบบ", async () => {
    const storage = new IndexedDbAttachmentStorage(() => fakeIndexedDb().factory);
    await expect(storage.get("data:text/html;base64,PHNjcmlwdD4=")).rejects.toThrow("ไม่ถูกต้อง");
  });
});
