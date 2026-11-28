import Link from "next/link";
import { redirect } from "next/navigation";
import { and, asc, eq, gte, lt, lte, sql } from "drizzle-orm";
import {
  AlertTriangle,
  Building2,
  Cake,
  CalendarDays,
  MapPin,
  Package,
  ScanLine,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/db";
import {
  appointments,
  branches,
  branchInventory,
  products,
  users,
} from "@/db/schema";
import { getLimaTodayInfo } from "@/features/appointments/services/availability.service";
import { requireSession } from "@/lib/security/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requireSession(["owner", "manager", "barber"]);
  if (session.role === "client") {
    redirect("/mi-cuenta");
  }

  const limaNow = getLimaTodayInfo();
  const todayStart = new Date(`${limaNow.dateYmd}T00:00:00-05:00`);
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
  const currentMonth = Number(limaNow.dateYmd.split("-")[1]);

  const [staffRow, allBranches, todayAppointments, lowStockRows, birthdayClients] =
    await Promise.all([
      db
        .select({
          fullName: users.fullName,
          role: users.role,
        })
        .from(users)
        .where(eq(users.id, session.userId))
        .limit(1),
      db
        .select({
          id: branches.id,
          name: branches.name,
          district: branches.district,
          address: branches.address,
        })
        .from(branches)
        .where(eq(branches.isActive, true))
        .orderBy(asc(branches.name)),
      db
        .select({
          id: appointments.id,
          branchId: appointments.branchId,
        })
        .from(appointments)
        .where(
          and(
            gte(appointments.scheduledStart, todayStart),
            lt(appointments.scheduledStart, todayEnd)
          )
        ),
      db
        .select({
          branchDistrict: branches.district,
          productName: products.name,
          quantity: branchInventory.quantity,
          minStock: branchInventory.minStock,
        })
        .from(branchInventory)
        .innerJoin(branches, eq(branchInventory.branchId, branches.id))
        .innerJoin(products, eq(branchInventory.productId, products.id))
        .where(lte(branchInventory.quantity, branchInventory.minStock)),
      db
        .select({
          id: users.id,
          fullName: users.fullName,
          whatsapp: users.whatsapp,
        })
        .from(users)
        .where(
          and(
            eq(users.role, "client"),
            sql`EXTRACT(MONTH FROM ${users.birthDate}) = ${currentMonth}`
          )
        ),
    ]);

  const staff = staffRow[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Hola, {staff?.fullName ?? "Equipo Fresco"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Resumen operativo en vivo de tus sedes activas ({limaNow.dateYmd}).
          </p>
        </div>

        <Link
          href="/dashboard/sedes"
          className={cn(
            buttonVariants({ size: "default" }),
            "h-10 rounded-full px-5 font-bold"
          )}
        >
          <Building2 className="size-4" />
          Gestionar sedes y feriados
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-5">
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4 text-primary" />
                <h2 className="text-base font-extrabold text-foreground">
                  Turnos de hoy por sede
                </h2>
              </div>
              <Link
                href="/dashboard/sedes"
                className="text-xs font-bold text-brand-deep hover:underline"
              >
                Editar sedes
              </Link>
            </div>

            <div className="space-y-2.5">
              {allBranches.map((b) => {
                const count = todayAppointments.filter(
                  (a) => a.branchId === b.id
                ).length;
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                        <MapPin className="size-4 shrink-0 text-primary" />
                        <span className="truncate">{b.district}</span>
                      </p>
                      <p className="truncate pl-5.5 text-xs text-muted-foreground">
                        {b.address}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className="shrink-0 rounded-full font-extrabold tabular-nums text-brand-deep"
                    >
                      {count} turnos
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-warning" />
              <h2 className="text-base font-extrabold text-foreground">
                Alertas de stock bajo
              </h2>
            </div>

            {lowStockRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Todo el inventario está sobre el mínimo.
              </p>
            ) : (
              <div className="space-y-2">
                {lowStockRows.map((item, idx) => (
                  <div
                    key={`${item.branchDistrict}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-foreground">
                        {item.productName}
                      </p>
                      <p className="text-muted-foreground">
                        {item.branchDistrict}
                      </p>
                    </div>
                    <span className="shrink-0 font-extrabold tabular-nums text-foreground">
                      {item.quantity} / {item.minStock}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-3">
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-2">
              <Cake className="size-4 text-primary" />
              <h2 className="text-base font-extrabold text-foreground">
                Cumpleañeros del mes
              </h2>
            </div>

            {birthdayClients.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Sin cumpleañeros registrados este mes.
              </p>
            ) : (
              <div className="space-y-2">
                {birthdayClients.map((client) => (
                  <div
                    key={client.id}
                    className="rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs"
                  >
                    <p className="font-bold text-foreground">
                      {client.fullName}
                    </p>
                    <p className="tabular-nums text-muted-foreground">
                      {client.whatsapp}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border border-primary/30 bg-secondary/50 shadow-none ring-0">
        <CardContent className="flex flex-col justify-between gap-4 p-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-foreground">
                Accesos operativos diarios
              </h3>
              <p className="text-xs text-muted-foreground">
                Atiende clientes al paso, escanea cuponeras QR, cobra con
                Yape/Plin/Efectivo y controla tu inventario por sede.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/agenda"
              className={cn(
                buttonVariants({ variant: "secondary", size: "sm" }),
                "rounded-full font-bold"
              )}
            >
              <CalendarDays className="size-3.5" />
              Agenda & Walk-in
            </Link>
            <Link
              href="/dashboard/caja"
              className={cn(
                buttonVariants({ size: "sm" }),
                "rounded-full font-bold"
              )}
            >
              <ScanLine className="size-3.5" />
              Caja & Escáner QR
            </Link>
            <Link
              href="/dashboard/inventario"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "rounded-full font-bold"
              )}
            >
              <Package className="size-3.5" />
              Inventario Kardex
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
