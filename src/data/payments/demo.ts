/**
 * ตัวช่วยหน้าชำระเงินแบบเดโม่ — ไม่มีการตัดเงินจริง และไม่เก็บ/ส่งข้อมูลบัตรไปที่ใด
 * (Payment Adapter รับเฉพาะช่องทาง ยอด และเลขอ้างอิง)
 */

export const DEMO_TEST_CARD = "4242 4242 4242 4242";
/** บัตรทดสอบที่จำลองว่าธนาคารปฏิเสธ */
export const DEMO_DECLINED_CARD = "4000 0000 0000 0002";

export const digitsOnly = (value: string) => value.replace(/\D/g, "");

/** แสดงเลขบัตรเป็นกลุ่มละ 4 หลัก (สูงสุด 16 หลัก) */
export function formatCardNumber(value: string) {
  return digitsOnly(value).slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** MM/YY ขณะพิมพ์ */
export function formatExpiry(value: string) {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function passesLuhn(number: string) {
  const digits = digitsOnly(number);
  if (digits.length < 13) return false;
  let sum = 0;
  for (let index = 0; index < digits.length; index += 1) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

export interface CardInput { number: string; name: string; expiry: string; cvv: string }

/** ข้อผิดพลาดของแบบฟอร์มบัตร (ว่าง = ใช้ได้) */
export function cardErrors(card: CardInput, now: Date = new Date()): Partial<Record<keyof CardInput, string>> {
  const errors: Partial<Record<keyof CardInput, string>> = {};
  if (!passesLuhn(card.number) || digitsOnly(card.number).length !== 16) errors.number = "หมายเลขบัตรไม่ถูกต้อง";
  if (!card.name.trim()) errors.name = "กรุณากรอกชื่อบนบัตร";
  const match = /^(\d{2})\/(\d{2})$/.exec(card.expiry);
  const month = match ? Number(match[1]) : 0;
  if (!match || month < 1 || month > 12) errors.expiry = "รูปแบบวันหมดอายุคือ ดด/ปป";
  else {
    // บัตรใช้ได้ถึงสิ้นเดือนที่ระบุ
    const endOfMonth = new Date(2000 + Number(match[2]), month, 1);
    if (endOfMonth <= now) errors.expiry = "บัตรหมดอายุแล้ว";
  }
  if (!/^\d{3}$/.test(card.cvv)) errors.cvv = "CVV 3 หลัก";
  return errors;
}

export const isDeclinedTestCard = (number: string) => digitsOnly(number) === digitsOnly(DEMO_DECLINED_CARD);

/**
 * ลาย QR ตัวอย่างจากเลขอ้างอิง (21×21 ช่อง) — ไม่ใช่ QR พร้อมเพย์จริง สแกนไม่ได้
 * shortcut: ภาพจำลอง — ใช้ QR พร้อมเพย์จาก payment gateway เมื่อเชื่อมระบบจริง
 */
export function demoQrCells(reference: string, size = 21): boolean[][] {
  let seed = [...reference].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 2166136261);
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const finder = (row: number, col: number) => {
    const inBox = (r: number, c: number) => r >= 0 && r < 7 && c >= 0 && c < 7;
    const corners: [number, number][] = [[0, 0], [0, size - 7], [size - 7, 0]];
    for (const [r0, c0] of corners) {
      const r = row - r0;
      const c = col - c0;
      if (inBox(r, c)) return r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
      if (r >= -1 && r <= 7 && c >= -1 && c <= 7) return false;
    }
    return undefined;
  };
  return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, col) => finder(row, col) ?? next() > 0.5));
}
