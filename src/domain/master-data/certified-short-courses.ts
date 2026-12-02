import type { CollegeCode } from "@/roles/shared/data/college-directory";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";

/**
 * หลักสูตรฝึกอบรมระยะสั้น (CPE) ที่สภาเภสัชกรรมประกาศรับรอง — ถอดจากไฟล์ประกาศใน
 * "Website/7 ประกาศรับรองหลักสูตรระยะสั้น" (อ่านจากภาพสแกน ตรวจ 1 ธ.ค. 2569)
 * รวมหลักสูตรสาขาเดียวกันของวิทยาลัยเดียวกันเป็นหลักสูตรเดียว แล้วแยกหน่วยงานที่รับผิดชอบตามประกาศแต่ละฉบับ
 * หน่วยงานภายนอกที่ยังไม่มีในระบบใช้รหัสที่ระบบตั้งให้ (ประกาศไม่มีรหัสหน่วยงาน)
 */

export interface Certification {
  /** เลขที่ประกาศสภาเภสัชกรรม */
  announcement: string;
  unitIds: readonly string[];
  note?: string;
}

export interface CertifiedShortCourse {
  id: string;
  collegeCode: CollegeCode;
  titleTh: string;
  titleEn: string;
  certifications: readonly Certification[];
}

const office = (collegeCode: CollegeCode) => `unit:college-office:${collegeCode}`;

/** หน่วยงานที่รับผิดชอบหลักสูตรตามประกาศ ที่ยังไม่มีในรายชื่อองค์กรของระบบ */
export const CERTIFIED_EXTERNAL_UNITS: readonly { id: string; code: string; name: string }[] = [
  { id: "unit:ext:hospital-pharmacy-association", code: "EXT-HPAT", name: "สมาคมเภสัชกรรมโรงพยาบาล (ประเทศไทย)" },
  { id: "unit:ext:phramongkutklao", code: "EXT-PMK", name: "กองเภสัชกรรม โรงพยาบาลพระมงกุฎเกล้า" },
  { id: "unit:ext:su-prachanart", code: "EXT-SU-DIS", name: "หน่วยเครือข่ายเภสัชสนเทศ \"ประชานาถ\" คณะเภสัชศาสตร์ มหาวิทยาลัยศิลปากร" },
  { id: "unit:ext:sappasitprasong", code: "EXT-SAPPASIT", name: "โรงพยาบาลสรรพสิทธิประสงค์" },
  { id: "unit:ext:prasrimahabhodi", code: "EXT-PRASRI", name: "โรงพยาบาลพระศรีมหาโพธิ์" },
  { id: "unit:ext:somdet-chaopraya", code: "EXT-SOMDET", name: "กลุ่มงานเภสัชกรรม สถาบันจิตเวชศาสตร์สมเด็จเจ้าพระยา" },
  { id: "unit:ext:yuwaprasart", code: "EXT-YUWA", name: "กลุ่มงานเภสัชกรรม โรงพยาบาลยุวประสาทไวทโยปถัมภ์" },
  { id: "unit:ext:siam-pharmacy", code: "EXT-SIAM-PHARM", name: "คณะเภสัชศาสตร์ มหาวิทยาลัยสยาม" },
  { id: "unit:ext:nu-hospital", code: "EXT-NUH", name: "ฝ่ายเภสัชกรรม โรงพยาบาลมหาวิทยาลัยนเรศวร" },
  { id: "unit:ext:msu-pharmacy", code: "EXT-MSU-PHARM", name: "คณะเภสัชศาสตร์ มหาวิทยาลัยมหาสารคาม" },
  { id: "unit:ext:warinchamrap", code: "EXT-WARIN", name: "กลุ่มงานเภสัชกรรม โรงพยาบาลวารินชำราบ" },
  { id: "unit:ext:chula-hospital", code: "EXT-KCMH", name: "โรงพยาบาลจุฬาลงกรณ์ สภากาชาดไทย" },
  { id: "unit:ext:khon-kaen-pho", code: "EXT-KKN-PHO", name: "กลุ่มงานคุ้มครองผู้บริโภคและเภสัชสาธารณสุข สำนักงานสาธารณสุขจังหวัดขอนแก่น" },
  { id: "unit:ext:abhaibhubejhr", code: "EXT-ABHAI", name: "โรงพยาบาลเจ้าพระยาอภัยภูเบศร" },
  { id: "unit:ext:kku-herbal-center", code: "EXT-KKU-HERB", name: "ศูนย์วิจัยและพัฒนาผลิตภัณฑ์สุขภาพจากสมุนไพร มหาวิทยาลัยขอนแก่น" },
  { id: "unit:ext:rsu-pharmacy", code: "EXT-RSU-PHARM", name: "วิทยาลัยเภสัชศาสตร์ มหาวิทยาลัยรังสิต" },
  { id: "unit:ext:up-pharmacy", code: "EXT-UP-PHARM", name: "คณะเภสัชศาสตร์ มหาวิทยาลัยพะเยา" },
];

