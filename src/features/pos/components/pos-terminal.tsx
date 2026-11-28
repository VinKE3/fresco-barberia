"use client";

import {
  Banknote,
  Cake,
  Check,
  ClipboardCheck,
  CreditCard,
  Gift,
  MapPin,
  Minus,
  Plus,
  QrCode,
  Receipt,
  Scissors,
  ShoppingBag,
  Smartphone,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  usePosTerminal,
  type PaymentMethod,
  type PosBarberItem,
  type PosInitialAppointment,
  type PosProductItem,
  type PosServiceItem,
} from "../hooks/use-pos-terminal";
import type { PosClientDto } from "../services/pos.service";
import { QrScannerBox } from "./qr-scanner-box";

type PosBranch = {
  id: string;
  name: string;
  district: string;
};

type CashOrderRow = {
  id: string;
  total: string;
  discountAmount: string;
  paymentMethod: PaymentMethod;
  barberCommissionAmount: string;
  paidAt: Date;
  clientName: string | null;
  barberName: string | null;
};

type PosTerminalProps = {
  branches: PosBranch[];
  selectedBranchId: string;
  todayYmd: string;
  barbers: PosBarberItem[];
  services: PosServiceItem[];
  products: PosProductItem[];
  initialAppointment: PosInitialAppointment | null;
  cashSummary: {
    ordersCount: number;
    grandTotal: number;
    servicesRevenue: number;
    productsRevenue: number;
    totalDiscounts: number;
    totalCommissions: number;
    totalsByMethod: Record<PaymentMethod, number>;
    recentOrders: CashOrderRow[];
    todayClosure: {
      expectedCash: string;
      countedCash: string;
      difference: string;
      notes: string | null;
      closedAt: Date;
    } | null;
  };
};

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  icon: typeof Smartphone;
}> = [
  { id: "yape", label: "Yape", icon: Smartphone },
  { id: "plin", label: "Plin", icon: Smartphone },
  { id: "cash", label: "Efectivo", icon: Banknote },
  { id: "card", label: "Tarjeta", icon: CreditCard },
];

const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  yape: "Yape",
  plin: "Plin",
  cash: "Efectivo",
  card: "Tarjeta",
  mixed: "Mixto",
};

function formatLimaTime(date: Date) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(date));
}

