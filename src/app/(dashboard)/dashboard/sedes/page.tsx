import { redirect } from "next/navigation";
import { BranchesManager } from "@/features/branches/components/branches-manager";
import { listBranchesForStaff } from "@/features/branches/services/branch.service";
import { requireSession } from "@/lib/security/session";

export const dynamic = "force-dynamic";

export default async function DashboardSedesPage() {
  const session = await requireSession(["owner", "manager", "barber"]);
  if (session.role === "client") {
    redirect("/mi-cuenta");
  }

  const branches = await listBranchesForStaff(session);

  return <BranchesManager branches={branches} userRole={session.role} />;
}
