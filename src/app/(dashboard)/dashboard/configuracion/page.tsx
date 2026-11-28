import { redirect } from "next/navigation";
import { ManagementCenter } from "@/features/management/components/management-center";
import { getManagementBootstrapData } from "@/features/management/services/management.service";
import { requireSession } from "@/lib/security/session";

export const dynamic = "force-dynamic";

export default async function ConfiguracionPage() {
  const session = await requireSession(["owner", "manager"]);
  if (session.role === "client") {
    redirect("/mi-cuenta");
  }

  const data = await getManagementBootstrapData();

  return <ManagementCenter {...data} userRole={session.role} />;
}
