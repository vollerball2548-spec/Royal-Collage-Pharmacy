import type { KeyValueStore } from "@/data/applications/repository";

/**
 * Notification Adapter — จุดเดียวที่ระบบส่งอีเมลแจ้งผู้สมัคร
 * รอบนี้ใช้ MockNotificationAdapter (เก็บลง outbox ในเบราว์เซอร์) — ยังไม่มีการส่งอีเมลจริง
 */
export interface NotificationMessage {
  to: string;
  subject: string;
  body: string;
  /** อ้างอิงใบสมัคร/เหตุการณ์ เพื่อไม่ให้ส่งซ้ำ */
  reference: string;
}

export interface SentNotification extends NotificationMessage {
  adapter: string;
  sentAt: string;
}

export interface NotificationAdapter {
  readonly name: string;
  send(message: NotificationMessage): Promise<SentNotification>;
}

export const NOTIFICATION_OUTBOX_KEY = "pcor_notification_outbox_v1";

export class MockNotificationAdapter implements NotificationAdapter {
  readonly name = "mock-email";

  constructor(private readonly store: KeyValueStore, private readonly now: () => string = () => new Date().toISOString()) {}

  async send(message: NotificationMessage) {
    if (!message.to.trim()) throw new Error("ไม่มีอีเมลผู้รับ");
    const sent: SentNotification = { ...message, adapter: this.name, sentAt: this.now() };
    let outbox: SentNotification[] = [];
    try {
      const parsed: unknown = JSON.parse(this.store.getItem(NOTIFICATION_OUTBOX_KEY) ?? "[]");
      if (Array.isArray(parsed)) outbox = parsed as SentNotification[];
    } catch {
      outbox = [];
    }
    this.store.setItem(NOTIFICATION_OUTBOX_KEY, JSON.stringify([sent, ...outbox].slice(0, 200)));
    return sent;
  }
}

// shortcut: outbox ในเบราว์เซอร์แทนอีเมลจริง — เปลี่ยนเป็น adapter ของผู้ให้บริการอีเมลเมื่อมี backend
export function browserNotificationAdapter(): NotificationAdapter {
  return new MockNotificationAdapter(window.localStorage);
}
