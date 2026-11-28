import { redirect } from "next/navigation";
import { AgendaBoard } from "@/features/operations/components/agenda-board";
import { getDailyAgendaData } from "@/features/operations/services/agenda.service";
import { requireSession } from "@/lib/security/session";

export const dynamic = "force-dynamic";

type AgendaPageProps = {
  searchParams: Promise<{ branchId?: string; date?: string }>;
};

export default async function AgendaPage({ searchParams }: AgendaPageProps) {
  const session = await requireSession(["owner", "manager", "barber"]);
  if (session.role === "client") {
    redirect("/mi-cuenta");
  }

  const params = await searchParams;
  const data = await getDailyAgendaData(
    session,
    params.branchId,
    params.date
  );

  return <AgendaBoard {...data} />;
}
