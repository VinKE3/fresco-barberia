import Link from "next/link";
import { asc, eq, gte } from "drizzle-orm";
import {
  ArrowRight,
  Cake,
  CalendarPlus,
  Clock,
  Gift,
  MapPin,
  Phone,
  QrCode,
  Scissors,
  Sparkles,
} from "lucide-react";
import { FrescoLogo } from "@/components/shared/fresco-logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/db";
import {
  branches,
  branchScheduleOverrides,
  loyaltyTiers,
  promoSettings,
  services,
} from "@/db/schema";
import { getLimaTodayInfo } from "@/features/appointments/services/availability.service";
import { getCurrentSession } from "@/lib/security/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const limaNow = getLimaTodayInfo();

  const [session, activeBranches, activeServices, activeTiers, promoRows, upcomingOverrides] =
    await Promise.all([
      getCurrentSession(),
      db
        .select({
          id: branches.id,
          name: branches.name,
          district: branches.district,
          address: branches.address,
          phone: branches.phone,
        })
        .from(branches)
        .where(eq(branches.isActive, true))
        .orderBy(asc(branches.name)),
      db
        .select({
          id: services.id,
          name: services.name,
          description: services.description,
          price: services.price,
          durationMinutes: services.durationMinutes,
          stampsAwarded: services.stampsAwarded,
        })
        .from(services)
        .where(eq(services.isActive, true))
        .orderBy(asc(services.price)),
      db
        .select({
          id: loyaltyTiers.id,
          name: loyaltyTiers.name,
          stampsRequired: loyaltyTiers.stampsRequired,
          description: loyaltyTiers.description,
        })
        .from(loyaltyTiers)
        .where(eq(loyaltyTiers.isActive, true))
        .orderBy(asc(loyaltyTiers.stampsRequired)),
      db
        .select()
        .from(promoSettings)
        .where(eq(promoSettings.key, "default"))
        .limit(1),
      db
        .select({
          id: branchScheduleOverrides.id,
          branchId: branchScheduleOverrides.branchId,
          date: branchScheduleOverrides.date,
          reason: branchScheduleOverrides.reason,
        })
        .from(branchScheduleOverrides)
        .where(gte(branchScheduleOverrides.date, limaNow.dateYmd))
        .orderBy(asc(branchScheduleOverrides.date))
        .limit(4),
    ]);

  const promo = promoRows[0];
  const portalHref = session
    ? session.role === "client"
      ? "/mi-cuenta"
      : "/dashboard"
    : "/login";

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="shrink-0">
            <FrescoLogo size="sm" showWordmark />
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href={portalHref}
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "rounded-full font-semibold"
              )}
            >
              {session ? "Ir a mi cuenta" : "Iniciar sesión"}
            </Link>
            <Link
              href={session ? "/mi-cuenta/reservar" : "/register"}
              className={cn(
                buttonVariants({ size: "sm" }),
                "rounded-full px-4 font-bold"
              )}
            >
              {session ? "Reservar turno" : "Crear cuponera QR"}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero Asimétrico */}
        <section className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <Badge
              variant="secondary"
              className="rounded-full px-3.5 py-1 text-xs font-bold text-brand-deep"
            >
              <Sparkles className="mr-1.5 size-3.5 text-primary" />
              Villa El Salvador · Villa María del Triunfo
            </Badge>

            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
              Tu corte al punto,{" "}
              <span className="text-brand-deep">tu cuponera QR</span> en el
              celular.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Reserva tu turno online sin hacer cola, acumula sellos en cada
              corte u ondulado, invita a tus amigos y disfruta tu descuento
              especial durante todo el mes de tu cumpleaños.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={session ? "/mi-cuenta/reservar" : "/register"}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-12 rounded-full px-6 text-sm font-bold shadow-xs"
                )}
              >
                <CalendarPlus className="size-4" />
                {session ? "Reservar turno ahora" : "Registrarme y sacar QR"}
                <ArrowRight className="size-4" />
              </Link>

              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "lg" }),
                  "h-12 rounded-full px-6 text-sm font-bold"
                )}
              >
                <QrCode className="size-4" />
                Ver demo / Iniciar sesión
              </Link>
            </div>
          </div>

          {/* Vista previa de tarjeta de fidelidad estilo captura */}
          <div className="lg:col-span-5">
            <Card className="rounded-3xl border border-border bg-card shadow-sm ring-0">
              <CardContent className="flex flex-col items-center p-6 text-center sm:p-7">
                <FrescoLogo size="lg" />
                <h2 className="mt-3 text-xl font-extrabold tracking-tight text-foreground">
                  Acumula puntos y gana premios
                </h2>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-1.5 text-xs font-bold text-primary-foreground">
                  <QrCode className="size-3.5" />
                  Escanéame en caja
                </span>

                <div className="mt-5 grid w-full gap-2 text-left">
                  {activeTiers.map((tier) => (
                    <div
                      key={tier.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background px-3.5 py-2.5"
                    >
                      <span className="text-xs font-bold text-foreground">
                        {tier.name}
                      </span>
                      <Badge
                        variant="secondary"
                        className="shrink-0 rounded-full text-[11px] font-extrabold tabular-nums text-brand-deep"
                      >
                        {tier.stampsRequired} sellos
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Bento: Sedes VES y VMT + Beneficios */}
        <section className="grid gap-5 lg:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {activeBranches.map((branch) => {
              const branchOverrides = upcomingOverrides.filter(
                (o) => o.branchId === branch.id
              );
              return (
                <Card
                  key={branch.id}
                  className="rounded-3xl border border-border bg-card shadow-xs ring-0"
                >
                  <CardContent className="flex h-full flex-col justify-between space-y-4 p-5 sm:p-6">
                    <div className="space-y-2">
                      <Badge
                        variant="secondary"
                        className="rounded-full text-[11px] font-bold text-brand-deep"
                      >
                        <MapPin className="mr-1 size-3 text-primary" />
                        Sede {branch.district}
                      </Badge>
                      <h3 className="text-lg font-extrabold text-foreground">
                        {branch.name}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {branch.address}
                      </p>
                    </div>

                    <div className="space-y-2 border-t border-border pt-3 text-xs">
                      <p className="flex items-center gap-2 font-semibold text-foreground">
                        <Clock className="size-3.5 text-primary" />
                        Lun–Sáb 09:00–21:00 · Dom 10:00–19:00
                      </p>
                      <p className="flex items-center gap-2 font-semibold tabular-nums text-muted-foreground">
                        <Phone className="size-3.5 text-primary" />
                        {branch.phone}
                      </p>
                      {branchOverrides[0] && (
                        <p className="rounded-xl bg-secondary/70 px-2.5 py-1.5 font-semibold tabular-nums text-brand-deep">
                          {branchOverrides[0].date}: {branchOverrides[0].reason}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="grid gap-4 lg:col-span-4">
            <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
              <CardContent className="flex items-start gap-3.5 p-5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-secondary text-brand-deep">
                  <Cake className="size-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">
                    Mes de cumpleaños
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {promo?.birthdayDiscountPercent ?? 15}% OFF especial en un
                    servicio durante todo el mes de tu cumpleaños.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
              <CardContent className="flex items-start gap-3.5 p-5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-secondary text-brand-deep">
                  <Gift className="size-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">
                    Trae a tu pata
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Comparte tu código de referido y gana S/{" "}
                    <span className="font-bold tabular-nums">
                      {promo?.referralRewardValue ?? "10.00"}
                    </span>{" "}
                    de descuento cuando complete su primera visita.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Catálogo de servicios */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
                Servicios en VES y VMT
              </h2>
              <p className="text-sm text-muted-foreground">
                Cada servicio suma sellos automáticos al escanear tu QR.
              </p>
            </div>
            <Link
              href={session ? "/mi-cuenta/reservar" : "/register"}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-deep hover:underline"
            >
              <Scissors className="size-4" />
              Agendar cualquiera de estos servicios
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeServices.map((srv) => (
              <Card
                key={srv.id}
                className="rounded-2xl border border-border bg-card shadow-xs ring-0"
              >
                <CardContent className="flex h-full flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-extrabold text-foreground">
                        {srv.name}
                      </h3>
                      <span className="shrink-0 text-base font-extrabold tabular-nums text-brand-deep">
                        S/ {srv.price}
                      </span>
                    </div>
                    {srv.description && (
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        {srv.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs font-semibold tabular-nums text-muted-foreground">
                    <span>{srv.durationMinutes} min</span>
                    <Badge
                      variant="secondary"
                      className="rounded-full text-[11px] font-bold text-brand-deep"
                    >
                      +{srv.stampsAwarded}{" "}
                      {srv.stampsAwarded === 1 ? "sello" : "sellos"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
