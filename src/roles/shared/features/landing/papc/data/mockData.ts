export interface BoardMember {
  id: string;
  role: string;
  title: string;
  department: string;
}


export type AnnouncementCategory =
  | "ประกาศรับรองร้านยาคุณภาพ"
  | "ระเบียบและหลักเกณฑ์"
  | "คู่มือและแบบฟอร์ม"
  | "แบบฟอร์มสำนักงานฯ";

export interface AnnouncementItem {
  id: string;
  docNo: string;
  title: string;
  category: AnnouncementCategory;
  date: string;
  fileSize: string;
  url: string;
  linkKind?: "document" | "index";
  isNew?: boolean;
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

export interface NewsItem {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  date: string;
  accent: string;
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
const PAPC_DOWNLOAD_URL = `${PAPC_BASE}/index.php?option=download&subpage=download`;

// ข้อมูลติดต่อตาม institutionInfo (src/roles/shared/data/index.ts) — โทร 0 2591 9992 กด 7 = ราชวิทยาลัย
export const CONTACT_INFO = {
  officeName: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย สภาเภสัชกรรม",
  addressLine1: "อาคารมหิตลาธิเบศร ชั้น 8 กระทรวงสาธารณสุข",
  addressLine2: "เลขที่ 88/19 หมู่ 4 ถนนติวานนท์ ตำบลตลาดขวัญ อำเภอเมือง จังหวัดนนทบุรี 11000",
  phoneLabel: "0 2591 9992 กด 7",
  phoneHref: "tel:025919992",
  email: "pharthai@pharmacycouncil.org",
  copyrightText: "© 2026 ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย สภาเภสัชกรรม",
  officeChannels: [
    { id: "website", label: "เว็บไซต์สภาเภสัชกรรม", href: "https://www.pharmacycouncil.org/" },
    { id: "email", label: "อีเมลราชวิทยาลัยเภสัชกรรม", href: "mailto:pharthai@pharmacycouncil.org" },
    { id: "map", label: "แผนที่ อาคารมหิตลาธิเบศร กระทรวงสาธารณสุข", href: "https://goo.gl/maps/Mgp11xjThW5DMjFJA" },
    { id: "phone", label: "โทรศัพท์ราชวิทยาลัยเภสัชกรรม 0 2591 9992 กด 7", href: "tel:025919992" },
  ] as CouncilChannel[],
  relatedLinks: [
    { label: "เกี่ยวกับราชวิทยาลัย", description: "ประวัติ วิสัยทัศน์ และคณะกรรมการ", href: "/#about" },
    { label: "วิทยาลัยในกำกับ", description: "วิทยาลัยในกำกับ 7 แห่ง", href: "/#colleges" },
    { label: "สมัครเข้ารับการฝึกอบรม", description: "ยื่นใบสมัครผ่านระบบสมาชิก", href: "/admission" },
    { label: "งานบริการออนไลน์", description: "ลงทะเบียนเรียน ผลสอบ ชำระค่าธรรมเนียม", href: "/#e-service" },
    { label: "ประกาศและดาวน์โหลด", description: "ประกาศ ระเบียบ และแบบฟอร์ม", href: "/announcements" },
    { label: "ประกาศผลการฝึกอบรม", description: "รายชื่อผู้ผ่านการฝึกอบรม", href: "/announcements/training-results" },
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
export const ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "a1",
    docNo: "ประกาศ ที่ 92/2569",
    title: "ประกาศสภาเภสัชกรรม ที่ 92/2569 เรื่องรับรองร้านยาคุณภาพ กรณีการต่ออายุร้านยาคุณภาพ",
    category: "ประกาศรับรองร้านยาคุณภาพ",
    date: "2569",
    fileSize: "เอกสารประกาศ",
    url: `${PAPC_BASE}/index.php?subpage=content_detail&view=detail&itemid=4236&catid=50`,
    isNew: true,
  },
  {
    id: "a2",
    docNo: "ประกาศ ที่ 91/2569",
    title: "ประกาศสภาเภสัชกรรม ที่ 91/2569 เรื่องรับรองร้านยาคุณภาพ กรณีการรับรอง",
    category: "ประกาศรับรองร้านยาคุณภาพ",
    date: "2569",
    fileSize: "เอกสารประกาศ",
    url: `${PAPC_BASE}/index.php?subpage=content_detail&view=detail&itemid=4237&catid=50`,
    isNew: true,
  },
  {
    id: "a3",
    docNo: "ประกาศ ที่ 86/2569",
    title: "ประกาศสภาเภสัชกรรม ที่ 86/2569 เรื่องรับรองร้านยาคุณภาพ กรณีต่ออายุการรับรอง",
    category: "ประกาศรับรองร้านยาคุณภาพ",
    date: "2569",
    fileSize: "เอกสารประกาศ",
    url: `${PAPC_BASE}/index.php?subpage=content_detail&view=detail&itemid=4215&catid=50`,
    isNew: true,
  },
  {
    id: "a4",
    docNo: "ประกาศ ที่ 85/2569",
    title: "ประกาศสภาเภสัชกรรม ที่ 85/2569 เรื่องรับรองร้านยาคุณภาพ กรณีการรับรอง",
    category: "ประกาศรับรองร้านยาคุณภาพ",
    date: "2569",
    fileSize: "เอกสารประกาศ",
    url: `${PAPC_BASE}/index.php?subpage=content_detail&view=detail&itemid=4216&catid=50`,
  },
  {
    id: "a5",
    docNo: "ประกาศ ที่ 47/2569",
    title: "ประกาศสภาเภสัชกรรม ที่ 47/2569 เรื่องมาตรฐานการประกอบวิชาชีพเภสัชกรรมในร้านยาคุณภาพ",
    category: "ระเบียบและหลักเกณฑ์",
    date: "2569",
    fileSize: "มาตรฐานวิชาชีพ",
    url: `${PAPC_BASE}/index.php?subpage=content_detail&view=detail&itemid=4142&catid=50`,
    isNew: true,
  },
  {
    id: "a6",
    docNo: "ระเบียบ สรร.",
    title: "ระเบียบการเพิกถอนร้านยาคุณภาพก่อนหมดอายุการรับรอง",
    category: "ระเบียบและหลักเกณฑ์",
    date: "2569",
    fileSize: "ระเบียบสำนักงาน",
    url: `${PAPC_BASE}/index.php?subpage=content_detail&view=detail&itemid=4238&catid=51`,
  },
  {
    id: "a7",
    docNo: "หลักเกณฑ์ สรร.",
    title: "หลักเกณฑ์และเงื่อนไขการขอรับรองร้านยาคุณภาพ และแนวทางดำเนินการขอประเมินร้าน",
    category: "ระเบียบและหลักเกณฑ์",
    date: "ฉบับปัจจุบัน",
    fileSize: "หลักเกณฑ์",
    url: `${PAPC_BASE}/index.php?subpage=content_detail&view=detail&itemid=3594&catid=51`,
  },
  {
    id: "a8",
    docNo: "ประกาศ สธ. GPP",
    title: "ประกาศกระทรวงสาธารณสุข เรื่องการกำหนดเกี่ยวกับสถานที่ อุปกรณ์ และวิธีปฏิบัติทางเภสัชกรรมชุมชน (GPP)",
    category: "ระเบียบและหลักเกณฑ์",
    date: "ราชกิจจานุเบกษา",
    fileSize: "PDF",
    url: `${PAPC_BASE}/share/file/file_1722.ประกาศสธGPPลงราชกิจจาฯ(5พย57).pdf`,
  },
  {
    id: "a9",
    docNo: "แบบประเมิน / ค่าธรรมเนียม",
    title: "กำหนดแบบประเมินร้านยาคุณภาพ และอัตราค่าธรรมเนียมการขอรับรองร้านยาคุณภาพ",
    category: "คู่มือและแบบฟอร์ม",
    date: "ฉบับปัจจุบัน",
    fileSize: "แบบฟอร์ม",
    url: `${PAPC_BASE}/index.php?subpage=content_detail&view=detail&itemid=3596&catid=51`,
  },
  {
    id: "a10",
    docNo: "แบบ ขย.10 – ขย.13",
    title: "แบบฟอร์มบัญชีการขายยา (ขย.10, ขย.11, ขย.12, ขย.13) และประกาศ อย. เรื่องรายการยาอันตราย",
    category: "คู่มือและแบบฟอร์ม",
    date: "อย. / สรร.",
    fileSize: "PDF",
    url: `${PAPC_BASE}/share/file/file_1724.รายการยาอันตรายที่ต้องทำบัญชี.PDF`,
  },
  {
    id: "a11",
    docNo: "ประกาศ อย.",
    title: "ประกาศสำนักงานคณะกรรมการอาหารและยา เรื่อง รายการยาที่ต้องรายงานต่อสำนักงานคณะกรรมการอาหารและยา",
    category: "คู่มือและแบบฟอร์ม",
    date: "อย.",
    fileSize: "PDF",
    url: `${PAPC_BASE}/share/file/file_1723.รายการยาที่ต้องทำรายงาน.PDF`,
  },
  {
    id: "a12",
    docNo: "ส.ร.ร. 01",
    title: "ส.ร.ร. 01 ใบแสดงเจตจำนงเพื่อการรับรองคุณภาพร้านยา",
    category: "แบบฟอร์มสำนักงานฯ",
    date: "ฉบับปัจจุบัน",
    fileSize: "หน้าดาวน์โหลดสำนักงานฯ",
    url: PAPC_DOWNLOAD_URL,
    linkKind: "index",
  },
  {
    id: "a13",
    docNo: "ส.ร.ร. 02",
    title: "ส.ร.ร. 02 แบบให้ข้อมูลและประเมินตนเองตามมาตรฐานร้านยา",
    category: "แบบฟอร์มสำนักงานฯ",
    date: "ฉบับปัจจุบัน",
    fileSize: "DOCX",
    url: "https://pharmacycouncil.org/pharmacycouncil/templates/pa/files/PA-FormSRR-02.docx",
  },
  {
    id: "a14",
    docNo: "ส.ร.ร. 06",
    title: "ส.ร.ร. 06 ใบแสดงเจตจำนงขอรับการต่ออายุการรับรองคุณภาพร้านยาและแบบประเมินตนเอง",
    category: "แบบฟอร์มสำนักงานฯ",
    date: "ฉบับปัจจุบัน",
    fileSize: "DOC",
    url: "https://pharmacycouncil.org/pharmacycouncil/templates/pa/files/PA-FormSRR-06.doc",
  },
  {
    id: "a15",
    docNo: "ส.ร.ร. 07",
    title: "ส.ร.ร. 07 ใบแสดงเจตจำนงขอรับการต่ออายุการรับรองคุณภาพร้านยา",
    category: "แบบฟอร์มสำนักงานฯ",
    date: "ฉบับปัจจุบัน",
    fileSize: "DOC",
    url: "https://pharmacycouncil.org/pharmacycouncil/templates/pa/files/PA-FormSRR-07.doc",
  },
];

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
// ข่าวหน้าแรก — ข้อความตามประกาศตัวอย่างของราชวิทยาลัยใน src/domain/announcements/seed.ts
export const NEWS_ITEMS: NewsItem[] = [
  {
    id: "n1",
    title: "เปิดรับสมัครผู้เข้ารับการฝึกอบรม สาขาเภสัชบำบัด รุ่นที่ 5/2569",
    excerpt: "วิทยาลัยเภสัชบำบัดเปิดรับสมัครเภสัชกรเข้ารับการฝึกอบรมเพื่อวุฒิบัตรแสดงความรู้ความชำนาญฯ สาขาเภสัชบำบัด",
    content: "ผู้สนใจศึกษาคุณสมบัติและหลักเกณฑ์การรับสมัครได้จากเอกสารแนบในหน้าประกาศ และยื่นใบสมัครผ่านระบบสมาชิกของราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย",
    category: "ประกาศรับสมัคร",
    date: "1 มิ.ย. 2569",
    accent: "from-brand to-olive-800",
    image: "/images/highlight/highlight1.png",
    url: "/announcements",
  },
  {
    id: "n2",
    title: "ประกาศรายชื่อผู้มีสิทธิ์สอบหนังสืออนุมัติฯ สาขาการคุ้มครองผู้บริโภคด้านยาและสุขภาพ รุ่นที่ 4/2569",
    excerpt: "รายชื่อผู้มีสิทธิ์เข้าสอบหนังสืออนุมัติแสดงความรู้ความชำนาญฯ สาขาการคุ้มครองผู้บริโภคด้านยาและสุขภาพ",
    content: "ผู้สมัครตรวจสอบรายชื่อ วัน เวลา และสถานที่สอบได้จากเอกสารแนบในหน้าประกาศ หากพบข้อผิดพลาดโปรดติดต่อราชวิทยาลัยก่อนวันสอบ",
    category: "ประกาศรายชื่อผู้มีสิทธิ์สอบ",
    date: "15 มิ.ย. 2569",
    accent: "from-brand to-olive-800",
    image: "/images/highlight/highlight2.png",
    url: "/announcements",
  },
  {
    id: "n3",
    title: "ประกาศผลการสอบหนังสืออนุมัติฯ สาขาการบริหารเภสัชกิจ ประจำปี 2569",
    excerpt: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทยประกาศผลการสอบหนังสืออนุมัติแสดงความรู้ความชำนาญฯ สาขาการบริหารเภสัชกิจ",
    content: "ผู้เข้าสอบตรวจสอบผลการสอบรายบุคคลได้ที่เมนูผลการเรียนและผลสอบในระบบสมาชิก",
    category: "ประกาศผลสอบ",
    date: "20 พ.ค. 2569",
    accent: "from-brand to-olive-800",
    image: "/images/highlight/highlight3.png",
    url: "/announcements",
  },
  {
    id: "n4",
    title: "ประกาศรับรองรายชื่อผู้ผ่านการฝึกอบรม วิทยาลัยเภสัชกรรมชุมชน รุ่นที่ 2/2569",
    excerpt: "รับรองรายชื่อผู้ผ่านการฝึกอบรมเป็นผู้มีความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรม สาขาเภสัชกรรมชุมชน",
    content: "รายชื่อผู้ผ่านการฝึกอบรมตามประกาศนี้มีสิทธิ์ขอรับวุฒิบัตรจากราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย ตามขั้นตอนที่ระบุในหน้าประกาศ",
    category: "รับรองผู้ผ่านการฝึกอบรม",
    date: "5 พ.ค. 2569",
    accent: "from-brand to-olive-800",
    image: "/images/highlight/highlight4.png",
    url: "/announcements",
  },
  {
    id: "n5",
    title: "เอกสารดาวน์โหลด: แบบฟอร์มและคู่มือการยื่นคำขอรับรองสถาบันฝึกอบรม",
    excerpt: "รวมแบบฟอร์มคำขอรับรองสถาบันฝึกอบรมและเอกสารประกอบ สำหรับสถาบันที่ประสงค์ขอรับรองวิทยฐานะ",
    content: "สถาบันที่ประสงค์จะเป็นสถาบันฝึกอบรมของวิทยาลัยในกำกับ ดาวน์โหลดแบบฟอร์มและคู่มือได้จากหน้าประกาศ แล้วยื่นต่อราชวิทยาลัยตามขั้นตอน",
    category: "เอกสารดาวน์โหลด",
    date: "1 เม.ย. 2569",
    accent: "from-brand to-olive-800",
    image: "/images/careers/research.webp",
    url: "/announcements",
  },
  {
    id: "n6",
    title: "ระบบสมาชิกราชวิทยาลัย: สมัคร ลงทะเบียนเรียน และชำระค่าธรรมเนียมออนไลน์",
    excerpt: "เภสัชกรสมัครเข้ารับการฝึกอบรม ลงทะเบียนเรียน ดูผลสอบ และชำระค่าธรรมเนียมได้ในที่เดียว",
    content: "เข้าสู่ระบบสมาชิกของราชวิทยาลัยเพื่อใช้งานบริการออนไลน์ ได้แก่ สมัครเข้ารับการฝึกอบรม ลงทะเบียนเรียน ผลการเรียนและผลสอบ และชำระค่าธรรมเนียม",
    category: "บริการออนไลน์",
    date: "ราชวิทยาลัย",
    accent: "from-brand to-olive-800",
    image: "/images/careers/marketing.webp",
    url: "/login?next=%2Fmember%2Fapply",
  },
  {
    id: "n7",
    title: "เปิดรับสมัครหลักสูตรระยะสั้น 4 เดือน (CPE) ของวิทยาลัยในกำกับ รุ่นปี 2570",
    excerpt: "เภสัชกรสมัครหลักสูตรระยะสั้นเพื่อพัฒนาความรู้เฉพาะทางและสะสมหน่วยกิตการศึกษาต่อเนื่อง",
    content: "หลักสูตรระดับก้าวหน้าสามารถนำหน่วยกิตไปสะสมในระบบ Credit Bank เพื่อขอวุฒิบัตรได้ สมัครและชำระค่าธรรมเนียมผ่านระบบสมาชิก",
    category: "ประกาศรับสมัคร",
    date: "ปี 2570",
    accent: "from-brand to-olive-800",
    image: "/images/careers/community.webp",
    url: "/login?next=%2Fmember%2Fapply",
  },
  {
    id: "n8",
    title: "สอบคัดเลือกเข้ารับการฝึกอบรมเภสัชกรประจำบ้าน (Residency) สาขาเภสัชบำบัด ปี 2570",
    excerpt: "กำหนดการสอบคัดเลือกผู้เข้ารับการฝึกอบรมระบบปฏิบัติงานประจำ หลักสูตร 4 ปี",
    content: "ผู้สมัครยื่นใบสมัครและชำระค่าสมัครสอบผ่านระบบสมาชิก แล้วตรวจสอบรายชื่อผู้มีสิทธิ์สอบและผลการคัดเลือกได้ในเมนูผลการเรียนและผลสอบ",
    category: "ประกาศรับสมัคร",
    date: "ม.ค. 2570",
    accent: "from-brand to-olive-800",
    image: "/images/careers/hospital.webp",
    url: "/login?next=%2Fmember%2Fapply",
  },
  {
    id: "n9",
    title: "การสอบเพื่อหนังสืออนุมัติแสดงความรู้ความชำนาญฯ ประจำปี 2570",
    excerpt: "เปิดรับสมัครสอบหนังสืออนุมัติสำหรับเภสัชกรผู้มีประสบการณ์ปฏิบัติงานตามเกณฑ์ของแต่ละวิทยาลัย",
    content: "ค่าสมัครสอบเป็นไปตามอัตราของแต่ละวิทยาลัย สมัครและชำระค่าธรรมเนียมได้ผ่านระบบสมาชิก",
    category: "ประกาศรับสมัคร",
    date: "มี.ค. 2570",
    accent: "from-brand to-olive-800",
    image: "/images/careers/industrial.webp",
    url: "/login?next=%2Fmember%2Fapply",
  },
  {
    id: "n10",
    title: "รู้จักระบบสะสมหน่วยกิต (Credit Bank) เส้นทางสู่วุฒิบัตร",
    excerpt: "เลือกเรียนหลักสูตรระยะสั้นสะสมหน่วยกิต ครบ 4 หลักสูตรพร้อมโครงการวิจัยเชิงปฏิบัติการ ขอวุฒิบัตรได้",
    content: "ระบบสะสมหน่วยกิตเปิดโอกาสให้เภสัชกรที่ทำงานประจำพัฒนาความเชี่ยวชาญได้ตามจังหวะของตนเอง โดยไม่ต้องลาฝึกอบรมเต็มเวลา",
    category: "องค์ความรู้",
    date: "ราชวิทยาลัย",
    accent: "from-brand to-olive-800",
    image: "/images/careers/consumer.webp",
    url: "/announcements",
  },
  {
    id: "n11",
    title: "คณะกรรมการราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย ชุดปัจจุบัน",
    excerpt: "รายนามคณะกรรมการ ประกอบด้วยนายกสภาเภสัชกรรม ประธานวิทยาลัยในกำกับ 7 แห่ง และผู้ทรงคุณวุฒิ",
    content: "ดูรายนามและประวัติคณะกรรมการได้ที่แท็บคณะกรรมการบริหารบนหน้าแรก ข้อมูล ณ วันที่ 11 มีนาคม พ.ศ. 2568",
    category: "ข่าวองค์กร",
    date: "มี.ค. 2568",
    accent: "from-brand to-olive-800",
    image: "/images/banner/photo-lab.png",
    url: "/announcements",
  },
  {
    id: "n12",
    title: "วิทยาลัยในกำกับราชวิทยาลัย 7 แห่ง ครอบคลุมทุกสายงานเภสัชกรรม",
    excerpt: "เภสัชบำบัด คุ้มครองผู้บริโภค อุตสาหการ ชุมชน บริหารเภสัชกิจ เภสัชพันธุศาสตร์ และสมุนไพร",
    content: "แต่ละวิทยาลัยดูแลการฝึกอบรมและการสอบในสาขาของตน โดยมีราชวิทยาลัยเป็นผู้กำกับมาตรฐานและออกวุฒิบัตร",
    category: "ข่าวองค์กร",
    date: "ราชวิทยาลัย",
    accent: "from-brand to-olive-800",
    image: "/images/banner/photo-shelf.png",
    url: "/announcements",
  },
];
