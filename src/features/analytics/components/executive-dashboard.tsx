"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  Cake,
  CalendarDays,
  Gift,
  MessageCircle,
  Package,
  ScanLine,
  Scissors,
  SlidersHorizontal,
  TrendingUp,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { AnalyticsRange } from "../services/analytics.service";

type ExecutiveDashboardProps = {
  staffName: string;
  staffRole: string;
  range: AnalyticsRange;
  todayYmd: string;
  kpis: {
    totalRevenue: number;
    ordersCount: number;
    servicesRevenue: number;
    productsRevenue: number;
    productsProfit: number;
    internalSupplyCost: number;
    totalDiscounts: number;
    totalCommissions: number;
    totalAppointments: number;
    walkInsCount: number;
    noShowRate: number;
    totalClients: number;
    rewardedReferrals: number;
    pendingReferrals: number;
    paymentTotals: {
      yape: number;
      plin: number;
      cash: number;
      card: number;
      mixed: number;
    };
  };
  branchComparison: Array<{
    id: string;
    name: string;
    district: string;
    ordersCount: number;
    revenue: number;
    servicesRevenue: number;
    productsRevenue: number;
    productsProfit: number;
    internalSupplyCost: number;
    commissions: number;
    appointmentsCount: number;
    walkInsCount: number;
  }>;
  barberStats: Array<{
    id: string;
    displayName: string;
    branchDistrict: string;
    commissionType: string;
    ticketsCount: number;
    generatedRevenue: number;
    commissionAmount: number;
  }>;
  lowStockAlerts: Array<{
    branchId: string;
    branchDistrict: string;
    productName: string;
    usageType: string;
    quantity: number;
    minStock: number;
  }>;
  birthdayClients: Array<{
    id: string;
    fullName: string;
    whatsapp: string;
    loyaltyStamps: number;
    birthDate: string | null;
    branchDistrict: string | null;
  }>;
};

const RANGE_OPTIONS: Array<{ id: AnalyticsRange; label: string }> = [
  { id: "today", label: "Hoy" },
  { id: "7d", label: "Últimos 7 días" },
  { id: "30d", label: "Últimos 30 días" },
];

