import type { Announcement } from "./model";

/**
 * ข้อมูลเริ่มต้นของประกาศสาธารณะ — ใช้เมื่อยังไม่มีการแก้ไขจากหลังบ้าน
 * ไฟล์แนบชี้ไปยังเอกสารตัวอย่างที่อยู่ใน /public/documents
 */
export const DEFAULT_ANNOUNCEMENTS: readonly Announcement[] = [
  {
    id: "seed-recruitment-bcp-5-2569",
    title: "เปิดรับสมัครผู้เข้ารับการฝึกอบรม สาขาเภสัชบำบัด รุ่นที่ 5/2569",
    category: "recruitment",
    summary: "วิทยาลัยเภสัชบำบัดแห่งประเทศไทย เปิดรับสมัครเภสัชกรเข้ารับการฝึกอบรมเพื่อขอรับวุฒิบัตรแสดงความรู้ความชำนาญฯ สาขาเภสัชบำบัด รุ่นที่ 5 ประจำปี 2569",
    body: "ผู้สนใจสามารถศึกษาคุณสมบัติและหลักเกณฑ์การรับสมัครได้จากเอกสารแนบ และยื่นใบสมัครผ่านระบบออนไลน์ภายในวันที่ 31 กรกฎาคม 2569",
    publishedAt: "2026-06-01T03:00:00.000Z",
    pinned: true,
    createdAt: "2026-06-01T03:00:00.000Z",
    updatedAt: "2026-06-01T03:00:00.000Z",
    createdBy: { userId: "seed", userName: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" },
    attachment: {
      name: "03-pharmacotherapy-board.pdf",
      type: "application/pdf",
      size: 0,
      url: "/documents/programs/03-pharmacotherapy-board.pdf",
    },
  },
  {
    id: "seed-exam-eligibility-cphcp-4-2569",
    title: "ประกาศรายชื่อผู้มีสิทธิ์สอบหนังสืออนุมัติฯ สาขาการคุ้มครองผู้บริโภคด้านยาและสุขภาพ รุ่นที่ 4/2569",
    category: "exam_eligibility",
    summary: "ประกาศรายชื่อผู้มีสิทธิ์เข้าสอบหนังสืออนุมัติแสดงความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรม สาขาการคุ้มครองผู้บริโภคด้านยาและสุขภาพ",
    body: "ผู้มีสิทธิ์สอบโปรดตรวจสอบกำหนดการสอบ สถานที่สอบ และเอกสารที่ต้องนำมาในวันสอบตามรายละเอียดในประกาศฉบับเต็ม",
    publishedAt: "2026-06-15T03:00:00.000Z",
    pinned: true,
    createdAt: "2026-06-15T03:00:00.000Z",
    updatedAt: "2026-06-15T03:00:00.000Z",
    createdBy: { userId: "seed", userName: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" },
    attachment: {
      name: "01-consumer-protection-authorization.pdf",
      type: "application/pdf",
      size: 0,
      url: "/documents/programs/01-consumer-protection-authorization.pdf",
    },
  },
  {
    id: "seed-exam-results-cpat-2569",
    title: "ประกาศผลการสอบหนังสืออนุมัติฯ สาขาการบริหารเภสัชกิจ ประจำปี 2569",
    category: "exam_results",
    summary: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทยประกาศผลการสอบหนังสืออนุมัติแสดงความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรม สาขาการบริหารเภสัชกิจ",
    body: "ผู้ผ่านการสอบสามารถติดตามขั้นตอนการขึ้นทะเบียนและรับหนังสืออนุมัติได้จากประกาศฉบับเต็ม",
    publishedAt: "2026-05-20T03:00:00.000Z",
    createdAt: "2026-05-20T03:00:00.000Z",
    updatedAt: "2026-05-20T03:00:00.000Z",
    createdBy: { userId: "seed", userName: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" },
    attachment: {
      name: "02-pharmacy-administration-board.pdf",
      type: "application/pdf",
      size: 0,
      url: "/documents/programs/02-pharmacy-administration-board.pdf",
    },
  },
  {
    id: "seed-training-certification-ccpt-2569",
    title: "ประกาศรับรองรายชื่อผู้ผ่านการฝึกอบรม วิทยาลัยเภสัชกรรมชุมชน รุ่นที่ 2/2569",
    category: "training_certification",
    summary: "ประกาศรับรองรายชื่อผู้ผ่านการฝึกอบรมเป็นผู้มีความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรม สาขาเภสัชกรรมชุมชน",
    body: "ผู้ผ่านการฝึกอบรมสามารถดาวน์โหลดประกาศรับรองเพื่อยื่นต่อสภาเภสัชกรรมได้จากเอกสารแนบ",
    publishedAt: "2026-05-05T03:00:00.000Z",
    createdAt: "2026-05-05T03:00:00.000Z",
    updatedAt: "2026-05-05T03:00:00.000Z",
    createdBy: { userId: "seed", userName: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" },
    attachment: {
      name: "04-community-pharmacy-authorization.pdf",
      type: "application/pdf",
      size: 0,
      url: "/documents/programs/04-community-pharmacy-authorization.pdf",
    },
  },
  {
    id: "seed-download-syllabus-2569",
    title: "เอกสารดาวน์โหลด: แบบฟอร์มและคู่มือการยื่นคำขอรับรองสถาบันฝึกอบรม",
    category: "downloads",
    summary: "รวบรวมแบบฟอร์มคำขอรับรองสถาบันฝึกอบรมและเอกสารประกอบสำหรับสถาบันที่ประสงค์จะขอรับรองวิทยฐานะ",
    publishedAt: "2026-04-01T03:00:00.000Z",
    createdAt: "2026-04-01T03:00:00.000Z",
    updatedAt: "2026-04-01T03:00:00.000Z",
    createdBy: { userId: "seed", userName: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" },
    attachment: {
      name: "mock-course-syllabus.pdf",
      type: "application/pdf",
      size: 0,
      url: "/documents/syllabi/mock-course-syllabus.pdf",
    },
  },
];
