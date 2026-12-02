"use client";

import { useEffect } from "react";

export const UNSAVED_CHANGES_MESSAGE = "มีข้อมูลในใบสมัครที่ยังไม่ได้บันทึก ต้องการออกจากหน้านี้หรือไม่?\n(กด \"บันทึกร่าง\" ก่อนเพื่อเก็บข้อมูลไว้)";

/** คลิกลิงก์นี้แล้วจะออกจากหน้าปัจจุบันหรือไม่ (ไม่นับเปิดแท็บใหม่ ลิงก์ภายนอก หรือ #anchor ในหน้าเดียวกัน) */
export function leavesPage(event: Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "defaultPrevented">, anchor: HTMLAnchorElement, current: Pick<Location, "origin" | "pathname" | "search">) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if ((anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return false;
  const url = new URL(anchor.href, current.origin);
  if (url.origin !== current.origin) return false;
  return url.pathname !== current.pathname || url.search !== current.search;
}

/**
 * กันข้อมูลหายเมื่อยังมีการแก้ไขที่ไม่ได้บันทึก:
 * - ปิด/รีเฟรชแท็บ → beforeunload ของเบราว์เซอร์
 * - คลิกเมนู/ลิงก์ในแอป (next/link) → window.confirm ก่อนเปลี่ยน route
 * ไม่มีข้อมูลค้าง (dirty = false) → ไม่ติดตั้ง listener เลย จึงไม่มี dialog
 * shortcut: ปุ่ม Back/Forward ของเบราว์เซอร์ (popstate) ยังไม่กัน — App Router ไม่มี API ยกเลิกการเปลี่ยน route
 */
export function useUnsavedChangesGuard(dirty: boolean, message = UNSAVED_CHANGES_MESSAGE) {
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    // capture บน document ทำงานก่อน onClick ของ next/link (React ฟังที่ root) จึงหยุดการเปลี่ยน route ได้
    const onClick = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || !leavesPage(event, anchor, window.location)) return;
      if (!window.confirm(message)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, message]);
}
