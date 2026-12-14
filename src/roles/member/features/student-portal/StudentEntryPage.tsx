import { Badge } from "@/components/ui/badge";
import { applicationFlowLabels } from "@/domain/applications/flow";
import { admissionWording } from "@/roles/shared/features/admissions/program-offerings";
import Link from "next/link";
import { Icon, NavButton, StudentHeader, StudentPage } from "./StudentUI";

/** จุดเริ่มต้นเดียวของ "สมัครเรียน / สมัครสอบ" (ดีไซน์จาก pharmacy-main เชื่อมกับ workflow จริง) */
type EntryPath = {
  href: string;
  title: string;
  icon: string;
  eyebrow: string;
  description: string;
  tags: readonly string[];
  footer: string;
  steps?: string;
};

/** จำนวนขั้นตอนการสมัคร (นับจาก flow จริงของใบสมัคร) */
const stepsText = (parts: readonly [string, number][]) =>
  `ขั้นตอนการสมัคร: ${parts.map(([label, count]) => `${label} ${count} ขั้น`).join(" · ")}`;
const STUDY = applicationFlowLabels("study", false).length;
const CREDIT_BANK = applicationFlowLabels("study", true).length;
const ENTRANCE = applicationFlowLabels("entrance_exam", false).length;

/** 3 ระดับหลักสูตรการฝึกอบรม (สไลด์ "ภาพรวมโครงสร้าง") — เลือกในหน้า /member/apply/training */
const trainingPaths: readonly EntryPath[] = [
  {
    href: "/member/apply/study",
    title: "1. หลักสูตรระยะสั้น (4 เดือน)",
    icon: "schedule",
    eyebrow: "หลักสูตรระยะสั้น",
    description:
      "สะสมหน่วยกิต CPE และ Credit Bank — สมัครไปยังสถาบันฝึกอบรม ชำระค่าลงทะเบียน แล้วเข้ารับการฝึกอบรม",
    tags: ["CPE", "Credit Bank"],
    footer: "เลือกวิทยาลัยและหลักสูตร",
    steps: stepsText([
      ["CPE", STUDY],
      ["Credit Bank", CREDIT_BANK],
    ]),
  },
  {
    href: "/member/apply/diploma",
    title: "2. หลักสูตรชั้นสูง (1 ปี)",
    icon: "verified",
    eyebrow: "ประกาศนียบัตรชั้นสูง",
    description:
      "ประกาศนียบัตรสาขาเภสัชบำบัด 6 สถาบัน — การคัดเลือก 2 ขั้นตอน: สถาบันฝึกอบรม (สอบสัมภาษณ์) และวิทยาลัยเภสัชบำบัด (สอบข้อเขียนและปากเปล่า)",
    tags: ["เภสัชบำบัด", "สอบคัดเลือก"],
    footer: "เลือกสถาบันและรอบสอบคัดเลือก",
    steps: stepsText([["สอบคัดเลือก", ENTRANCE]]),
  },
  {
    href: "/member/apply/board",
    title: "3. หลักสูตรวุฒิบัตรฯ (4 ปี)",
    icon: "school",
    eyebrow: "หลักสูตรวุฒิบัตรฯ",
    description:
      "Residency Program (เต็มเวลา 4 ปี) และ Credit Bank (หลักสูตรระยะสั้น 4 หลักสูตร + โครงงาน)",
    tags: ["Residency Program", "Credit Bank"],
    footer: "เลือกวิทยาลัยและรูปแบบการฝึกอบรม",
    steps: stepsText([
      ["Residency", ENTRANCE],
      ["Credit Bank", CREDIT_BANK],
    ]),
  },
];

