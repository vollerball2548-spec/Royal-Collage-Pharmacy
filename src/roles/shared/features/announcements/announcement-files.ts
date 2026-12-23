"use client";

import { useEffect, useState } from "react";

import { attachmentStorage } from "@/data/attachments/attachment-store";
import type { AnnouncementAttachment } from "@/domain/announcements";

// ไฟล์จากหลังบ้านเก็บใน attachment store (มีแค่ ref) — เปิดเป็น blob ในแท็บใหม่
export async function openAttachment(attachment: AnnouncementAttachment) {
  if (attachment.url) {
    window.open(attachment.url, "_blank", "noopener");
    return;
  }
  if (!attachment.ref) throw new Error("ไม่พบไฟล์แนบของประกาศ");
  const url = URL.createObjectURL(await attachmentStorage.get(attachment.ref));
  window.open(url, "_blank", "noopener");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** src ของรูปประกาศ: ลิงก์สาธารณะใช้ได้ทันที, รูปที่อัปโหลดจากหลังบ้าน (ref) โหลดจาก attachment store */
export function useAnnouncementImageSrc(image?: AnnouncementAttachment) {
  const ref = image?.url ? undefined : image?.ref;
  const [loaded, setLoaded] = useState<{ ref: string; src: string }>();

  useEffect(() => {
    if (!ref) return;
    let objectUrl: string | undefined;
    let alive = true;
    attachmentStorage
      .get(ref)
      .then((blob) => {
        if (!alive) return;
        objectUrl = URL.createObjectURL(blob);
        setLoaded({ ref, src: objectUrl });
      })
      .catch(() => undefined); // รูปหาย (คนละเครื่อง/ล้างข้อมูล) → ใช้รูปสำรอง
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [ref]);

  if (image?.url) return image.url;
  return ref && loaded?.ref === ref ? loaded.src : undefined;
}
