// Mockup events for the home page; each card opens the public admission page.
export interface Meeting {
  id: string;
  day: string;
  month: string;
  title: string;
  place: string;
  dates: string;
  audiences: { label: string; active?: boolean }[];
  capacity: string;
  category: string;
  image: string;
}

// shortcut: กิจกรรมสมมติ (วันที่/จำนวนรับ) อิงประเภทหลักสูตรที่มีในระบบ — เปลี่ยนเป็นปฏิทินจริงของราชวิทยาลัยเมื่อได้รับ
const OFFICE = "ห้องประชุมราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย อาคารมหิตลาธิเบศร กระทรวงสาธารณสุข จังหวัดนนทบุรี";

export const MEETINGS: Meeting[] = [
  {
    id: "residency-entrance-2570",
    day: "15",
    month: "ม.ค.",
    title: "สอบคัดเลือกเข้ารับการฝึกอบรมเภสัชกรประจำบ้าน (Residency) สาขาเภสัชบำบัด ประจำปีการฝึกอบรม 2570",
    place: OFFICE,
    dates: "15 ม.ค. 2570 - 16 ม.ค. 2570",
    audiences: [{ label: "บุคคลทั่วไป" }, { label: "เภสัชกร", active: true }],
    capacity: "120 คน",
    category: "วิทยาลัยเภสัชบำบัด",
    image: "/images/meetings/meeting-1.jpg",
  },
  {
    id: "short-course-cpe-2570",
    day: "1",
    month: "ก.พ.",
    title: "เปิดรับสมัครหลักสูตรระยะสั้น 4 เดือน (CPE) ของวิทยาลัยในกำกับราชวิทยาลัยเภสัชกรรม รุ่นปี 2570",
    place: "ฝึกอบรม ณ สถาบันฝึกอบรมที่ราชวิทยาลัยรับรอง",
    dates: "01 ก.พ. 2570 - 31 พ.ค. 2570",
    audiences: [{ label: "เภสัชกร", active: true }],
    capacity: "ตามที่แต่ละสถาบันกำหนด",
    category: "ราชวิทยาลัย",
    image: "/images/meetings/meeting-2.jpg",
  },
  {
    id: "approval-exam-2570",
    day: "20",
    month: "มี.ค.",
    title: "การสอบเพื่อหนังสืออนุมัติแสดงความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรม ประจำปี 2570",
    place: OFFICE,
    dates: "20 มี.ค. 2570",
    audiences: [{ label: "เภสัชกร", active: true }],
    capacity: "200 คน",
    category: "ราชวิทยาลัย",
    image: "/images/meetings/meeting-3.jpg",
  },
];
