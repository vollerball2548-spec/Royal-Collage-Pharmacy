export const ACTIVITY_CATEGORIES = [
  { id: "exam", label: "การสอบ" },
  { id: "meeting", label: "การประชุม" },
  { id: "training", label: "การฝึกอบรม" },
] as const;

export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number]["id"];

/** ปุ่มกรองที่หน้าแรกและหน้า /meeting ใช้ร่วมกัน */
export const ACTIVITY_FILTERS = [{ id: "all", label: "ทั้งหมด" }, ...ACTIVITY_CATEGORIES] as const;

export interface Meeting {
  id: string;
  title: string;
  place: string;
  startDate: string;
  endDate?: string;
  audiences: { label: string; active?: boolean }[];
  capacity: string;
  category: ActivityCategory;
  organizer: string;
  sample?: boolean;
  /** รหัสกิจกรรม CPE และหน้ารายละเอียดของสภาเภสัชกรรม (เฉพาะงานจริง) */
  code?: string;
  href?: string;
  image: string;
}

// shortcut: กิจกรรมสมมติ (วันที่/จำนวนรับ) อิงประเภทหลักสูตรที่มีในระบบ — เปลี่ยนเป็นปฏิทินจริงของราชวิทยาลัยเมื่อได้รับ
const OFFICE = "ห้องประชุมราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย อาคารมหิตลาธิเบศร กระทรวงสาธารณสุข จังหวัดนนทบุรี";

export const MEETINGS: Meeting[] = [
  // งานจริงของราชวิทยาลัย จาก web.pharmacycouncil.org/meeting (ตรวจ 24 ธ.ค. 2569)
  {
    id: "pharmacogenomics-short-2569",
    title: "การฝึกอบรมหลักสูตรการฝึกอบรมระยะสั้นผู้ประกอบวิชาชีพเภสัชกรรม ผู้ปฏิบัติงานด้านเภสัชพันธุศาสตร์และการแพทย์แม่นยำ",
    place: "สถาบันแหล่งฝึกอบรม",
    startDate: "2026-11-23",
    endDate: "2027-09-30",
    audiences: [{ label: "เภสัชกร", active: true }],
    capacity: "ไม่จำกัด",
    category: "training",
    organizer: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย",
    code: "0001-2-000-064-11-2569",
    href: "https://www.pharmacycouncil.org/index.php?option=com_registration_view&cid=80&view=eservice",
    image: "/images/careers/research.webp",
  },
  {
    id: "pharmacogenomics-workshop-2569",
    title: "การอบรมเชิงปฏิบัติการ หลักสูตรฝึกอบรมเภสัชพันธุศาสตร์และการแพทย์แม่นยำ",
    place: "โรงแรมเอเชีย กรุงเทพมหานคร",
    startDate: "2026-11-23",
    endDate: "2026-11-24",
    audiences: [{ label: "เภสัชกร", active: true }],
    capacity: "100 คน",
    category: "training",
    organizer: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย",
    code: "0001-2-000-063-11-2569",
    href: "https://www.pharmacycouncil.org/index.php?option=com_registration_view&cid=79&view=eservice",
    image: "/images/careers/research.webp",
  },
  {
    id: "residency-entrance-2570",
    title: "สอบคัดเลือกเข้ารับการฝึกอบรมเภสัชกรประจำบ้าน (Residency) สาขาเภสัชบำบัด ประจำปีการฝึกอบรม 2570",
    place: OFFICE,
    startDate: "2027-01-15",
    endDate: "2027-01-16",
    audiences: [{ label: "บุคคลทั่วไป" }, { label: "เภสัชกร", active: true }],
    capacity: "120 คน",
    category: "exam",
    organizer: "วิทยาลัยเภสัชบำบัด",
    sample: true,
    image: "/images/meetings/meeting-1.jpg",
  },
  {
    id: "short-course-cpe-2570",
    title: "เปิดรับสมัครหลักสูตรระยะสั้น 4 เดือน (CPE) ของวิทยาลัยในกำกับราชวิทยาลัยเภสัชกรรม รุ่นปี 2570",
    place: "ฝึกอบรม ณ สถาบันฝึกอบรมที่ราชวิทยาลัยรับรอง",
    startDate: "2027-02-01",
    endDate: "2027-05-31",
    audiences: [{ label: "เภสัชกร", active: true }],
    capacity: "ตามที่แต่ละสถาบันกำหนด",
    category: "training",
    organizer: "ราชวิทยาลัย",
    sample: true,
    image: "/images/meetings/meeting-2.jpg",
  },
  {
    id: "approval-exam-2570",
    title: "การสอบเพื่อหนังสืออนุมัติแสดงความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรม ประจำปี 2570",
    place: OFFICE,
    startDate: "2027-03-20",
    audiences: [{ label: "เภสัชกร", active: true }],
    capacity: "200 คน",
    category: "exam",
    organizer: "ราชวิทยาลัย",
    sample: true,
    image: "/images/meetings/meeting-3.jpg",
  },
];

export const meetingDateFormat = new Intl.DateTimeFormat("th-TH-u-ca-buddhist-nu-latn", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});
export const formatMeetingDate = (isoDate: string) => meetingDateFormat.format(new Date(isoDate));

/** today = จำนวนวันจาก useToday() — null (ยังไม่รู้วันที่ผู้ชม) ถือว่ายังไม่จบ */
export const isMeetingEnded = (meeting: Meeting, today: number | null) =>
  today !== null && today > Date.parse(meeting.endDate ?? meeting.startDate) / 86_400_000;
