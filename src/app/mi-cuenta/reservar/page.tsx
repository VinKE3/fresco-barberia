import { BookingWizard } from "@/features/client-portal/components/booking-wizard";
import { getBookingCatalog } from "@/features/client-portal/services/client-portal.service";
import { requireSession } from "@/lib/security/session";

export const dynamic = "force-dynamic";

export default async function ReservarPage() {
  const session = await requireSession();
  const catalog = await getBookingCatalog(session.userId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Reserva tu turno online
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Horarios reales según la programación y feriados de cada sede (VES y
          VMT).
        </p>
      </div>

      <BookingWizard
        preferredBranchId={catalog.preferredBranchId}
        todayYmd={catalog.todayYmd}
        branches={catalog.branches}
        services={catalog.services}
        barbers={catalog.barbers}
        upcomingOverrides={catalog.upcomingOverrides}
      />
    </div>
  );
}
