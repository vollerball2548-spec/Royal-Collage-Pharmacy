/**
 * เมนูสมาชิก: หน้าที่อยู่หมวดเดียวกันรวมเป็นปุ่มเดียวในแถบด้านซ้าย แล้วสลับหน้าในหมวดด้วยแท็บด้านบน
 * - ข่าวสาร → TopNav Notification Bell · ศูนย์ช่วยเหลือ → TopNav Help · ตั้งค่าบัญชี → TopNav Avatar
 */
export interface MemberNavPage {
  href: string;
  label: string;
  /** path อื่นที่นับเป็นหน้านี้ (เช่น หน้าสมัครของแต่ละหลักสูตร) */
  also?: readonly string[];
  /** ตรงตัวเท่านั้น — ไม่รวมหน้าย่อย */
  exact?: boolean;
}

export interface MemberNavItem {
  id: string;
  href: string;
  icon: string;
  label: string;
  pages: readonly MemberNavPage[];
  /** ไม่แสดงแท็บด้านบน (หน้าแรกของหมวดมีการ์ดให้เลือกอยู่แล้ว) */
  hideTabs?: boolean;
  /** path ของหมวดที่ไม่ใช่แท็บใด เช่น หน้าแรกการสมัคร */
  alsoExact?: readonly string[];
}

export const MEMBER_NAV_SECTIONS: readonly { label: string; items: readonly MemberNavItem[] }[] = [
  {
    label: "เมนูหลัก",
    items: [
      { id: "dashboard", href: "/member/dashboard", icon: "dashboard", label: "ภาพรวม", pages: [{ href: "/member/dashboard", label: "ภาพรวม", exact: true }] },
      {
        id: "member", href: "/member/passport", icon: "badge", label: "ข้อมูลสมาชิก",
        pages: [
          { href: "/member/passport", label: "Pharmacist Profile" },
          { href: "/member/membership", label: "ทะเบียนสมาชิก" },
          { href: "/member/activity-transcript", label: "Activity Transcript" },
        ],
      },
    ],
  },
  {
    label: "การสมัครและการเรียน",
    items: [
      {
        id: "apply", href: "/member/apply", icon: "edit_document", label: "การสมัคร", alsoExact: ["/member/apply"], hideTabs: true,
        pages: [
          { href: "/member/apply/training", label: "สมัครเข้ารับการฝึกอบรม", also: ["/member/apply/study", "/member/apply/diploma", "/member/apply/board", "/member/apply/entrance"] },
          { href: "/member/apply/approval", label: "สมัครสอบหนังสืออนุมัติ", also: ["/member/admission"] },
        ],
      },
      { id: "applications", href: "/member/applications", icon: "assignment", label: "ใบสมัครของฉัน", pages: [{ href: "/member/applications", label: "ใบสมัครของฉัน" }] },
      {
        id: "registration", href: "/member/registration/courses", icon: "library_add", label: "ลงทะเบียนเรียน",
        pages: [
          { href: "/member/programs", label: "หลักสูตรและรายวิชา" },
          { href: "/member/registration/courses", label: "ลงทะเบียนเรียน" },
          { href: "/member/registration", label: "สถานะการลงทะเบียน", exact: true },
        ],
      },
      {
        id: "learning", href: "/member/schedule", icon: "school", label: "การเรียน",
        pages: [
          { href: "/member/schedule", label: "ตารางเรียน" },
          { href: "/member/results", label: "ผลการเรียน / สอบระหว่างเรียน" },
          { href: "/member/credit-bank", label: "Credit Bank" },
          { href: "/member/certificates", label: "Certificate" },
          { href: "/member/pathway", label: "เส้นทางการเรียน" },
        ],
      },
    ],
  },
  {
    label: "บริการผู้เข้าศึกษา",
    items: [
      {
        id: "finance", href: "/member/finance", icon: "payments", label: "การเงิน",
        pages: [
          { href: "/member/finance", label: "การเงิน / ใบเสร็จ" },
          { href: "/member/payments", label: "รายการชำระเงินใบสมัคร" },
        ],
      },
      { id: "requests", href: "/member/requests", icon: "description", label: "คำร้อง / คำขอ", pages: [{ href: "/member/requests", label: "คำร้อง / คำขอ" }] },
    ],
  },
];

const under = (pathname: string, path: string) => pathname === path || pathname.startsWith(`${path}/`);

export function pageMatches(page: MemberNavPage, pathname: string) {
  if (page.exact) return pathname === page.href;
  return [page.href, ...(page.also ?? [])].some((path) => under(pathname, path));
}

/** แท็บของหน้าปัจจุบัน — undefined เมื่อไม่ใช่หน้าใดในเมนู */
export function activeMemberPage(item: MemberNavItem, pathname: string) {
  return item.pages.find((page) => pageMatches(page, pathname));
}

/** ปุ่มเมนูที่หน้าปัจจุบันอยู่ */
export function activeMemberNavItem(pathname: string) {
  return MEMBER_NAV_SECTIONS.flatMap((section) => section.items)
    .find((item) => item.alsoExact?.includes(pathname) || activeMemberPage(item, pathname));
}
