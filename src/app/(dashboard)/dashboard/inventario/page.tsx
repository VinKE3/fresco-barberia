import { redirect } from "next/navigation";
import { InventoryManager } from "@/features/inventory/components/inventory-manager";
import { getInventoryDashboardData } from "@/features/inventory/services/inventory.service";
import { requireSession } from "@/lib/security/session";

export const dynamic = "force-dynamic";

type InventarioPageProps = {
  searchParams: Promise<{ branchId?: string }>;
};

export default async function InventarioPage({
  searchParams,
}: InventarioPageProps) {
  const session = await requireSession(["owner", "manager", "barber"]);
  if (session.role === "client") {
    redirect("/mi-cuenta");
  }

  const params = await searchParams;
  const data = await getInventoryDashboardData(session, params.branchId);

  return <InventoryManager {...data} userRole={session.role} />;
}
