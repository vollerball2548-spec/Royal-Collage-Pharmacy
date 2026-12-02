import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { leavesPage, useUnsavedChangesGuard } from "./use-unsaved-changes";

/** ลิงก์เมนูแบบ next/link: onClick ของ React ทำหน้าที่เปลี่ยน route (router.push) */
function Page({ dirty, onNavigate }: { dirty: boolean; onNavigate: () => void }) {
  useUnsavedChangesGuard(dirty);
  return (
    <nav>
      <a href="/member/dashboard" onClick={(event) => { event.preventDefault(); onNavigate(); }}>ภาพรวม</a>
      <a href="#steps">ข้ามไปขั้นตอน</a>
    </nav>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("unsaved-change protection", () => {
  it("asks before an in-app route change when there are unsaved edits, and stays when cancelled", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const onNavigate = vi.fn();
    render(<Page dirty onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole("link", { name: "ภาพรวม" }));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("ยังไม่ได้บันทึก"));
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("navigates when the user confirms leaving", () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const onNavigate = vi.fn();
    render(<Page dirty onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole("link", { name: "ภาพรวม" }));
    expect(onNavigate).toHaveBeenCalledOnce();
  });

  it("shows no dialog when nothing is pending", () => {
    const confirm = vi.spyOn(window, "confirm");
    const onNavigate = vi.fn();
    render(<Page dirty={false} onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole("link", { name: "ภาพรวม" }));
    expect(confirm).not.toHaveBeenCalled();
    expect(onNavigate).toHaveBeenCalledOnce();
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(false);
  });

  it("warns on refresh / close tab only while dirty", () => {
    render(<Page dirty onNavigate={() => {}} />);
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
  });

  it("ignores same-page anchors, new tabs and modified clicks", () => {
    const here = { origin: "http://localhost:3000", pathname: "/member/applications/A", search: "" };
    const plain = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };
    const link = (href: string, target = "") => Object.assign(document.createElement("a"), { href: new URL(href, here.origin).href, target });
    expect(leavesPage(plain, link("/member/dashboard"), here)).toBe(true);
    expect(leavesPage(plain, link("/member/applications/A#steps"), here)).toBe(false);
    expect(leavesPage(plain, link("/member/dashboard", "_blank"), here)).toBe(false);
    expect(leavesPage({ ...plain, ctrlKey: true }, link("/member/dashboard"), here)).toBe(false);
    expect(leavesPage(plain, link("https://example.org/"), here)).toBe(false);
  });
});
