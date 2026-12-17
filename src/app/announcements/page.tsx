import type { Metadata } from "next";

import { PublicInformationPage } from "@/roles/shared/components/layout/PublicInformationPage";
import { institutionInfo } from "@/roles/shared/data";
import { CompletionAnnouncements } from "@/roles/shared/forms/CompletionAnnouncements";

export const metadata: Metadata = { title: `ประกาศ | ${institutionInfo.nameTh}` };

export default function AnnouncementsPage() {
  return (
    <PublicInformationPage eyebrow="Announcements" title="ประกาศราชวิทยาลัย" description="ดาวน์โหลดประกาศรับรองผลเพื่อขอใบประกาศนียบัตรผ่านระบบ E-Service สภาเภสัชกรรม">
      <CompletionAnnouncements />
    </PublicInformationPage>
  );
}
