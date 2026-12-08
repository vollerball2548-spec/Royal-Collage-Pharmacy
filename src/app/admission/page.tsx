import { redirect } from "next/navigation";

export default function AdmissionEntryPage() {
  redirect("/login?next=/member/apply");
}
