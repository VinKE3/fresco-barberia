import { redirect } from "next/navigation";
import { PosTerminal } from "@/features/pos/components/pos-terminal";
import { getPosBootstrapData } from "@/features/pos/services/pos.service";
import { requireSession } from "@/lib/security/session";

export const dynamic = "force-dynamic";

type CajaPageProps = {
  searchParams: Promise<{ branchId?: string; appointmentId?: string }>;
};

export default async function CajaPage({ searchParams }: CajaPageProps) {
  const session = await requireSession(["owner", "manager", "barber"]);
  if (session.role === "client") {
    redirect("/mi-cuenta");
  }

  const params = await searchParams;
  const data = await getPosBootstrapData(
    session,
    params.branchId,
    params.appointmentId
  );

  return <PosTerminal {...data} />;
}
