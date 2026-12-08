import type { RegistrationInvoice } from "@/roles/shared/features/finance";
import { RESIDENCY_TUITION_PER_TERM } from "@/domain/training/guide";

export const TERM_REGISTRATION_FEE = RESIDENCY_TUITION_PER_TERM;

export function normalizeAcademicTerm(value: string): string | null {
  const term = value.replace(/\s+/g, "");
  return /^[12]\/\d{4}$/.test(term) ? term : null;
}

/** ใบแจ้งชำระรุ่นเดิมอ้างรายวิชาเดียว ส่วนใบแจ้งรายเทอมครอบคลุมทุกรายวิชาที่เลือก */
export function invoiceCoversRegistration(invoice: RegistrationInvoice, registrationId: string): boolean {
  return invoice.registrationId === registrationId || Boolean(invoice.registrationIds?.includes(registrationId));
}
