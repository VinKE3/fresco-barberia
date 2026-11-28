import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarClock,
  CalendarPlus,
  Gift,
  MapPin,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LoyaltyQrCard } from "@/features/client-portal/components/loyalty-qr-card";
import { getClientPortalOverview } from "@/features/client-portal/services/client-portal.service";
import { requireSession } from "@/lib/security/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function formatShortLima(date: Date) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(date));
}

export default async function ClientPortalPage() {
  const session = await requireSession();
  const overview = await getClientPortalOverview(session.userId);

  if (!overview) {
    redirect("/login");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <LoyaltyQrCard
          fullName={overview.user.fullName}
          qrDataUrl={overview.qrDataUrl}
          qrCodeToken={overview.user.qrCodeToken}
          loyaltyStamps={overview.user.loyaltyStamps}
          stampsCycleMax={overview.promo.stampsCycleMax}
          tiers={overview.tiers}
          isBirthdayMonth={overview.isBirthdayMonth}
          birthdayBenefitAvailable={overview.birthdayBenefitAvailable}
          birthdayDiscountPercent={overview.promo.birthdayDiscountPercent}
        />
      </div>

      <div className="space-y-5 lg:col-span-5">
        {/* Próximos turnos */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="space-y-4 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="size-4 text-primary" />
                <h2 className="text-base font-extrabold text-foreground">
                  Tus próximos turnos
                </h2>
              </div>
              <Link
                href="/mi-cuenta/turnos"
                className="text-xs font-bold text-brand-deep hover:underline"
              >
                Ver todos
              </Link>
            </div>

            {overview.upcomingAppointments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-background p-4 text-center">
                <p className="text-sm text-muted-foreground">
                  No tienes turnos pendientes por ahora.
                </p>
                <Link
                  href="/mi-cuenta/reservar"
                  className={cn(
                    buttonVariants({ size: "sm" }),
                    "mt-3 rounded-full font-bold"
                  )}
                >
                  <CalendarPlus className="size-3.5" />
                  Agendar corte
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {overview.upcomingAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="rounded-2xl border border-border bg-background p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold tabular-nums text-brand-deep">
                        {formatShortLima(appt.scheduledStart)}
                      </span>
                      <Badge
                        variant="secondary"
                        className="rounded-full text-[11px] font-bold text-brand-deep"
                      >
                        {appt.branchDistrict}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-extrabold text-foreground">
                      {appt.serviceName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Con {appt.barberName} · S/{" "}
                      <span className="tabular-nums">{appt.servicePrice}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tarjeta resumen de referidos y sede */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gift className="size-4 text-primary" />
                <h2 className="text-base font-extrabold text-foreground">
                  Referidos y sede
                </h2>
              </div>
              <Badge className="rounded-full bg-secondary text-xs font-bold tabular-nums text-brand-deep">
                {overview.user.referralCode}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-border bg-background p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Visitas totales
                </p>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-foreground">
                  {overview.user.totalVisits}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Amigos premiados
                </p>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-success">
                  {overview.referralCounts.rewarded}
                </p>
              </div>
            </div>

            {overview.preferredBranch && (
              <div className="flex items-center gap-2 rounded-2xl bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground">
                <MapPin className="size-3.5 shrink-0 text-primary" />
                <span>
                  Sede habitual:{" "}
                  <strong className="text-foreground">
                    {overview.preferredBranch.district}
                  </strong>
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Últimos movimientos de sellos */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <h2 className="text-base font-extrabold text-foreground">
                Actividad reciente
              </h2>
            </div>

            {overview.recentLedger.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Tus sellos y canjes aparecerán aquí cuando escaneen tu QR en
                caja.
              </p>
            ) : (
              <div className="space-y-2">
                {overview.recentLedger.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {ev.notes ?? ev.type}
                      </p>
                      <p className="text-[11px] tabular-nums text-muted-foreground">
                        {ev.branchDistrict} · {formatShortLima(ev.createdAt)}
                      </p>
                    </div>
                    {ev.stampsDelta !== 0 && (
                      <Badge
                        variant="secondary"
                        className="shrink-0 rounded-full font-bold tabular-nums text-brand-deep"
                      >
                        {ev.stampsDelta > 0
                          ? `+${ev.stampsDelta}`
                          : ev.stampsDelta}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
