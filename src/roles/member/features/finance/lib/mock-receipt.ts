import { formatPortalDateTime } from "@/roles/member/features/portal/ApprovalTimeline";

export interface MockReceipt {
  number: string;
  documentReference: string;
  paymentReference?: string;
  payer: string;
  payee?: string;
  description: string;
  baseAmount?: number;
  lateFee?: number;
  amount?: number;
  paidAt?: string;
}

export const receiptTitle = "ใบเสร็จรับเงินอิเล็กทรอนิกส์ (E-receipt)";
export const receiptNotice = "เอกสารจำลองสำหรับทดสอบระบบ ใช้เป็นหลักฐานการชำระเงินหรือเอกสารทางภาษีไม่ได้";

function formatReceiptAmount(amount?: number) {
  return amount === undefined ? "—" : `${amount.toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} บาท`;
}

export function mockReceiptDetails(receipt: MockReceipt) {
  const feeDetails = receipt.lateFee && receipt.lateFee > 0 ? [
    { label: "ค่าลงทะเบียน", value: formatReceiptAmount(receipt.baseAmount) },
    { label: "ค่าปรับชำระล่าช้า", value: formatReceiptAmount(receipt.lateFee) },
  ] : [];

  return [
    { label: "เลขที่ใบเสร็จ", value: receipt.number },
    { label: "เลขที่เอกสารอ้างอิง", value: receipt.documentReference },
    { label: "เลขอ้างอิงการชำระเงิน", value: receipt.paymentReference || "—" },
    { label: "ชื่อผู้ชำระเงิน", value: receipt.payer },
    { label: "ผู้รับชำระ", value: receipt.payee || "—" },
    { label: "รายการ", value: receipt.description },
    { label: "วันที่ชำระเงิน (เวลาไทย)", value: formatPortalDateTime(receipt.paidAt) },
    ...feeDetails,
    { label: "ยอดที่ชำระ", value: formatReceiptAmount(receipt.amount) },
  ];
}
