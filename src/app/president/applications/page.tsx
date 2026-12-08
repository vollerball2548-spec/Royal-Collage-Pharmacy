"use client";

import { usePresidentAccess } from "@/roles/president/president-access";
import { ForbiddenState, LoadingState } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { ApplicationReviewPage } from "@/roles/shared/forms/ApplicationReviewPage";

export default function Page() {
  const { assignment, isReady, storageError } = usePresidentAccess();

  if (!isReady) return <LoadingState />;
  if (storageError || assignment?.organisationScope.kind !== "college") {
    return <ForbiddenState description={storageError || "รายการนี้สำหรับประธานวิทยาลัยที่อยู่ในวาระเท่านั้น"} />;
  }

  return (
    <ApplicationReviewPage
      mode="president"
      presidentTerm={assignment}
      title="พิจารณาใบสมัครสอบ"
      description="ตรวจใบสมัครของวิทยาลัยที่เจ้าหน้าที่ส่งมา อนุมัติให้ประกาศสิทธิ์สอบ หรือส่งคืนเจ้าหน้าที่พร้อมระบุเหตุผล"
    />
  );
}