const O = ORGANISATIONS;
const care = "หลักสูตรการฝึกอบรมระยะสั้นการบริบาลทางเภสัชกรรม";
const careEn = "Certificate Short Course Training Program in Pharmaceutical Care";
// ประกาศ 38/2556 รับรองโครงสร้างให้สถาบันหลักของวิทยาลัยเภสัชบำบัดเป็นผู้จัด ไม่ระบุชื่อสถาบัน
const cphtOffice = { announcement: "38/2556", unitIds: [office("วภท.")], note: "สถาบันหลักของวิทยาลัยเภสัชบำบัด (ประกาศไม่ระบุชื่อสถาบัน)" };

export const CERTIFIED_SHORT_COURSES: readonly CertifiedShortCourse[] = [
  { id: "cpe:cpht:oncology", collegeCode: "วภท.", titleTh: `${care}ในผู้ป่วยมะเร็ง`, titleEn: `${careEn} (Oncology)`, certifications: [cphtOffice, { announcement: "66/2563", unitIds: [O.pharmacyNU.id, "unit:ext:nu-hospital"] }] },
  { id: "cpe:cpht:ambulatory", collegeCode: "วภท.", titleTh: `${care}ในผู้ป่วยนอก`, titleEn: `${careEn} (Ambulatory Care)`, certifications: [cphtOffice] },
  {
    id: "cpe:cpht:tdm", collegeCode: "วภท.", titleTh: `${care} สาขาการตรวจติดตามระดับยาในเลือด`, titleEn: `${careEn} (Therapeutic Drug Monitoring)`,
    certifications: [
      cphtOffice,
      { announcement: "8/2562", unitIds: [O.pharmacySU.id, "unit:ext:phramongkutklao", "unit:ext:su-prachanart"] },
      { announcement: "8/2562", unitIds: [O.pharmacyUBU.id, "unit:ext:sappasitprasong", "unit:ext:prasrimahabhodi"] },
    ],
  },
  { id: "cpe:cpht:hiv", collegeCode: "วภท.", titleTh: `${care}ในผู้ป่วยติดเชื้อเอชไอวีและผู้ป่วยเอดส์`, titleEn: `${careEn} (HIV Infection and AIDS)`, certifications: [cphtOffice] },
  {
    id: "cpe:cpht:adr", collegeCode: "วภท.", titleTh: `${care} สาขาการประเมินและติดตามอาการไม่พึงประสงค์จากการใช้ยา`, titleEn: `${careEn} (Adverse Drug Reaction Assessment and Monitoring)`,
    certifications: [cphtOffice, { announcement: "61/2561", unitIds: ["unit:ext:hospital-pharmacy-association"], note: "โดยชุมชนเภสัชกรนักปฏิบัติงานด้านการติดตามอาการไม่พึงประสงค์จากการใช้ยา (ADCoPT) และโรงพยาบาลแหล่งฝึกที่ได้รับการรับรอง" }],
  },
  {
    id: "cpe:cpht:adr-advanced", collegeCode: "วภท.", titleTh: `${care} สาขาการประเมินและติดตามอาการไม่พึงประสงค์จากการใช้ยา (ต่อยอด 4 สัปดาห์ สำหรับผู้สำเร็จหลักสูตร 12 สัปดาห์)`, titleEn: "Certified short course training program in pharmaceutical care (ADR, for 12-week completers)",
    certifications: [{ announcement: "107/2563", unitIds: ["unit:ext:hospital-pharmacy-association"], note: "โครงสร้างหลักสูตรตามประกาศ 91/2563 · โดย ADCoPT และโรงพยาบาลแหล่งฝึกที่ได้รับการรับรอง" }],
  },
  { id: "cpe:cpht:medication-management", collegeCode: "วภท.", titleTh: "หลักสูตรการฝึกอบรมระยะสั้นการบริหารจัดการระบบยาเพื่อการบริบาลทางเภสัชกรรม", titleEn: "Certificate short course training program in Medication Management for Pharmaceutical Care", certifications: [cphtOffice] },
  { id: "cpe:cpht:anticoagulation", collegeCode: "วภท.", titleTh: `${care}ผู้ป่วยที่ได้รับยาต้านการแข็งตัวของเลือด`, titleEn: `${careEn} (Anticoagulation Management)`, certifications: [cphtOffice] },
  { id: "cpe:cpht:psychiatry", collegeCode: "วภท.", titleTh: `${care} สาขาจิตเวช`, titleEn: "Certificate in Pharmacy (Psychiatrics)", certifications: [{ announcement: "51/2559", unitIds: [O.pharmacyCMU.id], note: "สถาบันตามชื่อไฟล์ประกาศ (ม.เชียงใหม่)" }] },
  { id: "cpe:cpht:psychiatry-child", collegeCode: "วภท.", titleTh: `${care} สาขาจิตเวชทั่วไปและจิตเวชเด็กและวัยรุ่น`, titleEn: `${careEn} (General Psychiatry and Child and Adolescent Psychiatry)`, certifications: [{ announcement: "8/2562", unitIds: ["unit:ext:somdet-chaopraya", "unit:ext:yuwaprasart", "unit:ext:siam-pharmacy"] }] },
  { id: "cpe:cpht:infectious", collegeCode: "วภท.", titleTh: `${care} สาขาโรคติดเชื้อและยาต้านจุลชีพ`, titleEn: `${careEn} (Infectious Diseases and Antimicrobial Agents)`, certifications: [{ announcement: "60/2561", unitIds: ["unit:ext:hospital-pharmacy-association", "unit:ext:chula-hospital", O.chula.id], note: "สมาคมฯ โดยกลุ่มเภสัชกรผู้ดูแลการบำบัดผู้ป่วยโรคติดเชื้อด้วยยาต้านจุลชีพ · รพ.จุฬาลงกรณ์ร่วมกับคณะเภสัชศาสตร์ จุฬาฯ" }] },
  { id: "cpe:cpht:critical-care", collegeCode: "วภท.", titleTh: `${care} สาขาผู้ป่วยวิกฤต`, titleEn: `${careEn} (Critical Care)`, certifications: [{ announcement: "8/2562", unitIds: [O.pharmacyNU.id, "unit:ext:nu-hospital"] }] },
  { id: "cpe:cpht:cerebrovascular", collegeCode: "วภท.", titleTh: `${care} สาขาการบริบาลทางเภสัชกรรมด้านโรคหลอดเลือดสมอง`, titleEn: `${careEn} (Cerebrovascular Disorder)`, certifications: [{ announcement: "8/2562", unitIds: [O.pharmacyUBU.id, "unit:ext:sappasitprasong"] }] },
  {
    id: "cpe:cpht:internal-medicine", collegeCode: "วภท.", titleTh: `${care} สาขาอายุรกรรม`, titleEn: `${careEn} (Internal Medicine)`,
    certifications: [{ announcement: "61/2562", unitIds: ["unit:ext:msu-pharmacy"] }, { announcement: "66/2563", unitIds: [O.pharmacyUBU.id, "unit:ext:warinchamrap"], note: "ประกาศ 66/2563 ใช้ชื่อสาขาอายุรศาสตร์" }],
  },
  { id: "cpe:cpht:asthma-copd", collegeCode: "วภท.", titleTh: `${care} สาขาการบริบาลผู้ป่วยโรคหืดและปอดอุดกั้นเรื้อรัง`, titleEn: `${careEn} (Asthma and COPD)`, certifications: [{ announcement: "66/2563", unitIds: [O.pharmacyKKU.id] }] },
  { id: "cpe:cpht:cardiovascular", collegeCode: "วภท.", titleTh: `${care} สาขาผู้ป่วยโรคหัวใจและหลอดเลือด`, titleEn: `${careEn} (Cardiovascular Disease)`, certifications: [{ announcement: "66/2563", unitIds: [O.pharmacyNU.id] }] },
  { id: "cpe:cphcp:risk-manager", collegeCode: "วคบท.", titleTh: "การฝึกอบรมระยะสั้น หลักสูตรผู้จัดการความเสี่ยงด้านยาและผลิตภัณฑ์สุขภาพ", titleEn: "Pharmacovigilance and Health Product Risk Manager: A Short Course Training Program", certifications: [{ announcement: "13/2563", unitIds: ["unit:ext:khon-kaen-pho"] }] },
  { id: "cpe:cphcp:community-care", collegeCode: "วคบท.", titleTh: "หลักสูตรการฝึกอบรมระยะสั้น การคุ้มครองผู้บริโภคและดูแลผู้ป่วยในชุมชน", titleEn: "Certificate short course Training Program in Consumer Protection and Pharmaceutical Care in community", certifications: [{ announcement: "61/2562", unitIds: [O.chula.id], note: "ร่วมกับคณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย" }] },
  { id: "cpe:cphcp:pharmacy-management", collegeCode: "วคบท.", titleTh: "หลักสูตรการฝึกอบรมระยะสั้นวิชาชีพเภสัชกรรม (การจัดการเภสัชกรรมในระบบสุขภาพ)", titleEn: "Short course Training Program in Pharmacy (Pharmacy management in Health System)", certifications: [{ announcement: "61/2562", unitIds: [O.pharmacyTU.id], note: "สาขาวิชาการบริบาลทางเภสัชกรรม คณะเภสัชศาสตร์ มหาวิทยาลัยธรรมศาสตร์" }] },
  {
    id: "cpe:chpt:herbal-rnd", collegeCode: "สมุนไพร", titleTh: "หลักสูตรการฝึกอบรมระยะสั้นทางเภสัชกรรมสมุนไพร สาขาการวิจัยและพัฒนาผลิตภัณฑ์สมุนไพร", titleEn: "Certificate Short Course Training Program in Herbal Pharmacy (Research and Development of Herbal Products)",
    certifications: [{
      announcement: "69/2563",
      unitIds: [office("สมุนไพร"), "unit:ext:abhaibhubejhr", "unit:ext:kku-herbal-center", O.pharmacyKKU.id, O.pharmacyNU.id, O.pharmacyMU.id, "unit:ext:rsu-pharmacy", "unit:ext:up-pharmacy"],
      note: "สถาบันหลัก: วิทยาลัยเภสัชกรรมสมุนไพร · ที่เหลือเป็นสถาบันสมทบ",
    }],
  },
];

export function certifiedShortCourse(programId: string) {
  return CERTIFIED_SHORT_COURSES.find((course) => course.id === programId);
}

export const certifiedUnitIds = (course: CertifiedShortCourse) => [...new Set(course.certifications.flatMap((item) => item.unitIds))];
