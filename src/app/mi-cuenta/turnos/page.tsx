import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { AppointmentsList } from "@/features/client-portal/components/appointments-list";
import { getClientAppointments } from "@/features/client-portal/services/client-portal.service";
import { requireSession } from "@/lib/security/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TurnosPage() {
  const session = await requireSession();
  const items = await getClientAppointments(session.userId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Mis turnos
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulta tus reservas activas, coordina por WhatsApp o cancela con
            anticipación.
          </p>
        </div>

        <Link
          href="/mi-cuenta/reservar"
          className={cn(
            buttonVariants({ size: "default" }),
            "h-10 rounded-full px-5 font-bold"
          )}
        >
          <CalendarPlus className="size-4" />
          Nuevo turno
        </Link>
      </div>

      <AppointmentsList items={items} />
    </div>
  );
}