/** หน้าแรกของการสมัคร: รวม 3 หลักสูตรเป็นกลุ่มเดียว + สอบหนังสืออนุมัติ */
const hubPaths: readonly EntryPath[] = [
  {
    href: "/member/apply/training",
    title: "สมัครเข้ารับการฝึกอบรม",
    icon: "school",
    eyebrow: "หลักสูตรการฝึกอบรม",
    description:
      "หลักสูตรระยะสั้น (4 เดือน) · หลักสูตรชั้นสูง (1 ปี) · หลักสูตรวุฒิบัตรฯ (4 ปี) — กดเข้าไปเพื่อเลือกหลักสูตรที่ต้องการสมัคร",
    tags: ["ระยะสั้น 4 เดือน", "ชั้นสูง 1 ปี", "วุฒิบัตรฯ 4 ปี"],
    footer: "เลือกหลักสูตร",
  },
  {
    href: "/member/apply/approval",
    title: "สมัครสอบเพื่อขอหนังสืออนุมัติ",
    icon: "workspace_premium",
    eyebrow: "สอบเพื่อขอหนังสืออนุมัติ",
    description:
      "สมัครสอบเพื่อขอหนังสืออนุมัติแสดงความรู้ความชำนาญโดยไม่ต้องเข้ารับการฝึกอบรม เมื่อสอบผ่าน ให้รอผลพิจารณาจากสภาเภสัชกรรม หากสภาฯ อนุมัติ ระบบจะสร้างคำขอขึ้นทะเบียนสมาชิกสามัญให้",
    tags: ["แยกจากการสอบประเมินผลระหว่างการฝึกอบรม", "ไม่ต้องเข้ารับการฝึกอบรม"],
    footer: "เริ่มกรอกใบสมัคร",
  },
];

function PathCards({ paths }: { paths: readonly EntryPath[] }) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {paths.map((path) => (
        <Link
          key={path.href}
          href={path.href}
          className="group flex flex-col rounded-3xl border border-border bg-card p-7 shadow-app-card transition-all hover:-translate-y-1 hover:border-primary/60 hover:shadow-app-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transform-none md:p-8"
        >
          <div className="flex items-center justify-between">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-brand-soft text-brand-on-soft">
              <Icon name={path.icon} className="text-4xl!" />
            </span>
          </div>
          <p className="mt-7 text-xs font-medium tracking-widest text-primary">{path.eyebrow}</p>
          <h3 className="mt-2 text-2xl font-semibold">{path.title}</h3>
          <p className="mt-4 flex-1 text-sm leading-7 text-muted-foreground">{path.description}</p>
          {path.steps ? (
            <p className="mt-4 rounded-xl bg-surface-container-low px-3 py-2 text-xs font-medium text-foreground">
              {path.steps}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            {path.tags.map((tag) => (
              <Badge key={tag} variant="neutral">
                {tag}
              </Badge>
            ))}
          </div>
          <div className="mt-7 flex items-center justify-between border-t border-border pt-5 text-sm font-medium text-primary">
            {path.footer}
            <Icon name="arrow_forward" />
          </div>
        </Link>
      ))}
    </div>
  );
}

/** หน้าเลือกหลักสูตรการฝึกอบรม 3 ระดับ */
export function TrainingProgramChooser() {
  return (
    <StudentPage>
      <StudentHeader
        eyebrow="หลักสูตรการฝึกอบรม"
        title="สมัครเข้ารับการฝึกอบรม"
        description="เลือกหลักสูตรที่ต้องการสมัคร: หลักสูตรระยะสั้น (4 เดือน) หลักสูตรชั้นสูง (1 ปี) หรือหลักสูตรวุฒิบัตรฯ (4 ปี)"
        action={
          <NavButton href="/member/apply" outline>
            <Icon name="arrow_back" className="text-base" /> ย้อนกลับ
          </NavButton>
        }
      />
      <PathCards paths={trainingPaths} />
    </StudentPage>
  );
}

export default function StudentEntryPage() {
  return (
    <StudentPage>
      <section className="student-hero overflow-hidden rounded-3xl border border-brand-border px-6 py-10 md:px-10 md:py-14">
        <Badge variant="brand">
          <Icon name="school" className="mr-1 text-base" /> {admissionWording.hub}
        </Badge>
        <h2 className="mt-5 max-w-2xl text-3xl font-semibold leading-snug tracking-tight text-foreground md:text-4xl">
          ก้าวต่อไปในวิชาชีพ
          <br />
          <span className="text-primary">เริ่มต้นในเส้นทางของคุณ</span>
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
          ระบบเติมข้อมูลจากทะเบียนสภาเภสัชกรรมให้ บันทึกร่างแล้วกลับมากรอกต่อได้ทุกเมื่อ
        </p>
      </section>
      <PathCards paths={hubPaths} />
    </StudentPage>
  );
}
