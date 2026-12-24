export interface BoardMember {
  id: string;
  role: string;
  title: string;
  department: string;
}

export interface ConferenceItem {
  id: string;
  title: string;
  day: string;
  month: string;
  date: string;
  format: "Online (Zoom)" | "On-site" | "Hybrid";
  cpeCredits: string;
  status: "เปิดรับสมัคร" | "เร็วๆ นี้" | "ปิดรับสมัครแล้ว";
  audience: string;
  image: string;
  url: string;
}

export type CouncilChannelId =
  | "website"
  | "facebook"
  | "line"
  | "email"
  | "tiktok"
  | "youtube"
  | "map"
  | "phone";

export interface CouncilChannel {
  id: CouncilChannelId;
  label: string;
  href: string;
}

export interface FooterLinkItem {
  label: string;
  description: string;
  href: string;
  external?: boolean;
}

const PAPC_BASE = "https://papc.pharmacycouncil.org";

// ข้อมูลติดต่อตาม institutionInfo (src/roles/shared/data/index.ts) — โทร 0 2591 9992 กด 7 = ราชวิทยาลัย
export const CONTACT_INFO = {
  officeName: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย ",
  addressLine1: "อาคารมหิตลาธิเบศร ชั้น 8 กระทรวงสาธารณสุข",
  addressLine2: "เลขที่ 88/19 หมู่ 4 ถนนติวานนท์ ตำบลตลาดขวัญ อำเภอเมือง จังหวัดนนทบุรี 11000",
  phoneLabel: "0 2591 9992 กด 7",
  phoneHref: "tel:025919992",
  email: "royalcollegerx@pharmacycouncil.org",
  copyrightText: "© 2569 ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย",
  officeChannels: [
    { id: "website", label: "เว็บไซต์สภาเภสัชกรรม", href: "https://www.pharmacycouncil.org/" },
    {
      id: "email",
      label: "อีเมลราชวิทยาลัยเภสัชกรรม",
      href: "mailto:royalcollegerx@pharmacycouncil.org",
    },
    {
      id: "map",
      label: "แผนที่ อาคารมหิตลาธิเบศร กระทรวงสาธารณสุข",
      href: "https://goo.gl/maps/Mgp11xjThW5DMjFJA",
    },
    { id: "phone", label: "โทรศัพท์ราชวิทยาลัยเภสัชกรรม 0 2591 9992 กด 7", href: "tel:025919992" },
  ] as CouncilChannel[],
  relatedLinks: [
    {
      label: "เกี่ยวกับราชวิทยาลัย",
      description: "ประวัติ วิสัยทัศน์ และคณะกรรมการ",
      href: "/#about",
    },
    { label: "วิทยาลัยในกำกับ", description: "รายชื่อวิทยาลัยเฉพาะทาง", href: "/#colleges" },
    {
      label: "ข้อมูลการฝึกอบรม",
      description: "วิทยาลัย เอกสาร และประกาศการฝึกอบรม",
      href: "/training",
    },
    {
      label: "งานบริการออนไลน์",
      description: "ลงทะเบียนเรียน ผลสอบ ชำระค่าธรรมเนียม",
      href: "/service",
    },
    {
      label: "ประกาศและดาวน์โหลด",
      description: "ประกาศ ระเบียบ และแบบฟอร์ม",
      href: "/announcements",
    },
    {
      label: "ประกาศผลการฝึกอบรม",
      description: "รายชื่อผู้ผ่านการฝึกอบรม",
      href: "/announcements/training-results",
    },
    { label: "ติดต่อเรา", description: "ติดต่อราชวิทยาลัย", href: "/contact" },
  ] as FooterLinkItem[],
  policyLinks: [
    { label: "ข้อตกลงการใช้งาน", description: "Terms of Use", href: "/terms" },
  ] as FooterLinkItem[],
};

export const HERO_STATS = [
  { label: "ร้านยาคุณภาพในระบบ", value: "4,000+", detail: "ครอบคลุมทุกจังหวัดทั่วประเทศ" },
  { label: "เกณฑ์มาตรฐาน GPP", value: "40 ข้อ", detail: "5 หมวดมาตรฐาน + งานคุณภาพ" },
  { label: "ประกาศรับรองปี 2569", value: "92 ฉบับ", detail: "รับรองรายใหม่และต่ออายุต่อเนื่อง" },
  { label: "อายุการรับรอง", value: "3 ปี", detail: "พร้อมระบบตรวจรักษามาตรฐานต่อเนื่อง" },
];

