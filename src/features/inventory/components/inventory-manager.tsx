"use client";

import {
  AlertTriangle,
  ArrowLeftRight,
  MapPin,
  MinusCircle,
  PackagePlus,
  Pencil,
  Plus,
  PlusCircle,
  Search,
  ShoppingBag,
  Sparkles,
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
import type { UserRole } from "@/lib/security/crypto";
import { cn } from "@/lib/utils";
import {
  useInventoryManager,
  type InventoryProductRow,
} from "../hooks/use-inventory-manager";

type MovementRow = {
  id: string;
  type:
    | "purchase"
    | "sale"
    | "internal_consumption"
    | "adjustment"
    | "transfer_in"
    | "transfer_out";
  quantityDelta: number;
  unitCostSnapshot: string;
  notes: string | null;
  createdAt: Date;
  productName: string;
  productUsageType: "retail" | "internal_use";
  performedByName: string;
  relatedBranchDistrict: string | null;
};

type InventoryManagerProps = {
  branches: Array<{ id: string; name: string; district: string }>;
  allBranches: Array<{ id: string; name: string; district: string }>;
  selectedBranchId: string;
  products: InventoryProductRow[];
  movements: MovementRow[];
  metrics: {
    retailValue: number;
    internalValue: number;
    lowStockCount: number;
    totalProducts: number;
  };
  userRole: UserRole;
};

const MOVEMENT_BADGE: Record<
  MovementRow["type"],
  { label: string; className: string }
> = {
  purchase: { label: "Compra", className: "bg-success/15 text-success" },
  sale: { label: "Venta POS", className: "bg-secondary text-brand-deep" },
  internal_consumption: {
    label: "Uso salón",
    className: "bg-warning/20 text-warning-foreground",
  },
  adjustment: {
    label: "Ajuste",
    className: "bg-muted text-foreground",
  },
  transfer_in: {
    label: "Ingreso sede",
    className: "bg-success/15 text-success",
  },
  transfer_out: {
    label: "Envío sede",
    className: "bg-destructive/10 text-destructive",
  },
};

function formatDateTimeLima(date: Date) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(date));
}

