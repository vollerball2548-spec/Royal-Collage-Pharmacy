export const REGISTRATION_PAYMENT_GRACE_DAYS = 14;
export const REGISTRATION_PAYMENT_LATE_FEE = 500;

export interface RegistrationPaymentPolicy {
  readonly term: string;
  readonly opensAt: string;
  readonly closesAt: string;
  readonly graceDays: typeof REGISTRATION_PAYMENT_GRACE_DAYS;
  readonly lateFee: typeof REGISTRATION_PAYMENT_LATE_FEE;
}

export type RegistrationPaymentPolicies = Readonly<Partial<Record<string, RegistrationPaymentPolicy>>>;

const academicTermPattern = /^\s*([12])\s*\/\s*(\d{4})\s*$/;
const localDateTimePattern = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2}))?$/;
const instantPattern = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;
const bangkokDateTimeFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Bangkok",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export function normalizeRegistrationPaymentTerm(value: string): string | undefined {
  const match = academicTermPattern.exec(value);
  return match ? `${match[1]}/${match[2]}` : undefined;
}

export function formatRegistrationPaymentLocalDateTime(instant: string): string {
  const date = new Date(instant);
  if (!Number.isFinite(date.getTime())) return "";

  const parts = bangkokDateTimeFormatter.formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}:${value("second")}`;
}

export function parseBangkokLocalDateTime(value: string): string | undefined {
  const match = localDateTimePattern.exec(value);
  if (!match) return undefined;
  const local = `${match[1]}:${match[2] ?? "00"}`;
  const instant = `${local}+07:00`;
  return formatRegistrationPaymentLocalDateTime(instant) === local ? instant : undefined;
}

function isValidInstant(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = instantPattern.exec(value);
  if (!match) return false;

  const date = new Date(value);
  const local = `${match[1]}:${match[2] ?? "00"}`;
  const calendar = new Date(`${local}Z`);
  return Number.isFinite(date.getTime())
    && Number.isFinite(calendar.getTime())
    && calendar.toISOString().startsWith(`${local}.`);
}

export function createRegistrationPaymentPolicy(input: {
  term: string;
  opensAt: string;
  closesAt: string;
}): RegistrationPaymentPolicy {
  const term = normalizeRegistrationPaymentTerm(input.term);
  if (!term) throw new Error("กรุณาระบุภาคการศึกษาให้ถูกต้อง เช่น 1/2569");

  const opensAt = parseBangkokLocalDateTime(input.opensAt);
  const closesAt = parseBangkokLocalDateTime(input.closesAt);
  if (!opensAt || !closesAt) throw new Error("กรุณาระบุวันและเวลาเปิดและปิดรับชำระเงินให้ถูกต้อง");
  if (Date.parse(closesAt) <= Date.parse(opensAt)) {
    throw new Error("วันและเวลาปิดรับชำระเงินต้องอยู่หลังวันและเวลาเปิดรับชำระเงิน");
  }

  return {
    term,
    opensAt,
    closesAt,
    graceDays: REGISTRATION_PAYMENT_GRACE_DAYS,
    lateFee: REGISTRATION_PAYMENT_LATE_FEE,
  };
}

export function normalizeRegistrationPaymentPolicies(value: unknown): RegistrationPaymentPolicies {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const entries = Object.entries(value).flatMap(([key, stored]) => {
    const term = normalizeRegistrationPaymentTerm(key);
    if (!term || !stored || typeof stored !== "object" || stored.term !== term) return [];

    const { opensAt, closesAt } = stored;
    if (!isValidInstant(opensAt) || !isValidInstant(closesAt) || Date.parse(closesAt) <= Date.parse(opensAt)) return [];

    const policy: RegistrationPaymentPolicy = {
      term,
      opensAt,
      closesAt,
      graceDays: REGISTRATION_PAYMENT_GRACE_DAYS,
      lateFee: REGISTRATION_PAYMENT_LATE_FEE,
    };
    return [[term, policy] as const];
  });
  return Object.fromEntries(entries);
}

export function getRegistrationPaymentPolicy(
  policies: RegistrationPaymentPolicies | undefined,
  term: string,
): RegistrationPaymentPolicy | undefined {
  const normalizedTerm = normalizeRegistrationPaymentTerm(term);
  return normalizedTerm ? policies?.[normalizedTerm] : undefined;
}
