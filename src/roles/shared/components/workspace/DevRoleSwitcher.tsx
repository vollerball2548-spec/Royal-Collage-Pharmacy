"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { resolvePortalLogin, savePortalSession } from "@/roles/shared/features/roles/mock-login";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";

// shortcut: ปุ่มสลับ role สำหรับ dev/ทีมทดสอบเท่านั้น (ล็อกอินบัญชีทดลองด้วยรหัส 2222 ให้อัตโนมัติ)
// ก่อนเปิดใช้งานจริง ให้ลบไฟล์นี้และบรรทัดที่เรียก <DevRoleSwitcher /> ใน TopNav และ RoleWorkspaceShell
const DEMO_ACCOUNTS = [
  { username: "student", label: "นิสิต" },
  { username: "student1", label: "นิสิตใหม่ (ผู้สมัคร ยังไม่ลงทะเบียน)" },
  { username: "teacher", label: "อาจารย์" },
  { username: "institution", label: "เจ้าหน้าที่วิทยาลัย/สถาบัน" },
  { username: "officer", label: "เจ้าหน้าที่ราชวิทยาลัย" },
  { username: "president", label: "ประธานวิทยาลัย" },
  { username: "royalpresident", label: "ประธานราชวิทยาลัย" },
  { username: "admin", label: "Super Admin" },
] as const;

const login = (username: string) => resolvePortalLogin(username, "2222");

export function DevRoleSwitcher() {
  const router = useRouter();
  const { session } = usePortalSession();
  const current = DEMO_ACCOUNTS.find((a) => login(a.username).session.userId === session?.userId);

  const switchTo = (username: string) => {
    try {
      const next = login(username);
      savePortalSession(next.session);
      router.push(next.destination);
    } catch (problem) {
      toast.error(problem instanceof Error ? problem.message : "สลับบทบาทไม่สำเร็จ");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-11 shrink-0 gap-1.5 rounded-xl border-dashed px-2.5 text-xs font-semibold"
          aria-label={`เปลี่ยน Role (ทดสอบ) ตอนนี้: ${current?.label ?? "ไม่ทราบ"}`}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-base">swap_horiz</span>
          <span className="hidden max-w-32 truncate md:inline">{current?.label ?? "เปลี่ยน Role"}</span>
          <span aria-hidden="true" className="material-symbols-outlined text-base text-muted-foreground">expand_more</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-72 max-w-[calc(100vw-1rem)] text-sm">
        <DropdownMenuLabel className="text-xs text-muted-foreground">เปลี่ยน Role (ทดสอบ) — ไม่ต้องใส่รหัส</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {DEMO_ACCOUNTS.map((account) => {
          const active = account === current;
          return (
            <DropdownMenuItem
              key={account.username}
              className="min-h-11"
              disabled={active}
              onSelect={() => switchTo(account.username)}
            >
              <span className="flex-1">{account.label}</span>
              <span className="text-xs text-muted-foreground">{active ? "ใช้งานอยู่" : account.username}</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
