import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";

import { institutionInfo } from "./index";

export interface EducationCommitteeMember {
  readonly id: string;
  readonly name: string;
  readonly position: string;
  readonly collegeName: string;
  readonly collegeCode: string;
  readonly email: string;
  readonly phone: string;
  readonly image: string;
}

const avatar = (file: "male_1" | "male_2" | "female_2") =>
  `/images/assets/member/learning/instructors/${file}.png`;

/**
 * คณะกรรมการการศึกษาและวิทยาลัยเฉพาะทางทั้ง 7 แห่ง
 * ข้อมูลรายชื่อเป็นข้อมูลตัวอย่างสำหรับสาธิต — แก้ไขได้ที่ไฟล์นี้เมื่อมีรายชื่อจริง
 */
export const EDUCATION_COMMITTEE: readonly EducationCommitteeMember[] = [
  {
    id: "committee-vpt",
    name: "รศ.ดร.ปิยะวรรณ สุขเจริญ",
    position: "ประธานคณะกรรมการการศึกษา",
    collegeName: ORGANISATIONS.therapeuticCollege.name,
    collegeCode: ORGANISATIONS.therapeuticCollege.code,
    email: "cphcp.th@gmail.com",
    phone: `${institutionInfo.phone} ต่อ 7`,
    image: avatar("female_2"),
  },
  {
    id: "committee-cphcp",
    name: "ผศ.ดร.ณัฐพล วัฒนกิจ",
    position: "รองประธานคณะกรรมการการศึกษา",
    collegeName: ORGANISATIONS.consumerProtectionCollege.name,
    collegeCode: ORGANISATIONS.consumerProtectionCollege.code,
    email: "cphcp.th@gmail.com",
    phone: `${institutionInfo.phone} ต่อ 7`,
    image: avatar("male_1"),
  },
  {
    id: "committee-chpt",
    name: "ดร.อรุณี พงษ์พันธุ์",
    position: "กรรมการการศึกษา",
    collegeName: ORGANISATIONS.herbalCollege.name,
    collegeCode: ORGANISATIONS.herbalCollege.code,
    email: institutionInfo.emails.general,
    phone: institutionInfo.phone,
    image: avatar("female_2"),
  },
  {
    id: "committee-cipt",
    name: "ผศ.ดร.ธีรภัทร อินทรสุวรรณ",
    position: "กรรมการการศึกษา",
    collegeName: ORGANISATIONS.industrialCollege.name,
    collegeCode: ORGANISATIONS.industrialCollege.code,
    email: institutionInfo.emails.general,
    phone: institutionInfo.phone,
    image: avatar("male_2"),
  },
  {
    id: "committee-vpc",
    name: "ดร.กมลวรรณ ชัยมงคล",
    position: "กรรมการการศึกษา",
    collegeName: ORGANISATIONS.communityCollege.name,
    collegeCode: ORGANISATIONS.communityCollege.code,
    email: institutionInfo.emails.general,
    phone: institutionInfo.phone,
    image: avatar("female_2"),
  },
  {
    id: "committee-cpat",
    name: "รศ.ดร.สุรชัย เบญจกุล",
    position: "กรรมการการศึกษา",
    collegeName: ORGANISATIONS.administrationCollege.name,
    collegeCode: ORGANISATIONS.administrationCollege.code,
    email: "info@cpat.ac.th",
    phone: `${institutionInfo.phone} ต่อ 208`,
    image: avatar("male_1"),
  },
  {
    id: "committee-cppm",
    name: "ผศ.ดร.ชลิตา ภูริวัฒน์",
    position: "กรรมการและเลขานุการคณะกรรมการการศึกษา",
    collegeName: ORGANISATIONS.precisionMedicineCollege.name,
    collegeCode: ORGANISATIONS.precisionMedicineCollege.code,
    email: institutionInfo.emails.general,
    phone: institutionInfo.phone,
    image: avatar("female_2"),
  },
] as const;