export function PosTerminal(props: PosTerminalProps) {
  const pos = usePosTerminal({
    selectedBranchId: props.selectedBranchId,
    barbers: props.barbers,
    services: props.services,
    products: props.products,
    initialAppointment: props.initialAppointment,
  });

  const renderClientBadge = (client: PosClientDto) => (
    <div className="rounded-2xl border border-primary/40 bg-secondary/50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-extrabold text-foreground">
            {client.fullName}{" "}
            <span className="text-xs font-semibold text-muted-foreground">
              (@{client.username})
            </span>
          </p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {client.whatsapp} · {client.loyaltyStamps} sellos ·{" "}
            {client.totalVisits} visitas
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => pos.selectClient(null)}
          title="Quitar cliente"
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {client.unlockedTiers.map((tier) => (
          <Badge
            key={tier.id}
            className="rounded-full bg-success/15 text-[11px] font-bold text-success"
          >
            <Gift className="mr-1 size-3" />
            {tier.name}
          </Badge>
        ))}
        {client.birthdayEligible && (
          <Badge className="rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
            <Cake className="mr-1 size-3" />
            Cumpleaños {client.birthdayDiscountPercent}% OFF
          </Badge>
        )}
        {client.referralPending && (
          <Badge
            variant="secondary"
            className="rounded-full text-[11px] font-bold text-brand-deep"
          >
            <Sparkles className="mr-1 size-3" />
            1.ª visita referido (S/ {client.referralRewardValue} OFF)
          </Badge>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Cabecera y selector de sede */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Caja Rápida y Escáner QR
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Escanea la cuponera del cliente, cobra servicios o productos y suma
            sellos al instante.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {props.branches.map((b) => {
            const active = b.id === props.selectedBranchId;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => pos.switchBranch(b.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:border-primary/50"
                )}
              >
                <MapPin className="size-3.5" />
                {b.district}
              </button>
            );
          })}
        </div>
      </div>

      {/* Terminal de cobro */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Escáner QR / Cliente */}
          <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                  <QrCode className="size-4 text-primary" />
                  1. Cliente y cuponera QR
                </h2>
                {pos.walkInLabel && (
                  <Badge variant="secondary" className="rounded-full text-xs">
                    Turno al paso: {pos.walkInLabel}
                  </Badge>
                )}
              </div>

              <QrScannerBox
                query={pos.searchQuery}
                isSearching={pos.isLookingUp}
                onQueryChange={pos.setSearchQuery}
                onSearchSubmit={pos.runClientLookup}
              />

              {pos.searchMatches.length > 0 && !pos.selectedClient && (
                <div className="space-y-1.5 rounded-2xl border border-border bg-background p-2.5">
                  <p className="px-1 text-[11px] font-bold uppercase text-muted-foreground">
                    Selecciona el cliente
                  </p>
                  {pos.searchMatches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => pos.selectClient(m)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-secondary/60"
                    >
                      <span className="font-bold text-foreground">
                        {m.fullName}{" "}
                        <span className="font-normal text-muted-foreground">
                          ({m.whatsapp})
                        </span>
                      </span>
                      <Badge
                        variant="secondary"
                        className="rounded-full tabular-nums text-brand-deep"
                      >
                        {m.loyaltyStamps} sellos
                      </Badge>
                    </button>
                  ))}
                </div>
              )}

              {pos.selectedClient ? (
                renderClientBadge(pos.selectedClient)
              ) : (
                <p className="text-xs text-muted-foreground">
                  Opcional para clientes al paso sin registro (puedes cobrar
                  igual sin sumar sellos).
                </p>
              )}
            </CardContent>
          </Card>

          {/* 2. Servicios */}
          <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
            <CardContent className="space-y-3 p-5">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <Scissors className="size-4 text-primary" />
                2. Servicios realizados
              </h2>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {props.services.map((srv) => {
                  const selected = pos.selectedServiceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => pos.toggleService(srv.id)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-all",
                        selected
                          ? "border-primary bg-secondary/70 ring-2 ring-primary/20"
                          : "border-border bg-background hover:border-primary/40"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground">
                          {srv.name}
                        </p>
                        <p className="text-[11px] font-semibold tabular-nums text-brand-deep">
                          S/ {srv.price} · +{srv.stampsAwarded}{" "}
                          {srv.stampsAwarded === 1 ? "sello" : "sellos"}
                        </p>
                      </div>
                      <div
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full border",
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card"
                        )}
                      >
                        {selected && <Check className="size-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* 3. Productos para venta */}
          <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
            <CardContent className="space-y-3 p-5">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <ShoppingBag className="size-4 text-primary" />
                3. Productos de venta (descuenta stock de sede)
              </h2>

              {props.products.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No hay productos de venta activos.
                </p>
              ) : (
                <div className="space-y-2">
                  {props.products.map((prod) => {
                    const qty = pos.productQuantities[prod.id] ?? 0;
                    return (
                      <div
                        key={prod.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-foreground">
                            {prod.name}
                          </p>
                          <p className="text-xs tabular-nums text-muted-foreground">
                            S/ {prod.salePrice} · Stock:{" "}
                            <strong
                              className={
                                prod.stock <= 2
                                  ? "text-destructive"
                                  : "text-foreground"
                              }
                            >
                              {prod.stock}
                            </strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            disabled={qty === 0}
                            onClick={() =>
                              pos.changeProductQty(prod.id, -1, prod.stock)
                            }
                            className="rounded-full"
                          >
                            <Minus className="size-3" />
                          </Button>
                          <span className="w-6 text-center text-sm font-extrabold tabular-nums">
                            {qty}
                          </span>
                          <Button
                            type="button"
                            variant="secondary"
                            size="icon-xs"
                            disabled={qty >= prod.stock}
                            onClick={() =>
                              pos.changeProductQty(prod.id, 1, prod.stock)
                            }
                            className="rounded-full"
                          >
                            <Plus className="size-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Columna derecha: Ticket y pago */}
        <div className="lg:col-span-5">
          <Card className="sticky top-20 rounded-3xl border border-border bg-card shadow-sm ring-0">
            <CardContent className="space-y-5 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-foreground">
                  <Receipt className="size-4 text-primary" />
                  Ticket de cobro
                </h2>
                {pos.selectedClient && pos.totals.stampsToEarn > 0 && (
                  <Badge className="rounded-full bg-secondary font-bold tabular-nums text-brand-deep">
                    +{pos.totals.stampsToEarn} sellos al cobrar
                  </Badge>
                )}
              </div>

              <div>
                <label
                  htmlFor="pos-barber"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-muted-foreground"
                >
                  <User className="size-3.5 text-primary" />
                  Barbero que atendió
                </label>
                <select
                  id="pos-barber"
                  value={pos.barberProfileId}
                  onChange={(e) => pos.setBarberProfileId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold"
                >
                  {props.barbers.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.displayName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Promociones aplicables */}
              {pos.selectedClient &&
                (pos.selectedClient.unlockedTiers.length > 0 ||
                  pos.selectedClient.birthdayEligible ||
                  pos.selectedClient.referralPending) && (
                  <div className="space-y-2 rounded-2xl border border-border bg-background p-3.5">
                    <p className="text-xs font-extrabold text-brand-deep">
                      Beneficios disponibles para aplicar
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          pos.setPromoChoice("none");
                          pos.setSelectedTierId(null);
                        }}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs font-semibold",
                          pos.promoChoice === "none"
                            ? "border-primary bg-secondary text-brand-deep"
                            : "border-border bg-card text-muted-foreground"
                        )}
                      >
                        Sin descuento
                      </button>

                      {pos.selectedClient.unlockedTiers.map((tier) => (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => {
                            pos.setPromoChoice("loyalty_tier");
                            pos.setSelectedTierId(tier.id);
                          }}
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs font-bold",
                            pos.promoChoice === "loyalty_tier" &&
                              pos.selectedTierId === tier.id
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-foreground"
                          )}
                        >
                          {tier.name}
                        </button>
                      ))}

                      {pos.selectedClient.birthdayEligible && (
                        <button
                          type="button"
                          onClick={() => {
                            pos.setPromoChoice("birthday");
                            pos.setSelectedTierId(null);
                          }}
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs font-bold",
                            pos.promoChoice === "birthday"
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-foreground"
                          )}
                        >
                          Cumpleaños (
                          {pos.selectedClient.birthdayDiscountPercent}% OFF)
                        </button>
                      )}

                      {pos.selectedClient.referralPending && (
                        <button
                          type="button"
                          onClick={() => {
                            pos.setPromoChoice("referral_first_visit");
                            pos.setSelectedTierId(null);
                          }}
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs font-bold",
                            pos.promoChoice === "referral_first_visit"
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-foreground"
                          )}
                        >
                          Bono Referido (S/{" "}
                          {pos.selectedClient.referralRewardValue})
                        </button>
                      )}
                    </div>
                  </div>
                )}

              {/* Método de pago */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-muted-foreground">
                  Método de pago
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = pos.paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => pos.setPaymentMethod(opt.id)}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition-all",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:border-primary/40"
                        )}
                      >
                        <Icon className="size-4" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desglose */}
              <div className="space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Servicios</span>
                  <span className="font-semibold tabular-nums">
                    S/ {pos.totals.servicesSubtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Productos</span>
                  <span className="font-semibold tabular-nums">
                    S/ {pos.totals.productsSubtotal.toFixed(2)}
                  </span>
                </div>
                {pos.totals.discount > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Descuento aplicado</span>
                    <span className="font-bold tabular-nums">
                      - S/ {pos.totals.discount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-border pt-2 text-lg font-extrabold text-foreground">
                  <span>Total a cobrar</span>
                  <span className="tabular-nums text-brand-deep">
                    S/ {pos.totals.total.toFixed(2)}
                  </span>
                </div>
              </div>

              <Button
                type="button"
                disabled={pos.isCheckingOut || pos.totals.subtotal <= 0}
                onClick={pos.submitCheckout}
                className="h-12 w-full rounded-full text-sm font-bold"
              >
                {pos.isCheckingOut
                  ? "Procesando cobro..."
                  : pos.selectedClient
                    ? "Cobrar y sumar sellos"
                    : "Registrar cobro"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Cierre de Caja del Día */}
      <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
        <CardContent className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-foreground">
                Cierre de caja de hoy ({props.todayYmd})
              </h2>
              <p className="text-xs text-muted-foreground">
                Totales cobrados en la sede por método de pago y comisiones
                generadas.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="secondary"
                className="rounded-full px-3.5 py-1 text-xs font-extrabold tabular-nums text-brand-deep"
              >
                {props.cashSummary.ordersCount} tickets · S/{" "}
                {props.cashSummary.grandTotal.toFixed(2)}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  pos.openClosureModal(props.cashSummary.totalsByMethod.cash)
                }
                className="rounded-full font-bold"
              >
                <ClipboardCheck className="size-3.5" />
                {props.cashSummary.todayClosure
                  ? "Actualizar arqueo"
                  : "Registrar arqueo"}
              </Button>
            </div>
          </div>

          {props.cashSummary.todayClosure && (
            <div
              className={cn(
                "flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs",
                Number(props.cashSummary.todayClosure.difference) === 0
                  ? "border-success/30 bg-success/10 text-success"
                  : Number(props.cashSummary.todayClosure.difference) > 0
                    ? "border-primary/30 bg-secondary/70 text-brand-deep"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
              )}
            >
              <span className="font-bold">
                Arqueo registrado: Esperado S/{" "}
                <span className="tabular-nums">
                  {props.cashSummary.todayClosure.expectedCash}
                </span>{" "}
                · Contado S/{" "}
                <span className="tabular-nums">
                  {props.cashSummary.todayClosure.countedCash}
                </span>
              </span>
              <span className="font-extrabold tabular-nums">
                {Number(props.cashSummary.todayClosure.difference) === 0
                  ? "Cuadrado (S/ 0.00)"
                  : `Diferencia: S/ ${props.cashSummary.todayClosure.difference}`}
              </span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-border bg-background p-3.5">
              <p className="text-xs font-semibold text-muted-foreground">Yape</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-foreground">
                S/ {props.cashSummary.totalsByMethod.yape.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-3.5">
              <p className="text-xs font-semibold text-muted-foreground">Plin</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-foreground">
                S/ {props.cashSummary.totalsByMethod.plin.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-3.5">
              <p className="text-xs font-semibold text-muted-foreground">
                Efectivo
              </p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-foreground">
                S/ {props.cashSummary.totalsByMethod.cash.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-3.5">
              <p className="text-xs font-semibold text-muted-foreground">
                Tarjeta
              </p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-foreground">
                S/ {props.cashSummary.totalsByMethod.card.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-primary/30 bg-secondary/50 p-3.5">
              <p className="text-xs font-semibold text-brand-deep">
                Comisiones barberos
              </p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-brand-deep">
                S/ {props.cashSummary.totalCommissions.toFixed(2)}
              </p>
            </div>
          </div>

          {props.cashSummary.recentOrders.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hora</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Barbero</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {props.cashSummary.recentOrders.map((ord) => (
                  <TableRow key={ord.id}>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {formatLimaTime(ord.paidAt)}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground">
                      {ord.clientName ?? "Cliente al paso"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {ord.barberName ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className="rounded-full text-[11px] font-bold text-brand-deep"
                      >
                        {PAYMENT_LABEL[ord.paymentMethod]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-extrabold tabular-nums text-foreground">
                      S/ {ord.total}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Modal Arqueo / Cierre de Caja */}
      <Dialog open={pos.closureOpen} onOpenChange={pos.setClosureOpen}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              Arqueo de caja ({props.todayYmd})
            </DialogTitle>
            <DialogDescription>
              Compara el efectivo contado físicamente en caja contra lo que el
              sistema registró hoy en efectivo.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="rounded-2xl border border-border bg-background p-3.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Efectivo esperado en sistema
                </span>
                <span className="font-extrabold tabular-nums text-brand-deep">
                  S/ {props.cashSummary.totalsByMethod.cash.toFixed(2)}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                <span>Diferencia estimada</span>
                <span className="font-bold tabular-nums">
                  S/{" "}
                  {(
                    (Number(pos.countedCash) || 0) -
                    props.cashSummary.totalsByMethod.cash
                  ).toFixed(2)}
                </span>
              </div>
            </div>

            <Field>
              <FieldLabel htmlFor="closure-cash">
                Efectivo contado físicamente (S/)
              </FieldLabel>
              <Input
                id="closure-cash"
                value={pos.countedCash}
                onChange={(e) => pos.setCountedCash(e.target.value)}
                className="h-10 rounded-xl tabular-nums"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="closure-notes">
                Observaciones (opcional)
              </FieldLabel>
              <Input
                id="closure-notes"
                placeholder="ej. Todo cuadrado / vuelto inicial aparte"
                value={pos.closureNotes}
                onChange={(e) => pos.setClosureNotes(e.target.value)}
                className="h-10 rounded-xl"
              />
            </Field>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => pos.setClosureOpen(false)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={pos.isClosingRegister}
              onClick={() => pos.submitClosure(props.todayYmd)}
              className="rounded-full font-bold"
            >
              {pos.isClosingRegister ? "Guardando..." : "Guardar arqueo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