export const ABOUT_HISTORY = [
  "อาศัยอำนาจตามความในมาตรา 23 วรรคหนึ่ง (4) (ค) และ (ด) ประกอบกับมาตรา 27 วรรคหนึ่ง (1) แห่งพระราชบัญญัติวิชาชีพเภสัชกรรม พ.ศ. 2537 คณะกรรมการสภาเภสัชกรรม โดยความเห็นชอบของสภานายกพิเศษ จึงออกข้อบังคับว่าด้วยการรับรองคุณภาพการประกอบวิชาชีพเภสัชกรรมในร้านยา พ.ศ. 2558 (มีผลบังคับตั้งแต่วันที่ 25 พฤศจิกายน พ.ศ. 2558 เป็นต้นไป แทนข้อบังคับฉบับ พ.ศ. 2546)",
  "ให้มีสำนักงานขึ้นในสภาเภสัชกรรม ชื่อว่า “สำนักงานรับรองคุณภาพร้านยา” ชื่อย่อ “สรร.” ภาษาอังกฤษ “The Office of Pharmacy Accreditation (Thailand)” ชื่อย่อ “P.A.” เพื่อเป็นองค์กรประสานและดำเนินการเกี่ยวกับการรับรองคุณภาพในการประกอบวิชาชีพเภสัชกรรมในร้านยา รวมถึงการพัฒนาสมรรถนะและความพร้อมของผู้ประกอบวิชาชีพเภสัชกรรมในร้านยา",
  "สำนักงานฯ มีอำนาจหน้าที่สำคัญ 12 ประการ ได้แก่ ประสานและดำเนินการเยี่ยมประเมินรับรองคุณภาพร้านยา, กำหนดและปรับปรุงมาตรฐานการประกอบวิชาชีพเภสัชกรรมในร้านยา, ออกเกียรติบัตรรับรองคุณภาพร้านยา, จัดประชุมวิชาการและการศึกษาต่อเนื่อง, พัฒนาและขึ้นทะเบียนผู้เยี่ยมประเมิน และรายงานผลการดำเนินงานต่อสภาเภสัชกรรม",
];

export const VISION_MISSION = {
  vision:
    "เป็นองค์กรหลักของสภาเภสัชกรรมในการประสานและรับรองคุณภาพการประกอบวิชาชีพเภสัชกรรมในร้านยา พร้อมพัฒนาสมรรถนะเภสัชกรชุมชนให้ประชาชนได้รับบริการด้านยาที่ปลอดภัยและได้มาตรฐาน",
  missions: [
    "ประสานและดำเนินการในการเยี่ยมประเมินและการรับรองคุณภาพร้านยา รวมถึงการพัฒนาสมรรถนะและความพร้อมในการประกอบวิชาชีพเภสัชกรรมในร้านยา",
    "กำหนดและปรับปรุงมาตรฐานการประกอบวิชาชีพเภสัชกรรมในร้านยา โดยความเห็นชอบของคณะกรรมการสภาเภสัชกรรม และพัฒนารูปแบบการประเมินให้เหมาะสมเป็นระยะๆ",
    "สรุปผลการเยี่ยมประเมินนำเสนอคณะกรรมการพิจารณารับรอง ออกเกียรติบัตรรับรองคุณภาพร้านยา และขึ้นทะเบียนผู้เยี่ยมประเมินของสำนักงานฯ",
    "เผยแพร่ ประชาสัมพันธ์ ให้คำปรึกษา รวมถึงจัดประชุมทางวิชาการและการศึกษาต่อเนื่องเพื่อส่งเสริมการปฏิบัติทางเภสัชกรรมที่ดีในร้านยา (GPP)",
  ],
};

