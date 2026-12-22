// Law documents ported from https://pharmacy-web-olive.vercel.app/laws (scraped 2026-12-06),
// trimmed to the ones about the quality-pharmacy accreditation office (สรร.).
// "ประกาศสภาเภสัชกรรม" is empty on the reference, so it is filled with this office's
// Pharmacy Council announcements from ANNOUNCEMENTS (see LAW_CATEGORIES below).
import { ANNOUNCEMENTS } from "./mockData";

export interface LawItem {
  year: number;
  title: string;
  url: string;
}

export interface LawCategory {
  name: string;
  items: LawItem[];
}

const REFERENCE_LAWS: LawCategory[] = [
  {
    name: "พระราชบัญญัติวิชาชีพเภสัชกรรม",
    items: [
    ],
  },
  {
    name: "ข้อบังคับสภาเภสัชกรรม",
    items: [
      { year: 2562, title: "ข้อบังคับสภาเภสัชกรรม ว่าด้วยการรับรองร้านยาคุณภาพ พ.ศ. 2562", url: "https://bvirrbphqdzrtreqdrmf.supabase.co/storage/v1/object/public/uploads/laws/1782818627055_2562.PDF" },
    ],
  },
  {
    name: "กฎกระทรวง",
    items: [
    ],
  },
  {
    name: "ประกาศสภาเภสัชกรรม",
    items: [
    ],
  },
  {
    name: "กฎหมายอื่นที่เกี่ยวข้อง",
    items: [
    ],
  },
  {
    name: "คำสั่งสภาเภสัชกรรม",
    items: [
    ],
  },
  {
    name: "ระเบียบสภาเภสัชกรรม",
    items: [
    ],
  },
];

const OFFICE_ANNOUNCEMENTS: LawItem[] = ANNOUNCEMENTS.filter(
  (a) => a.title.startsWith("ประกาศสภาเภสัชกรรม") && /^\d{4}$/.test(a.date)
).map((a) => ({ year: Number(a.date), title: a.title, url: a.url }));

export const LAW_CATEGORIES: LawCategory[] = REFERENCE_LAWS.map((c) =>
  c.name === "ประกาศสภาเภสัชกรรม" && c.items.length === 0 ? { ...c, items: OFFICE_ANNOUNCEMENTS } : c
).filter((c) => c.items.length > 0);
