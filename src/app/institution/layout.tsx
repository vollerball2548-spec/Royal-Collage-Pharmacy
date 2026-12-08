import { InstitutionWorkspaceLayout } from "@/roles/institution/components/InstitutionWorkspaceLayout";

export default function InstitutionLayout({ children }: { children: React.ReactNode }) {
  return <InstitutionWorkspaceLayout>{children}</InstitutionWorkspaceLayout>;
}