export function ExecutiveDashboard(props: ExecutiveDashboardProps) {
  const { kpis } = props;

  return (
    <div className="space-y-6">
      {/* Cabecera + filtros de periodo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Panel de Control · {props.staffName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Comparativa en tiempo real de ventas, rentabilidad de productos,
            insumos internos y retención ({props.todayYmd}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-border bg-card p-1">
          {RANGE_OPTIONS.map((opt) => (
            <Link
              key={opt.id}
              href={`/dashboard?range=${opt.id}`}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors",
                props.range === opt.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Bento asimétrico principal */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Ingresos totales + desglose pagos */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-5">
          <CardContent className="flex h-full flex-col justify-between space-y-4 p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-deep">
                  Ingresos netos cobrados
                </p>
                <p className="mt-1 text-4xl font-extrabold tracking-tight tabular-nums text-foreground">
                  S/ {kpis.totalRevenue.toFixed(2)}
                </p>
                <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                  {kpis.ordersCount} tickets · Descuentos aplicados: S/{" "}
                  {kpis.totalDiscounts.toFixed(2)}
                </p>
              </div>
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-brand-deep">
                <TrendingUp className="size-5" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-2xl border border-border bg-background p-3">
                <span className="text-muted-foreground">Servicios</span>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-foreground">
                  S/ {kpis.servicesRevenue.toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3">
                <span className="text-muted-foreground">Venta productos</span>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-foreground">
                  S/ {kpis.productsRevenue.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold tabular-nums">
              <Badge variant="secondary" className="rounded-full text-brand-deep">
                Yape S/ {kpis.paymentTotals.yape.toFixed(2)}
              </Badge>
              <Badge variant="secondary" className="rounded-full text-brand-deep">
                Plin S/ {kpis.paymentTotals.plin.toFixed(2)}
              </Badge>
              <Badge variant="outline" className="rounded-full">
                Efectivo S/ {kpis.paymentTotals.cash.toFixed(2)}
              </Badge>
              <Badge variant="outline" className="rounded-full">
                Tarjeta S/ {kpis.paymentTotals.card.toFixed(2)}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Rentabilidad productos vs gasto interno */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="flex h-full flex-col justify-between space-y-4 p-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Control financiero de inventario
              </p>
              <h2 className="mt-1 text-base font-extrabold text-foreground">
                Venta vs. Consumo interno
              </h2>
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl border border-success/30 bg-success/10 p-3.5">
                <p className="text-xs font-semibold text-success">
                  Ganancia neta por venta de productos
                </p>
                <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-success">
                  +S/ {kpis.productsProfit.toFixed(2)}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Calculado sobre costo unitario histórico
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-background p-3.5">
                <p className="text-xs font-semibold text-muted-foreground">
                  Gasto en insumos de salón (uso interno)
                </p>
                <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-foreground">
                  S/ {kpis.internalSupplyCost.toFixed(2)}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Gel, shampoo de ondulados y descartables
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Operación y fidelización */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-3">
          <CardContent className="flex h-full flex-col justify-between space-y-3 p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Operación y clientes
            </p>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-2xl border border-border bg-background p-3">
                <span className="text-muted-foreground">Turnos</span>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-foreground">
                  {kpis.totalAppointments}
                </p>
                <span className="text-[10px] tabular-nums text-brand-deep">
                  {kpis.walkInsCount} al paso
                </span>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3">
                <span className="text-muted-foreground">No-Show</span>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-foreground">
                  {kpis.noShowRate}%
                </p>
                <span className="text-[10px] text-muted-foreground">
                  inasistencia
                </span>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3">
                <span className="text-muted-foreground">Clientes QR</span>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-brand-deep">
                  {kpis.totalClients}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3">
                <span className="text-muted-foreground">Referidos</span>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-success">
                  {kpis.rewardedReferrals}
                </p>
                <span className="text-[10px] tabular-nums text-muted-foreground">
                  {kpis.pendingReferrals} pend.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-secondary/60 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-brand-deep">Comisiones</span>
              <span className="font-extrabold tabular-nums text-brand-deep">
                S/ {kpis.totalCommissions.toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Comparativa por sede */}
      <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              <h2 className="text-base font-extrabold text-foreground">
                Comparativa por sede (VES vs. VMT)
              </h2>
            </div>
            <Link
              href="/dashboard/sedes"
              className="text-xs font-bold text-brand-deep hover:underline"
            >
              Administrar sedes y feriados
            </Link>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sede</TableHead>
                <TableHead className="text-right">Turnos (Walk-in)</TableHead>
                <TableHead className="text-right">Servicios</TableHead>
                <TableHead className="text-right">Venta Prod.</TableHead>
                <TableHead className="text-right">Utilidad Prod.</TableHead>
                <TableHead className="text-right">Insumos Uso</TableHead>
                <TableHead className="text-right">Total Cobrado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {props.branchComparison.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>
                    <p className="font-bold text-foreground">{b.district}</p>
                    <p className="text-[11px] tabular-nums text-muted-foreground">
                      {b.ordersCount} tickets
                    </p>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <span className="font-bold text-foreground">
                      {b.appointmentsCount}
                    </span>{" "}
                    <span className="text-xs text-muted-foreground">
                      ({b.walkInsCount})
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    S/ {b.servicesRevenue.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    S/ {b.productsRevenue.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-bold tabular-nums text-success">
                    +S/ {b.productsProfit.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums text-muted-foreground">
                    S/ {b.internalSupplyCost.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-extrabold tabular-nums text-brand-deep">
                    S/ {b.revenue.toFixed(2)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Grid inferior: Ranking barberos + Cumpleañeros WhatsApp + Stock bajo */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Ranking barberos */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <Users className="size-4 text-primary" />
                Equipo y comisiones
              </h2>
              <Link
                href="/dashboard/configuracion"
                className="text-xs font-bold text-brand-deep hover:underline"
              >
                Configurar
              </Link>
            </div>

            <div className="space-y-2.5">
              {props.barberStats.map((barber) => (
                <div
                  key={barber.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-foreground">
                      {barber.displayName}{" "}
                      <span className="font-normal text-muted-foreground">
                        ({barber.branchDistrict})
                      </span>
                    </p>
                    <p className="tabular-nums text-muted-foreground">
                      {barber.ticketsCount} atenciones · Comisión: S/{" "}
                      {barber.commissionAmount.toFixed(2)}
                    </p>
                  </div>
                  <span className="font-extrabold tabular-nums text-brand-deep">
                    S/ {barber.generatedRevenue.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Cumpleañeros del mes con botón WhatsApp */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <Cake className="size-4 text-primary" />
                Cumpleañeros del mes
              </h2>
              <Badge
                variant="secondary"
                className="rounded-full text-[11px] font-bold tabular-nums text-brand-deep"
              >
                {props.birthdayClients.length}
              </Badge>
            </div>

            {props.birthdayClients.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Sin cumpleañeros registrados este mes.
              </p>
            ) : (
              <div className="space-y-2.5">
                {props.birthdayClients.map((client) => {
                  const cleanPhone = client.whatsapp.replace(/\D/g, "");
                  const day = client.birthDate
                    ? client.birthDate.split("-")[2]
                    : "";
                  const msg = `¡Feliz mes de cumpleaños, ${client.fullName}! En Fresco Barbería tienes tu descuento especial disponible todo este mes. ¡Te esperamos!`;
                  return (
                    <div
                      key={client.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-foreground">
                          {client.fullName}
                        </p>
                        <p className="tabular-nums text-muted-foreground">
                          Día {day} · {client.branchDistrict ?? "Fresco"} ·{" "}
                          {client.loyaltyStamps} sellos
                        </p>
                      </div>
                      <a
                        href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          buttonVariants({ variant: "secondary", size: "xs" }),
                          "shrink-0 rounded-full font-bold"
                        )}
                      >
                        <MessageCircle className="size-3.5" />
                        Saludar
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Alertas de stock bajo */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <AlertTriangle className="size-4 text-warning" />
                Alertas de stock bajo
              </h2>
              <Link
                href="/dashboard/inventario"
                className="text-xs font-bold text-brand-deep hover:underline"
              >
                Reponer
              </Link>
            </div>

            {props.lowStockAlerts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Todo el inventario está sobre el mínimo.
              </p>
            ) : (
              <div className="space-y-2">
                {props.lowStockAlerts.map((item, idx) => (
                  <div
                    key={`${item.branchId}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-foreground">
                        {item.productName}
                      </p>
                      <p className="text-muted-foreground">
                        {item.branchDistrict} ·{" "}
                        {item.usageType === "retail" ? "Venta" : "Uso salón"}
                      </p>
                    </div>
                    <Badge className="shrink-0 rounded-full bg-warning text-warning-foreground font-extrabold tabular-nums">
                      {item.quantity} / {item.minStock}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Accesos operativos rápidos */}
      <Card className="rounded-3xl border border-primary/30 bg-secondary/40 shadow-none ring-0">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex items-center gap-2.5 text-sm font-extrabold text-foreground">
            <Scissors className="size-4 text-primary" />
            Accesos rápidos del negocio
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
              Inventario
            </Link>
            <Link
              href="/dashboard/configuracion"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "rounded-full font-bold"
              )}
            >
              <SlidersHorizontal className="size-3.5" />
              Premios y Barberos
            </Link>
            <Link
              href="/mi-cuenta/referidos"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "rounded-full font-semibold"
              )}
            >
              <Gift className="size-3.5" />
              Vista Referidos
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
