import type { Metadata } from "next";

import { PublicInformationPage } from "@/roles/shared/components/layout/PublicInformationPage";
import { PublishedTrainingResults } from "@/roles/shared/features/grade-reports/PublishedTrainingResults";

export const metadata: Metadata = {
  title: "ประกาศผลการฝึกอบรม",
  description: "ตรวจสอบและดาวน์โหลดประกาศรายชื่อผู้ผ่านการฝึกอบรมที่ราชวิทยาลัยเผยแพร่",
};

export default function Page() {
  return (
    <PublicInformationPage
      eyebrow="ประกาศราชวิทยาลัย"
      title="ประกาศผลการฝึกอบรม"
      description="ตรวจสอบและดาวน์โหลดรายชื่อผู้ผ่านการฝึกอบรมที่ราชวิทยาลัยประกาศรับรองแล้ว"
    >
      <PublishedTrainingResults />
    </PublicInformationPage>
  );
}
