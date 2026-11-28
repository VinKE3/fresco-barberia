"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  Award,
  BarChart3,
  Building2,
  Cake,
  Clock,
  Download,
  MessageCircle,
  Package,
  Plus,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserMinus,
  Users,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  useExecutiveExpenses,
  type ExpenseCategory,
} from "../hooks/use-executive-expenses";
import type { AnalyticsRange } from "../services/analytics.service";
import { RevenueChart, type DailySeriesPoint } from "./revenue-chart";

type ExecutiveDashboardProps = {
  staffName: string;
  staffRole: string;
  branches: Array<{ id: string; name: string; district: string }>;
  range: AnalyticsRange;
  todayYmd: string;
  kpis: {
    totalRevenue: number;
    revenueDeltaPercent: number | null;
    ordersCount: number;
    ticketAverage: number;
    servicesRevenue: number;
    productsRevenue: number;
    productsProfit: number;
    internalSupplyCost: number;
    totalExpenses: number;
    netProfit: number;
    totalDiscounts: number;
    totalCommissions: number;
    totalAppointments: number;
    walkInsCount: number;
    noShowRate: number;
    returningRate: number;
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
  dailySeries: DailySeriesPoint[];
  branchComparison: Array<{
    id: string;
    name: string;
    district: string;
    ordersCount: number;
    ticketAverage: number;
    revenue: number;
    servicesRevenue: number;
    productsRevenue: number;
    productsProfit: number;
    internalSupplyCost: number;
    expenses: number;
    commissions: number;
    netProfit: number;
    appointmentsCount: number;
    walkInsCount: number;
  }>;
  barberStats: Array<{
    id: string;
    displayName: string;
    branchDistrict: string;
    commissionType: string;
    ticketsCount: number;
    ticketAverage: number;
    generatedRevenue: number;
    commissionAmount: number;
  }>;
  topServices: Array<{
    name: string;
    count: number;
    revenue: number;
    revenuePerHour: number;
  }>;
  topProducts: Array<{
    name: string;
    unitsSold: number;
    revenue: number;
    profit: number;
  }>;
  dormantProducts: Array<{
    productId: string;
    name: string;
    branchDistrict: string;
    quantity: number;
    costPrice: string;
  }>;
  hourSlots: Array<{ label: string; count: number }>;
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
  dormantClients: Array<{
    id: string;
    fullName: string;
    whatsapp: string;
    loyaltyStamps: number;
    branchDistrict: string | null;
    daysSince: number;
  }>;
  recentExpenses: Array<{
    id: string;
    branchId: string;
    branchDistrict: string;
    category: string;
    description: string;
    amount: string;
    expenseDate: string;
    recordedByName: string;
  }>;
  audit: {
    voidedOrdersCount: number;
    negativeAdjustmentsCount: number;
    recentClosures: Array<{
      id: string;
      branchDistrict: string;
      closureDate: string;
      expectedCash: string;
      countedCash: string;
      difference: string;
      digitalTotal: string;
      notes: string | null;
      closedByName: string;
    }>;
  };
};

const RANGE_OPTIONS: Array<{ id: AnalyticsRange; label: string }> = [
  { id: "today", label: "Hoy" },
  { id: "7d", label: "7 días" },
  { id: "30d", label: "30 días" },
];

const EXPENSE_LABELS: Record<string, string> = {
  rent: "Alquiler",
  utilities: "Luz / Agua",
  internet: "Internet",
  marketing: "Publicidad",
  maintenance: "Mantenimiento",
  salary: "Sueldos fijos",
  other: "Otros",
};

export function ExecutiveDashboard(props: ExecutiveDashboardProps) {
  const { kpis } = props;
  const canManageExpenses =
    props.staffRole === "owner" || props.staffRole === "manager";
  const expensesMgr = useExecutiveExpenses({
    defaultBranchId: props.branches[0]?.id ?? "",
    todayYmd: props.todayYmd,
  });

  const maxHourCount = Math.max(1, ...props.hourSlots.map((h) => h.count));

  return (
    <div className="space-y-6">
      {/* Cabecera + filtros + acciones */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Panel Gerencial · {props.staffName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Control financiero, rentabilidad real, retención y auditoría de
            sedes ({props.todayYmd}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-border bg-card p-1">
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

          {canManageExpenses && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={expensesMgr.openModal}
                className="h-9 rounded-full font-bold"
              >
                <Plus className="size-3.5" />
                Registrar gasto
              </Button>
              <a
                href={`/api/admin/analytics/export?range=${props.range}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "h-9 rounded-full font-bold"
                )}
              >
                <Download className="size-3.5" />
                Exportar CSV
              </a>
            </>
          )}
        </div>
      </div>

      {/* Bento KPI superior */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Ingresos Netos + Variación % + Ticket Promedio */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="flex h-full flex-col justify-between space-y-4 p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-deep">
                    Ingresos cobrados
                  </p>
                  {kpis.revenueDeltaPercent !== null && (
                    <Badge
                      className={cn(
                        "rounded-full text-[10px] font-extrabold tabular-nums",
                        kpis.revenueDeltaPercent >= 0
                          ? "bg-success/15 text-success"
                          : "bg-destructive/10 text-destructive"
                      )}
                    >
                      {kpis.revenueDeltaPercent >= 0 ? (
                        <TrendingUp className="mr-1 size-3" />
                      ) : (
                        <TrendingDown className="mr-1 size-3" />
                      )}
                      {kpis.revenueDeltaPercent >= 0 ? "+" : ""}
                      {kpis.revenueDeltaPercent}% vs ant.
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums text-foreground sm:text-4xl">
                  S/ {kpis.totalRevenue.toFixed(2)}
                </p>
                <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                  {kpis.ordersCount} tickets · Ticket promedio:{" "}
                  <strong className="text-foreground">
                    S/ {kpis.ticketAverage.toFixed(2)}
                  </strong>
                </p>
              </div>
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-secondary text-brand-deep">
                <Receipt className="size-5" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-2xl border border-border bg-background p-2.5">
                <span className="text-muted-foreground">Servicios</span>
                <p className="font-extrabold tabular-nums text-foreground">
                  S/ {kpis.servicesRevenue.toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-2.5">
                <span className="text-muted-foreground">Productos</span>
                <p className="font-extrabold tabular-nums text-foreground">
                  S/ {kpis.productsRevenue.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold tabular-nums">
              <Badge variant="secondary" className="rounded-full text-brand-deep">
                Yape S/ {kpis.paymentTotals.yape.toFixed(0)}
              </Badge>
              <Badge variant="secondary" className="rounded-full text-brand-deep">
                Plin S/ {kpis.paymentTotals.plin.toFixed(0)}
              </Badge>
              <Badge variant="outline" className="rounded-full">
                Efectivo S/ {kpis.paymentTotals.cash.toFixed(0)}
              </Badge>
              <Badge variant="outline" className="rounded-full">
                Tarjeta S/ {kpis.paymentTotals.card.toFixed(0)}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Utilidad Neta Real */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="flex h-full flex-col justify-between space-y-3 p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Utilidad neta real
                </p>
                <p
                  className={cn(
                    "mt-1 text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl",
                    kpis.netProfit >= 0 ? "text-success" : "text-destructive"
                  )}
                >
                  S/ {kpis.netProfit.toFixed(2)}
                </p>
              </div>
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-success/15 text-success">
                <Wallet className="size-5" />
              </div>
            </div>

            <div className="space-y-1.5 rounded-2xl border border-border bg-background p-3 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Ganancia venta productos
                </span>
                <span className="font-bold text-success">
                  +S/ {kpis.productsProfit.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Consumo insumos salón
                </span>
                <span className="font-semibold text-foreground">
                  -S/ {kpis.internalSupplyCost.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Comisiones barberos
                </span>
                <span className="font-semibold text-foreground">
                  -S/ {kpis.totalCommissions.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Gastos fijos y operativos
                </span>
                <span className="font-semibold text-foreground">
                  -S/ {kpis.totalExpenses.toFixed(2)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Retención y Operación */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="flex h-full flex-col justify-between space-y-3 p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Retención y operación
            </p>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-2xl border border-border bg-background p-3">
                <span className="text-muted-foreground">Recurrentes</span>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-brand-deep">
                  {kpis.returningRate}%
                </p>
                <span className="text-[10px] tabular-nums text-muted-foreground">
                  {kpis.totalClients} clientes QR
                </span>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3">
                <span className="text-muted-foreground">Turnos / Walk-in</span>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-foreground">
                  {kpis.totalAppointments}{" "}
                  <span className="text-xs font-semibold text-brand-deep">
                    ({kpis.walkInsCount})
                  </span>
                </p>
                <span className="text-[10px] tabular-nums text-muted-foreground">
                  No-Show: {kpis.noShowRate}%
                </span>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3">
                <span className="text-muted-foreground">Referidos</span>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-success">
                  {kpis.rewardedReferrals}
                </p>
                <span className="text-[10px] tabular-nums text-muted-foreground">
                  {kpis.pendingReferrals} por venir
                </span>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3">
                <span className="text-muted-foreground">Descuentos</span>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-foreground">
                  S/ {kpis.totalDiscounts.toFixed(0)}
                </p>
                <span className="text-[10px] text-muted-foreground">
                  cupones / cumple
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico diario + Horas pico */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-8">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <BarChart3 className="size-4 text-primary" />
              <h2 className="text-base font-extrabold text-foreground">
                Evolución diaria de ingresos por sede
              </h2>
            </div>
            <RevenueChart
              branches={props.branches}
              series={props.dailySeries}
            />
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-primary" />
              <h2 className="text-base font-extrabold text-foreground">
                Franjas con mayor demanda
              </h2>
            </div>

            <div className="space-y-3">
              {props.hourSlots.map((slot) => {
                const widthPct = Math.round((slot.count / maxHourCount) * 100);
                return (
                  <div key={slot.label} className="space-y-1 text-xs">
                    <div className="flex justify-between font-semibold tabular-nums">
                      <span className="text-foreground">{slot.label}</span>
                      <span className="text-brand-deep">
                        {slot.count} turnos
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${slot.count > 0 ? Math.max(8, widthPct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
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
                Estado de resultados por sede
              </h2>
            </div>
            <Link
              href="/dashboard/sedes"
              className="text-xs font-bold text-brand-deep hover:underline"
            >
              Gestionar sedes y feriados
            </Link>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sede</TableHead>
                <TableHead className="text-right">Ticket Prom.</TableHead>
                <TableHead className="text-right">Ingresos</TableHead>
                <TableHead className="text-right">Util. Prod.</TableHead>
                <TableHead className="text-right">Insumos</TableHead>
                <TableHead className="text-right">Comisiones</TableHead>
                <TableHead className="text-right">Gastos</TableHead>
                <TableHead className="text-right">Utilidad Neta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {props.branchComparison.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>
                    <p className="font-bold text-foreground">{b.district}</p>
                    <p className="text-[11px] tabular-nums text-muted-foreground">
                      {b.ordersCount} tickets · {b.appointmentsCount} citas (
                      {b.walkInsCount} walk-in)
                    </p>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    S/ {b.ticketAverage.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-bold tabular-nums text-foreground">
                    S/ {b.revenue.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums text-success">
                    +S/ {b.productsProfit.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    S/ {b.internalSupplyCost.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    S/ {b.commissions.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    S/ {b.expenses.toFixed(2)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right font-extrabold tabular-nums",
                      b.netProfit >= 0 ? "text-success" : "text-destructive"
                    )}
                  >
                    S/ {b.netProfit.toFixed(2)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Top Servicios, Top Productos & Stock Dormido */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
              <Award className="size-4 text-primary" />
              Top servicios (y S/ por hora)
            </h2>
            {props.topServices.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Sin servicios cobrados en este periodo.
              </p>
            ) : (
              <div className="space-y-2">
                {props.topServices.map((srv) => (
                  <div
                    key={srv.name}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-foreground">
                        {srv.name}
                      </p>
                      <p className="tabular-nums text-muted-foreground">
                        {srv.count} realiz. · S/ {srv.revenuePerHour.toFixed(0)}
                        /hora
                      </p>
                    </div>
                    <span className="shrink-0 font-extrabold tabular-nums text-brand-deep">
                      S/ {srv.revenue.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
              <ShoppingBag className="size-4 text-primary" />
              Top productos vendidos
            </h2>
            {props.topProducts.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Sin ventas de productos en este periodo.
              </p>
            ) : (
              <div className="space-y-2">
                {props.topProducts.map((prod) => (
                  <div
                    key={prod.name}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-foreground">
                        {prod.name}
                      </p>
                      <p className="tabular-nums text-muted-foreground">
                        {prod.unitsSold} und. · Margen +S/{" "}
                        {prod.profit.toFixed(2)}
                      </p>
                    </div>
                    <span className="shrink-0 font-extrabold tabular-nums text-foreground">
                      S/ {prod.revenue.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
              <Archive className="size-4 text-muted-foreground" />
              Stock sin rotación (+30 días)
            </h2>
            {props.dormantProducts.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Todos tus productos de vitrina tienen rotación reciente.
              </p>
            ) : (
              <div className="space-y-2">
                {props.dormantProducts.map((item, idx) => (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-foreground">
                        {item.name}
                      </p>
                      <p className="text-muted-foreground">
                        {item.branchDistrict}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="shrink-0 rounded-full tabular-nums"
                    >
                      {item.quantity} und.
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Auditoría, Arqueos, Gastos y Barberos */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-7">
          <CardContent className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <ShieldCheck className="size-4 text-primary" />
                Control de caja, gastos y antifugas
              </h2>
              <div className="flex gap-2 text-[11px] font-bold tabular-nums">
                <Badge variant="outline" className="rounded-full">
                  Tickets anulados: {props.audit.voidedOrdersCount}
                </Badge>
                <Badge variant="outline" className="rounded-full">
                  Mermas/ajustes neg.: {props.audit.negativeAdjustmentsCount}
                </Badge>
              </div>
            </div>

            {props.audit.recentClosures.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Últimos arqueos de efectivo
                </p>
                {props.audit.recentClosures.map((c) => {
                  const diff = Number(c.difference);
                  return (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3.5 py-2 text-xs"
                    >
                      <span className="font-semibold text-foreground">
                        <strong className="tabular-nums">{c.closureDate}</strong>{" "}
                        · {c.branchDistrict} ({c.closedByName})
                      </span>
                      <span
                        className={cn(
                          "font-extrabold tabular-nums",
                          diff === 0
                            ? "text-success"
                            : diff > 0
                              ? "text-brand-deep"
                              : "text-destructive"
                        )}
                      >
                        {diff === 0
                          ? `Cuadrado S/ ${c.countedCash}`
                          : `Dif. S/ ${c.difference}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Gastos operativos recientes
              </p>
              {props.recentExpenses.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Sin gastos registrados en este rango.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {props.recentExpenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3.5 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-foreground">
                          {exp.description}
                        </p>
                        <p className="tabular-nums text-muted-foreground">
                          {exp.expenseDate} · {exp.branchDistrict} ·{" "}
                          {EXPENSE_LABELS[exp.category] ?? exp.category}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-extrabold tabular-nums text-foreground">
                          S/ {exp.amount}
                        </span>
                        {canManageExpenses && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            disabled={expensesMgr.isPending}
                            onClick={() => expensesMgr.removeExpense(exp.id)}
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-5">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <Users className="size-4 text-primary" />
                Ranking de barberos
              </h2>
              <Link
                href="/dashboard/configuracion"
                className="text-xs font-bold text-brand-deep hover:underline"
              >
                Comisiones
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
                      {barber.ticketsCount} atenciones · Prom. S/{" "}
                      {barber.ticketAverage.toFixed(0)} · Com. S/{" "}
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
      </div>

      {/* Retención accionable: Cumpleañeros + Clientes Dormidos + Stock Bajo */}
      <div className="grid gap-5 lg:grid-cols-12">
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
              <p className="text-xs text-muted-foreground">
                Sin cumpleañeros este mes.
              </p>
            ) : (
              <div className="space-y-2">
                {props.birthdayClients.map((client) => {
                  const cleanPhone = client.whatsapp.replace(/\D/g, "");
                  const day = client.birthDate
                    ? client.birthDate.split("-")[2]
                    : "";
                  const msg = `¡Feliz mes de cumpleaños, ${client.fullName}! En Fresco Barbería tienes tu descuento especial todo este mes. ¡Te esperamos!`;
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

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <UserMinus className="size-4 text-primary" />
                Clientes dormidos (+25 días)
              </h2>
              <Badge
                variant="secondary"
                className="rounded-full text-[11px] font-bold tabular-nums text-brand-deep"
              >
                {props.dormantClients.length}
              </Badge>
            </div>

            {props.dormantClients.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Todos tus clientes frecuentes han venido en los últimos 25 días.
              </p>
            ) : (
              <div className="space-y-2">
                {props.dormantClients.map((client) => {
                  const cleanPhone = client.whatsapp.replace(/\D/g, "");
                  const msg = `¡Hola ${client.fullName}! Te extrañamos en Fresco Barbería (${client.branchDistrict ?? "VES / VMT"}). Ya tienes ${client.loyaltyStamps} sellos acumulados en tu cuponera, ¿te reservamos turno esta semana?`;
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
                          Hace {client.daysSince} días · {client.loyaltyStamps}{" "}
                          sellos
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
                        Reactivar
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-4">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <AlertTriangle className="size-4 text-warning" />
                Alertas de stock bajo
              </h2>
              <Link
                href="/dashboard/inventario"
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-deep hover:underline"
              >
                <Package className="size-3.5" />
                Reponer
              </Link>
            </div>

            {props.lowStockAlerts.length === 0 ? (
              <p className="text-xs text-muted-foreground">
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
                    <Badge className="shrink-0 rounded-full bg-warning font-extrabold tabular-nums text-warning-foreground">
                      {item.quantity} / {item.minStock}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal Registrar Gasto */}
      <Dialog
        open={expensesMgr.modalOpen}
        onOpenChange={expensesMgr.setModalOpen}
      >
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              Registrar gasto operativo
            </DialogTitle>
            <DialogDescription>
              Se descuenta de la utilidad neta real de la sede seleccionada.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="exp-branch">Sede</FieldLabel>
                <select
                  id="exp-branch"
                  value={expensesMgr.branchId}
                  onChange={(e) => expensesMgr.setBranchId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {props.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.district}
                    </option>
                  ))}
                </select>
              </Field>

              <Field>
                <FieldLabel htmlFor="exp-cat">Categoría</FieldLabel>
                <select
                  id="exp-cat"
                  value={expensesMgr.category}
                  onChange={(e) =>
                    expensesMgr.setCategory(e.target.value as ExpenseCategory)
                  }
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {Object.entries(EXPENSE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="exp-desc">Descripción</FieldLabel>
              <Input
                id="exp-desc"
                placeholder="ej. Alquiler mensual o recibo de luz"
                value={expensesMgr.description}
                onChange={(e) => expensesMgr.setDescription(e.target.value)}
                className="h-9 rounded-xl"
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="exp-amt">Monto (S/)</FieldLabel>
                <Input
                  id="exp-amt"
                  placeholder="250.00"
                  value={expensesMgr.amount}
                  onChange={(e) => expensesMgr.setAmount(e.target.value)}
                  className="h-9 rounded-xl tabular-nums"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="exp-date">Fecha</FieldLabel>
                <Input
                  id="exp-date"
                  type="date"
                  value={expensesMgr.expenseDate}
                  onChange={(e) => expensesMgr.setExpenseDate(e.target.value)}
                  className="h-9 rounded-xl tabular-nums"
                />
              </Field>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => expensesMgr.setModalOpen(false)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={expensesMgr.isPending}
              onClick={expensesMgr.submitExpense}
              className="rounded-full font-bold"
            >
              {expensesMgr.isPending ? "Guardando..." : "Guardar gasto"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