export function InventoryManager(props: InventoryManagerProps) {
  const mgr = useInventoryManager({
    selectedBranchId: props.selectedBranchId,
    allBranches: props.allBranches,
    products: props.products,
  });

  const canManageCatalog =
    props.userRole === "owner" || props.userRole === "manager";
  const otherBranches = props.allBranches.filter(
    (b) => b.id !== props.selectedBranchId
  );

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Inventario y Kardex
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Control separado entre productos de venta (con margen) e insumos de
            consumo interno por sede.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {props.branches.map((b) => {
            const active = b.id === props.selectedBranchId;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => mgr.switchBranch(b.id)}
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

          {canManageCatalog && (
            <Button
              type="button"
              onClick={mgr.openCreateProduct}
              className="h-9 rounded-full px-4 text-xs font-bold"
            >
              <Plus className="size-4" />
              Nuevo producto
            </Button>
          )}
        </div>
      </div>

      {/* Métricas asimétricas */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">
                Capital en productos de venta
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-brand-deep">
                S/ {props.metrics.retailValue.toFixed(2)}
              </p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-brand-deep">
              <ShoppingBag className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">
                Stock consumo interno (insumos)
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-foreground">
                S/ {props.metrics.internalValue.toFixed(2)}
              </p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-2xl bg-muted text-foreground">
              <Sparkles className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">
                Alertas de reposición
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-foreground">
                {props.metrics.lowStockCount}{" "}
                <span className="text-sm font-semibold text-muted-foreground">
                  bajos
                </span>
              </p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-2xl bg-warning/20 text-warning-foreground">
              <AlertTriangle className="size-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros y tabla de productos */}
      <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label: "Todos" },
                { id: "retail", label: "Para venta" },
                { id: "internal_use", label: "Consumo interno" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    mgr.setUsageFilter(
                      tab.id as "all" | "retail" | "internal_use"
                    )
                  }
                  className={cn(
                    "rounded-full px-4 py-1.5 text-xs font-bold transition-colors",
                    mgr.usageFilter === tab.id
                      ? "bg-secondary text-brand-deep"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                value={mgr.searchTerm}
                onChange={(e) => mgr.setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre o SKU..."
                className="h-9 rounded-xl pl-9 text-xs"
              />
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Uso</TableHead>
                <TableHead className="text-right">Costo</TableHead>
                <TableHead className="text-right">Venta / Margen</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mgr.filteredProducts.map((p) => {
                const cost = Number(p.costPrice);
                const sale = Number(p.salePrice);
                const margin = sale - cost;
                const isLow = p.quantity <= p.minStock;

                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="font-bold text-foreground">{p.name}</p>
                        <p className="text-[11px] tabular-nums text-muted-foreground">
                          {p.sku} · {p.category}
                          {p.brand ? ` · ${p.brand}` : ""}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {p.usageType === "retail" ? (
                        <Badge
                          variant="secondary"
                          className="rounded-full text-[11px] font-bold text-brand-deep"
                        >
                          Venta
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="rounded-full text-[11px] font-semibold"
                        >
                          Uso salón
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      S/ {p.costPrice}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {p.usageType === "retail" ? (
                        <div>
                          <span className="font-bold text-foreground">
                            S/ {p.salePrice}
                          </span>
                          <span className="block text-[11px] font-semibold text-success">
                            +S/ {margin.toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Costo operativo
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <Badge
                        className={cn(
                          "rounded-full font-extrabold",
                          isLow
                            ? "bg-destructive/15 text-destructive"
                            : "bg-success/15 text-success"
                        )}
                      >
                        {p.quantity} {p.unit}
                      </Badge>
                      <span className="block text-[10px] text-muted-foreground">
                        mín. {p.minStock}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="secondary"
                          size="xs"
                          onClick={() => mgr.openMovementModal(p, "purchase")}
                          title="Registrar compra"
                          className="rounded-full font-semibold"
                        >
                          <PlusCircle className="size-3.5" />
                          Compra
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() =>
                            mgr.openMovementModal(p, "internal_consumption")
                          }
                          title="Registrar uso en salón"
                          className="rounded-full font-semibold"
                        >
                          <MinusCircle className="size-3.5" />
                          Uso
                        </Button>
                        {canManageCatalog && otherBranches.length > 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => mgr.openTransferModal(p)}
                            title="Transferir a otra sede"
                          >
                            <ArrowLeftRight className="size-3.5" />
                          </Button>
                        )}
                        {canManageCatalog && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => mgr.openEditProduct(p)}
                            title="Editar producto"
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Historial Kardex */}
      <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <PackagePlus className="size-4 text-primary" />
            <h2 className="text-base font-extrabold text-foreground">
              Últimos movimientos de Kardex en esta sede
            </h2>
          </div>

          {props.movements.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Sin movimientos registrados todavía.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Cant.</TableHead>
                  <TableHead className="text-right">Costo u.</TableHead>
                  <TableHead>Detalle / Responsable</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {props.movements.map((m) => {
                  const badge = MOVEMENT_BADGE[m.type];
                  return (
                    <TableRow key={m.id}>
                      <TableCell className="text-xs tabular-nums text-muted-foreground">
                        {formatDateTimeLima(m.createdAt)}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {m.productName}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={cn(
                            "rounded-full text-[11px] font-bold",
                            badge.className
                          )}
                        >
                          {badge.label}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-extrabold tabular-nums",
                          m.quantityDelta > 0
                            ? "text-success"
                            : "text-destructive"
                        )}
                      >
                        {m.quantityDelta > 0
                          ? `+${m.quantityDelta}`
                          : m.quantityDelta}
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                        S/ {m.unitCostSnapshot}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {m.notes ?? m.relatedBranchDistrict ?? "—"} ·{" "}
                        <strong className="text-foreground">
                          {m.performedByName}
                        </strong>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Modal Nuevo / Editar Producto */}
      <Dialog
        open={Boolean(mgr.productForm)}
        onOpenChange={(open) => {
          if (!open) mgr.setProductForm(null);
        }}
      >
        <DialogContent className="rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              {mgr.productForm?.mode === "create"
                ? "Nuevo producto"
                : "Editar producto"}
            </DialogTitle>
            <DialogDescription>
              Separa los productos que se venden al cliente de los insumos para
              consumo interno.
            </DialogDescription>
          </DialogHeader>

          {mgr.productForm && (
            <div className="space-y-3.5 py-1">
              <div className="grid grid-cols-2 gap-2">
                {(["retail", "internal_use"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() =>
                      mgr.setProductForm((p) =>
                        p ? { ...p, usageType: type } : p
                      )
                    }
                    className={cn(
                      "rounded-xl border py-2.5 text-xs font-bold",
                      mgr.productForm?.usageType === type
                        ? "border-primary bg-secondary text-brand-deep"
                        : "border-border bg-background text-muted-foreground"
                    )}
                  >
                    {type === "retail"
                      ? "Para venta al público"
                      : "Consumo interno (salón)"}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="prod-sku">SKU</FieldLabel>
                  <Input
                    id="prod-sku"
                    placeholder="RET-CERA-05"
                    value={mgr.productForm.sku}
                    onChange={(e) =>
                      mgr.setProductForm((p) =>
                        p ? { ...p, sku: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl uppercase"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="prod-category">Categoría</FieldLabel>
                  <Input
                    id="prod-category"
                    placeholder="Styling / Ondulados"
                    value={mgr.productForm.category}
                    onChange={(e) =>
                      mgr.setProductForm((p) =>
                        p ? { ...p, category: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="prod-name">Nombre del producto</FieldLabel>
                <Input
                  id="prod-name"
                  placeholder="ej. Polvo texturizador mate"
                  value={mgr.productForm.name}
                  onChange={(e) =>
                    mgr.setProductForm((p) =>
                      p ? { ...p, name: e.target.value } : p
                    )
                  }
                  className="h-9 rounded-xl"
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="prod-brand">Marca (opcional)</FieldLabel>
                  <Input
                    id="prod-brand"
                    value={mgr.productForm.brand}
                    onChange={(e) =>
                      mgr.setProductForm((p) =>
                        p ? { ...p, brand: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="prod-unit">Unidad</FieldLabel>
                  <Input
                    id="prod-unit"
                    placeholder="frasco / litro"
                    value={mgr.productForm.unit}
                    onChange={(e) =>
                      mgr.setProductForm((p) =>
                        p ? { ...p, unit: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Field>
                  <FieldLabel htmlFor="prod-cost">Costo (S/)</FieldLabel>
                  <Input
                    id="prod-cost"
                    value={mgr.productForm.costPrice}
                    onChange={(e) =>
                      mgr.setProductForm((p) =>
                        p ? { ...p, costPrice: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>

                {mgr.productForm.usageType === "retail" && (
                  <Field>
                    <FieldLabel htmlFor="prod-sale">P. Venta (S/)</FieldLabel>
                    <Input
                      id="prod-sale"
                      value={mgr.productForm.salePrice}
                      onChange={(e) =>
                        mgr.setProductForm((p) =>
                          p ? { ...p, salePrice: e.target.value } : p
                        )
                      }
                      className="h-9 rounded-xl tabular-nums"
                    />
                  </Field>
                )}

                <Field>
                  <FieldLabel htmlFor="prod-min">Stock mínimo</FieldLabel>
                  <Input
                    id="prod-min"
                    type="number"
                    min={0}
                    value={mgr.productForm.minStock}
                    onChange={(e) =>
                      mgr.setProductForm((p) =>
                        p
                          ? { ...p, minStock: Number(e.target.value) || 0 }
                          : p
                      )
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => mgr.setProductForm(null)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={mgr.isPending}
              onClick={mgr.submitProductForm}
              className="rounded-full font-bold"
            >
              {mgr.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Movimiento Kardex */}
      <Dialog
        open={Boolean(mgr.movementForm)}
        onOpenChange={(open) => {
          if (!open) mgr.setMovementForm(null);
        }}
      >
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              {mgr.movementForm?.type === "purchase"
                ? "Registrar compra de stock"
                : mgr.movementForm?.type === "internal_consumption"
                  ? "Registrar consumo interno"
                  : "Ajuste de inventario"}
            </DialogTitle>
            <DialogDescription>
              Producto: <strong>{mgr.movementForm?.productName}</strong>
            </DialogDescription>
          </DialogHeader>

          {mgr.movementForm && (
            <div className="space-y-3 py-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="mov-qty">Cantidad</FieldLabel>
                  <Input
                    id="mov-qty"
                    type="number"
                    min={1}
                    value={mgr.movementForm.quantity}
                    onChange={(e) =>
                      mgr.setMovementForm((p) =>
                        p
                          ? { ...p, quantity: Number(e.target.value) || 1 }
                          : p
                      )
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>

                {mgr.movementForm.type === "purchase" && (
                  <Field>
                    <FieldLabel htmlFor="mov-cost">
                      Costo unitario (S/)
                    </FieldLabel>
                    <Input
                      id="mov-cost"
                      value={mgr.movementForm.unitCost}
                      onChange={(e) =>
                        mgr.setMovementForm((p) =>
                          p ? { ...p, unitCost: e.target.value } : p
                        )
                      }
                      className="h-9 rounded-xl tabular-nums"
                    />
                  </Field>
                )}
              </div>

              <Field>
                <FieldLabel htmlFor="mov-notes">Motivo / Nota</FieldLabel>
                <Input
                  id="mov-notes"
                  placeholder="ej. Compra distribuidor / Uso estación 2"
                  value={mgr.movementForm.notes}
                  onChange={(e) =>
                    mgr.setMovementForm((p) =>
                      p ? { ...p, notes: e.target.value } : p
                    )
                  }
                  className="h-9 rounded-xl"
                />
              </Field>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => mgr.setMovementForm(null)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={mgr.isPending}
              onClick={mgr.submitMovementForm}
              className="rounded-full font-bold"
            >
              {mgr.isPending ? "Guardando..." : "Registrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Transferencia entre sedes */}
      <Dialog
        open={Boolean(mgr.transferForm)}
        onOpenChange={(open) => {
          if (!open) mgr.setTransferForm(null);
        }}
      >
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              Transferir stock entre sedes
            </DialogTitle>
            <DialogDescription>
              Producto: <strong>{mgr.transferForm?.productName}</strong>
            </DialogDescription>
          </DialogHeader>

          {mgr.transferForm && (
            <div className="space-y-3 py-1">
              <Field>
                <FieldLabel htmlFor="tr-dest">Sede destino</FieldLabel>
                <select
                  id="tr-dest"
                  value={mgr.transferForm.toBranchId}
                  onChange={(e) =>
                    mgr.setTransferForm((p) =>
                      p ? { ...p, toBranchId: e.target.value } : p
                    )
                  }
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {otherBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field>
                <FieldLabel htmlFor="tr-qty">Cantidad a enviar</FieldLabel>
                <Input
                  id="tr-qty"
                  type="number"
                  min={1}
                  value={mgr.transferForm.quantity}
                  onChange={(e) =>
                    mgr.setTransferForm((p) =>
                      p ? { ...p, quantity: Number(e.target.value) || 1 } : p
                    )
                  }
                  className="h-9 rounded-xl tabular-nums"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="tr-notes">Nota (opcional)</FieldLabel>
                <Input
                  id="tr-notes"
                  placeholder="ej. Apoyo de fin de semana"
                  value={mgr.transferForm.notes}
                  onChange={(e) =>
                    mgr.setTransferForm((p) =>
                      p ? { ...p, notes: e.target.value } : p
                    )
                  }
                  className="h-9 rounded-xl"
                />
              </Field>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => mgr.setTransferForm(null)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={mgr.isPending}
              onClick={mgr.submitTransferForm}
              className="rounded-full font-bold"
            >
              {mgr.isPending ? "Transfiriendo..." : "Transferir stock"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