export const BOARD_MEMBERS: BoardMember[] = [
  {
    id: "b1",
    role: "ประธานกรรมการ",
    title: "รศ.ภญ.ธิดา นิงสานนท์",
    department: "คณะกรรมการรับรองคุณภาพร้านยา สภาเภสัชกรรม",
  },
  {
    id: "b2",
    role: "รองประธานกรรมการ",
    title: "รศ.(พิเศษ)ภก.กิตติ พิทักษ์นิตินันท์",
    department: "คณะกรรมการรับรองคุณภาพร้านยา สภาเภสัชกรรม",
  },
  {
    id: "b3",
    role: "กรรมการ",
    title: "ภญ.ศรีนวล กรกชกร",
    department: "รองเลขาธิการคณะกรรมการอาหารและยา (ผู้แทน อย.)",
  },
  {
    id: "b4",
    role: "กรรมการ",
    title: "นายกเภสัชกรรมสมาคมแห่งประเทศไทยฯ",
    department: "เภสัชกรรมสมาคมแห่งประเทศไทย ในพระบรมราชูปถัมภ์",
  },
  {
    id: "b5",
    role: "กรรมการ",
    title: "นายกสมาคมเภสัชกรรมชุมชน (ประเทศไทย)",
    department: "สมาคมเภสัชกรรมชุมชน (ประเทศไทย)",
  },
  {
    id: "b6",
    role: "กรรมการ",
    title: "ประธานศูนย์ประสานงานการศึกษาเภสัชศาสตร์ฯ",
    department: "ศูนย์ประสานงานการศึกษาเภสัชศาสตร์แห่งประเทศไทย",
  },
  {
    id: "b7",
    role: "กรรมการ",
    title: "ประธานสมาพันธ์พัฒนาคุณภาพร้านยาฯ",
    department: "สมาพันธ์พัฒนาคุณภาพร้านยาแห่งประเทศไทย",
  },
  {
    id: "b8",
    role: "กรรมการ",
    title: "ภก.วิศิษฏ์ ประวีณวงศ์วุฒิ",
    department: "ผู้ทรงคุณวุฒิ คณะกรรมการรับรองคุณภาพร้านยา",
  },
  {
    id: "b9",
    role: "กรรมการและเลขานุการ",
    title: "ผู้อำนวยการสำนักงานรับรองคุณภาพร้านยา",
    department: "สำนักงานรับรองคุณภาพร้านยา สภาเภสัชกรรม",
  },
  {
    id: "b10",
    role: "กรรมการและผู้ช่วยเลขานุการ",
    title: "ภญ.วรนัดดา ศรีสุพรรณ",
    department: "คณะกรรมการรับรองคุณภาพร้านยา สภาเภสัชกรรม",
  },
  {
    id: "b11",
    role: "กรรมการและผู้ช่วยเลขานุการ",
    title: "ภญ.ภัทร์อนงค์ จองศิริเลิศ",
    department: "คณะกรรมการรับรองคุณภาพร้านยา สภาเภสัชกรรม",
  },
  {
    id: "b12",
    role: "กรรมการ",
    title: "ภก.ทรงศักดิ์ วิมลกิตติพงศ์",
    department: "ผู้ทรงคุณวุฒิ คณะกรรมการรับรองคุณภาพร้านยา",
  },
];

// รายการจริงจาก https://papc.pharmacycouncil.org/
export const CONFERENCES: ConferenceItem[] = [
  {
    id: "c1",
    title: "วันร้านยาคุณภาพ QUALITY PHARMACY DAY 2026",
    day: "2569",
    month: "ประจำปี",
    date: "ประจำปี พ.ศ. 2569",
    format: "Hybrid",
    cpeCredits: "หน่วยกิต CPE",
    status: "เปิดรับสมัคร",
    audience: "เภสัชกรร้านยาคุณภาพและผู้สนใจทั่วไป",
    image: "/images/highlight/highlight1.png",
    url: `${PAPC_BASE}/index.php?subpage=content_detail&view=detail&itemid=4239&catid=81`,
  },
  {
    id: "c2",
    title: "การอบรมหนังสือรับรองผู้มีหน้าที่ปฏิบัติการในร้านยา (รอบที่ 130)",
    day: "130",
    month: "รอบที่",
    date: "ระยะเวลา 6 ชม.",
    format: "Online (Zoom)",
    cpeCredits: "6.0 หน่วยกิต CPE",
    status: "เปิดรับสมัคร",
    audience: "เภสัชกรผู้มีหน้าที่ปฏิบัติการในร้านยา",
    image: "/images/highlight/highlight2.png",
    url: `${PAPC_BASE}/index.php?option=training&subpage=training_detail&id=1&round=130`,
  },
  {
    id: "c3",
    title: "หัวข้อการอบรมและการสมัครหลักสูตรพัฒนาคุณภาพร้านยาทั้งหมด",
    day: "2569",
    month: "ตลอดปี",
    date: "ตลอดปี พ.ศ. 2569",
    format: "Hybrid",
    cpeCredits: "ตามหลักสูตร",
    status: "เปิดรับสมัคร",
    audience: "เภสัชกรชุมชนและผู้ตรวจประเมินร้านยาคุณภาพ",
    image: "/images/highlight/highlight3.png",
    url: `${PAPC_BASE}/index.php?option=training&subpage=training`,
  },
];

// 6 กล่องข่าวประชาสัมพันธ์และองค์ความรู้จาก https://papc.pharmacycouncil.org/
