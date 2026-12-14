import { GRADE_CODES, type GradeReportAnnouncement, type GradeReportRow } from "@/domain/grade-reports";

export const GRADE_CSV_HEADER = "studentId,studentName,grade";

export function parseGradeCsv(source: string): GradeReportRow[] {
  const text = source.replace(/^\uFEFF/, "");
  const field = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\r|\n|$)/y;
  const records: string[][] = [];
  let row: string[] = [];
  let hasMore = text.length > 0;

  while (hasMore) {
    const match = field.exec(text);
    if (!match) throw new Error(`รูปแบบ CSV ไม่ถูกต้องที่แถวข้อมูล ${records.length + 1}`);
    const [, quoted, plain, separator] = match;
    row.push((quoted?.replace(/""/g, '"') ?? plain).trim());
    if (separator !== ",") {
      if (row.length !== 1 || row[0]) records.push(row);
      row = [];
    }
    hasMore = separator === "," || field.lastIndex < text.length;
  }

  const [header, ...data] = records;
  if (header?.length !== 3 || header.join(",").toLowerCase() !== GRADE_CSV_HEADER.toLowerCase()) {
    throw new Error(`หัวคอลัมน์ CSV ต้องเป็น ${GRADE_CSV_HEADER}`);
  }
  if (!data.length) throw new Error("ไม่พบข้อมูลผลการเรียนในไฟล์ CSV");

  return data.map(([studentId, studentName, value, ...extra], index) => {
    const grade = GRADE_CODES.find((code) => code === value?.toUpperCase());
    if (!studentId || !studentName || !grade || extra.length) {
      throw new Error(`ข้อมูล CSV แถวที่ ${index + 2} ต้องมีรหัสผู้เรียน ชื่อผู้เข้าอบรม และเกรด S, U, IP, GP หรือ F`);
    }
    return { studentId, studentName, grade };
  });
}

function csvCell(value: string) {
  const literal = /^\s*[=+\-@]|^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${literal.replace(/"/g, '""')}"`;
}

export function trainingResultsCsv({ passList }: GradeReportAnnouncement) {
  return "\uFEFF" + [
    "ลำดับ,ชื่อผู้ผ่านการฝึกอบรม",
    ...passList.map(({ studentName }, index) => `${index + 1},${csvCell(studentName)}`),
  ].join("\r\n");
}
