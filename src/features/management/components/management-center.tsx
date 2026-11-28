"use client";

import {
  Award,
  Cake,
  Gift,
  MapPin,
  Pencil,
  Percent,
  Plus,
  Scissors,
  ShieldAlert,
  UserPlus,
  Users,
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
  useManagementCenter,
  type BarberConfigDto,
  type LoyaltyTierDto,
  type PromoFormState,
  type ServiceDto,
} from "../hooks/use-management-center";

type ManagementCenterProps = {
  promo: PromoFormState;
  tiers: LoyaltyTierDto[];
  services: ServiceDto[];
  branches: Array<{ id: string; name: string; district: string }>;
  barbers: BarberConfigDto[];
  userRole: UserRole;
};

const REWARD_LABEL: Record<LoyaltyTierDto["rewardType"], string> = {
  percentage_discount: "% Descuento",
  fixed_discount: "Monto fijo S/",
  free_service: "Servicio gratis",
  free_product: "Producto gratis",
};

export function ManagementCenter(props: ManagementCenterProps) {
  const mgr = useManagementCenter({
    initialPromo: props.promo,
    defaultBranchId: props.branches[0]?.id ?? "",
  });

  const isOwner = props.userRole === "owner";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Centro de Gestión del Negocio
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Personaliza premios de cuponera, referidos, cumpleaños, servicios y
            comisiones opcionales del equipo.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-full border border-border bg-card p-1">
          {[
            { id: "loyalty", label: "Fidelización y Premios", icon: Gift },
            { id: "services", label: "Servicios y Precios", icon: Scissors },
            { id: "team", label: "Equipo y Comisiones", icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mgr.activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  mgr.setActiveTab(tab.id as "loyalty" | "services" | "team")
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {!isOwner && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-warning/40 bg-warning/15 px-4 py-3 text-xs font-semibold text-foreground">
          <ShieldAlert className="size-4 shrink-0 text-warning-foreground" />
          Modo solo lectura: únicamente el dueño puede modificar reglas de
          premios, precios o comisiones.
        </div>
      )}

      {/* TAB 1: FIDELIZACIÓN */}
      {mgr.activeTab === "loyalty" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-5">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-center gap-2">
                <Cake className="size-4 text-primary" />
                <h2 className="text-base font-extrabold text-foreground">
                  Cumpleaños y Referidos
                </h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="p-bday">
                    Descuento cumpleaños (%)
                  </FieldLabel>
                  <Input
                    id="p-bday"
                    type="number"
                    min={0}
                    max={100}
                    disabled={!isOwner}
                    value={mgr.promoForm.birthdayDiscountPercent}
                    onChange={(e) =>
                      mgr.setPromoForm((p) => ({
                        ...p,
                        birthdayDiscountPercent: Number(e.target.value) || 0,
                      }))
                    }
                    className="h-10 rounded-xl tabular-nums"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="p-cycle">
                    Sellos por ciclo cuponera
                  </FieldLabel>
                  <Input
                    id="p-cycle"
                    type="number"
                    min={3}
                    max={20}
                    disabled={!isOwner}
                    value={mgr.promoForm.stampsCycleMax}
                    onChange={(e) =>
                      mgr.setPromoForm((p) => ({
                        ...p,
                        stampsCycleMax: Number(e.target.value) || 9,
                      }))
                    }
                    className="h-10 rounded-xl tabular-nums"
                  />
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="p-reftype">
                    Tipo bono referido
                  </FieldLabel>
                  <select
                    id="p-reftype"
                    disabled={!isOwner}
                    value={mgr.promoForm.referralRewardType}
                    onChange={(e) =>
                      mgr.setPromoForm((p) => ({
                        ...p,
                        referralRewardType: e.target.value as
                          | "fixed_discount"
                          | "percentage_discount",
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="fixed_discount">Monto fijo (S/)</option>
                    <option value="percentage_discount">Porcentaje (%)</option>
                  </select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="p-refval">Valor bono referido</FieldLabel>
                  <Input
                    id="p-refval"
                    disabled={!isOwner}
                    value={mgr.promoForm.referralRewardValue}
                    onChange={(e) =>
                      mgr.setPromoForm((p) => ({
                        ...p,
                        referralRewardValue: e.target.value,
                      }))
                    }
                    className="h-10 rounded-xl tabular-nums"
                  />
                </Field>
              </div>

              <button
                type="button"
                disabled={!isOwner}
                onClick={() =>
                  mgr.setPromoForm((p) => ({
                    ...p,
                    allowStackingPromos: !p.allowStackingPromos,
                  }))
                }
                className={cn(
                  "flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-xs font-bold",
                  mgr.promoForm.allowStackingPromos
                    ? "border-primary bg-secondary text-brand-deep"
                    : "border-border bg-background text-muted-foreground"
                )}
              >
                <span>Permitir acumular descuentos en un mismo ticket</span>
                <span>{mgr.promoForm.allowStackingPromos ? "Sí" : "No"}</span>
              </button>

              {isOwner && (
                <Button
                  type="button"
                  disabled={mgr.isPending}
                  onClick={mgr.savePromoSettings}
                  className="h-10 w-full rounded-full font-bold"
                >
                  {mgr.isPending ? "Guardando..." : "Guardar reglas globales"}
                </Button>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-7">
            <CardContent className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="size-4 text-primary" />
                  <h2 className="text-base font-extrabold text-foreground">
                    Niveles de la cuponera QR
                  </h2>
                </div>
                {isOwner && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={mgr.openCreateTier}
                    className="rounded-full font-bold"
                  >
                    <Plus className="size-3.5" />
                    Nuevo premio
                  </Button>
                )}
              </div>

              <div className="space-y-2.5">
                {props.tiers.map((tier) => (
                  <div
                    key={tier.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="secondary"
                          className="rounded-full text-xs font-extrabold tabular-nums text-brand-deep"
                        >
                          {tier.stampsRequired} sellos
                        </Badge>
                        <Badge
                          variant="outline"
                          className="rounded-full text-[11px]"
                        >
                          {REWARD_LABEL[tier.rewardType]}:{" "}
                          <span className="ml-1 font-bold tabular-nums">
                            {tier.rewardValue}
                          </span>
                        </Badge>
                        {!tier.isActive && (
                          <Badge className="rounded-full bg-destructive/10 text-[11px] text-destructive">
                            Pausado
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-extrabold text-foreground">
                        {tier.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {tier.description}
                      </p>
                    </div>

                    {isOwner && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => mgr.openEditTier(tier)}
                        className="shrink-0 rounded-full font-semibold"
                      >
                        <Pencil className="size-3.5" />
                        Editar
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: SERVICIOS */}
      {mgr.activeTab === "services" && (
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-foreground">
                Catálogo de servicios y tarifas
              </h2>
              {isOwner && (
                <Button
                  type="button"
                  size="sm"
                  onClick={mgr.openCreateService}
                  className="rounded-full font-bold"
                >
                  <Plus className="size-3.5" />
                  Nuevo servicio
                </Button>
              )}
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Servicio</TableHead>
                  <TableHead>Categoría</TableHead>
                  <TableHead className="text-right">Duración</TableHead>
                  <TableHead className="text-right">Sellos</TableHead>
                  <TableHead className="text-right">Precio</TableHead>
                  <TableHead>Estado</TableHead>
                  {isOwner && <TableHead className="text-right">Acción</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {props.services.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <p className="font-bold text-foreground">{s.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        /{s.slug}
                      </p>
                    </TableCell>
                    <TableCell className="capitalize text-muted-foreground">
                      {s.category}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {s.durationMinutes} min
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums text-brand-deep">
                      +{s.stampsAwarded}
                    </TableCell>
                    <TableCell className="text-right font-extrabold tabular-nums">
                      S/ {s.price}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={cn(
                          "rounded-full text-[11px] font-bold",
                          s.isActive
                            ? "bg-success/15 text-success"
                            : "bg-destructive/10 text-destructive"
                        )}
                      >
                        {s.isActive ? "Activo" : "Oculto"}
                      </Badge>
                    </TableCell>
                    {isOwner && (
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => mgr.openEditService(s)}
                          className="rounded-full font-semibold"
                        >
                          <Pencil className="size-3.5" />
                          Editar
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: EQUIPO Y COMISIONES */}
      {mgr.activeTab === "team" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              El dueño y los encargados también atienden turnos. La comisión por
              barbero es opcional.
            </p>
            {isOwner && (
              <Button
                type="button"
                size="sm"
                onClick={mgr.openNewStaffModal}
                className="rounded-full font-bold"
              >
                <UserPlus className="size-3.5" />
                Agregar barbero / encargado
              </Button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {props.barbers.map((b) => (
              <Card
                key={b.id}
                className="rounded-3xl border border-border bg-card shadow-xs ring-0"
              >
                <CardContent className="flex h-full flex-col justify-between space-y-4 p-5">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge
                          variant="secondary"
                          className="rounded-full text-[10px] font-bold uppercase text-brand-deep"
                        >
                          {b.role}
                        </Badge>
                        <h3 className="mt-1.5 text-base font-extrabold text-foreground">
                          {b.displayName}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {b.fullName}
                        </p>
                      </div>
                      <Badge
                        className={cn(
                          "rounded-full text-[10px] font-bold",
                          b.isAcceptingBookings
                            ? "bg-success/15 text-success"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {b.isAcceptingBookings ? "En agenda" : "Pausado"}
                      </Badge>
                    </div>

                    <div className="space-y-1 text-xs text-muted-foreground">
                      <p className="flex items-center gap-1.5 text-foreground">
                        <MapPin className="size-3.5 text-primary" />
                        Sede: <strong>{b.branchDistrict}</strong>
                      </p>
                      {b.specialty && <p>Especialidad: {b.specialty}</p>}
                      <p className="flex items-center gap-1.5 font-semibold tabular-nums text-brand-deep">
                        <Percent className="size-3.5" />
                        {b.commissionType === "none"
                          ? "Sin comisión (cuenta propia)"
                          : b.commissionType === "percentage"
                            ? `${b.serviceCommissionValue}% servicio · ${b.productCommissionRate}% producto`
                            : `S/ ${b.serviceCommissionValue} fijo por servicio`}
                      </p>
                    </div>
                  </div>

                  {isOwner && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => mgr.openEditBarberModal(b)}
                      className="w-full rounded-full font-semibold"
                    >
                      <Pencil className="size-3.5" />
                      Editar sede o comisión
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Modal Premio Cuponera */}
      <Dialog
        open={Boolean(mgr.tierModal)}
        onOpenChange={(open) => {
          if (!open) mgr.setTierModal(null);
        }}
      >
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              {mgr.tierModal?.mode === "create"
                ? "Nuevo premio de cuponera"
                : "Editar premio"}
            </DialogTitle>
            <DialogDescription>
              Define cuántos sellos necesita el cliente y el beneficio al
              escanear su QR.
            </DialogDescription>
          </DialogHeader>

          {mgr.tierModal && (
            <div className="space-y-3 py-1">
              <Field>
                <FieldLabel htmlFor="tier-name">Título del premio</FieldLabel>
                <Input
                  id="tier-name"
                  value={mgr.tierModal.name}
                  onChange={(e) =>
                    mgr.setTierModal((p) =>
                      p ? { ...p, name: e.target.value } : p
                    )
                  }
                  className="h-9 rounded-xl"
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="tier-stamps">
                    Sellos requeridos
                  </FieldLabel>
                  <Input
                    id="tier-stamps"
                    type="number"
                    min={1}
                    value={mgr.tierModal.stampsRequired}
                    onChange={(e) =>
                      mgr.setTierModal((p) =>
                        p
                          ? { ...p, stampsRequired: Number(e.target.value) || 1 }
                          : p
                      )
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="tier-val">Valor (% o S/)</FieldLabel>
                  <Input
                    id="tier-val"
                    value={mgr.tierModal.rewardValue}
                    onChange={(e) =>
                      mgr.setTierModal((p) =>
                        p ? { ...p, rewardValue: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="tier-type">Tipo de premio</FieldLabel>
                <select
                  id="tier-type"
                  value={mgr.tierModal.rewardType}
                  onChange={(e) =>
                    mgr.setTierModal((p) =>
                      p
                        ? {
                            ...p,
                            rewardType: e.target
                              .value as LoyaltyTierDto["rewardType"],
                          }
                        : p
                    )
                  }
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="percentage_discount">
                    Porcentaje de descuento (%)
                  </option>
                  <option value="fixed_discount">Monto fijo (S/)</option>
                  <option value="free_service">
                    Servicio gratis (% sobre servicio)
                  </option>
                  <option value="free_product">
                    Producto gratis (hasta S/)
                  </option>
                </select>
              </Field>

              <Field>
                <FieldLabel htmlFor="tier-desc">Descripción</FieldLabel>
                <Input
                  id="tier-desc"
                  value={mgr.tierModal.description}
                  onChange={(e) =>
                    mgr.setTierModal((p) =>
                      p ? { ...p, description: e.target.value } : p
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
              onClick={() => mgr.setTierModal(null)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={mgr.isPending}
              onClick={mgr.saveTierModal}
              className="rounded-full font-bold"
            >
              {mgr.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Servicio */}
      <Dialog
        open={Boolean(mgr.serviceModal)}
        onOpenChange={(open) => {
          if (!open) mgr.setServiceModal(null);
        }}
      >
        <DialogContent className="rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              {mgr.serviceModal?.mode === "create"
                ? "Nuevo servicio"
                : "Editar servicio"}
            </DialogTitle>
          </DialogHeader>

          {mgr.serviceModal && (
            <div className="space-y-3 py-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="srv-name">Nombre</FieldLabel>
                  <Input
                    id="srv-name"
                    value={mgr.serviceModal.name}
                    onChange={(e) =>
                      mgr.updateServiceField("name", e.target.value)
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="srv-slug">Slug</FieldLabel>
                  <Input
                    id="srv-slug"
                    value={mgr.serviceModal.slug}
                    onChange={(e) =>
                      mgr.updateServiceField("slug", e.target.value)
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="srv-desc">Descripción</FieldLabel>
                <Input
                  id="srv-desc"
                  value={mgr.serviceModal.description}
                  onChange={(e) =>
                    mgr.updateServiceField("description", e.target.value)
                  }
                  className="h-9 rounded-xl"
                />
              </Field>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field>
                  <FieldLabel htmlFor="srv-cat">Categoría</FieldLabel>
                  <Input
                    id="srv-cat"
                    value={mgr.serviceModal.category}
                    onChange={(e) =>
                      mgr.updateServiceField("category", e.target.value)
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="srv-price">Precio (S/)</FieldLabel>
                  <Input
                    id="srv-price"
                    value={mgr.serviceModal.price}
                    onChange={(e) =>
                      mgr.updateServiceField("price", e.target.value)
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="srv-dur">Minutos</FieldLabel>
                  <Input
                    id="srv-dur"
                    type="number"
                    min={10}
                    value={mgr.serviceModal.durationMinutes}
                    onChange={(e) =>
                      mgr.updateServiceField(
                        "durationMinutes",
                        Number(e.target.value) || 30
                      )
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="srv-stamps">Sellos</FieldLabel>
                  <Input
                    id="srv-stamps"
                    type="number"
                    min={0}
                    value={mgr.serviceModal.stampsAwarded}
                    onChange={(e) =>
                      mgr.updateServiceField(
                        "stampsAwarded",
                        Number(e.target.value) || 0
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
              onClick={() => mgr.setServiceModal(null)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={mgr.isPending}
              onClick={mgr.saveServiceModal}
              className="rounded-full font-bold"
            >
              {mgr.isPending ? "Guardando..." : "Guardar servicio"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Nuevo Staff/Barbero */}
      <Dialog
        open={Boolean(mgr.newStaffModal)}
        onOpenChange={(open) => {
          if (!open) mgr.setNewStaffModal(null);
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              Nuevo barbero o encargado de sede
            </DialogTitle>
          </DialogHeader>

          {mgr.newStaffModal && (
            <div className="space-y-3 py-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="ns-full">Nombre completo</FieldLabel>
                  <Input
                    id="ns-full"
                    value={mgr.newStaffModal.fullName}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p ? { ...p, fullName: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="ns-disp">
                    Nombre en agenda (corto)
                  </FieldLabel>
                  <Input
                    id="ns-disp"
                    value={mgr.newStaffModal.displayName}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p ? { ...p, displayName: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="ns-user">Usuario</FieldLabel>
                  <Input
                    id="ns-user"
                    value={mgr.newStaffModal.username}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p ? { ...p, username: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="ns-wsp">WhatsApp</FieldLabel>
                  <Input
                    id="ns-wsp"
                    placeholder="987654321"
                    value={mgr.newStaffModal.whatsapp}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p ? { ...p, whatsapp: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="ns-email">Correo</FieldLabel>
                  <Input
                    id="ns-email"
                    type="email"
                    value={mgr.newStaffModal.email}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p ? { ...p, email: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="ns-pass">Contraseña inicial</FieldLabel>
                  <Input
                    id="ns-pass"
                    type="password"
                    value={mgr.newStaffModal.password}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p ? { ...p, password: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="ns-role">Rol de acceso</FieldLabel>
                  <select
                    id="ns-role"
                    value={mgr.newStaffModal.role}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p
                          ? {
                              ...p,
                              role: e.target.value as "manager" | "barber",
                            }
                          : p
                      )
                    }
                    className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="barber">Barbero</option>
                    <option value="manager">Encargado de sede + Barbero</option>
                  </select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="ns-branch">Sede asignada</FieldLabel>
                  <select
                    id="ns-branch"
                    value={mgr.newStaffModal.primaryBranchId}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p ? { ...p, primaryBranchId: e.target.value } : p
                      )
                    }
                    className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    {props.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.district}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Field>
                  <FieldLabel htmlFor="ns-comm">Comisión</FieldLabel>
                  <select
                    id="ns-comm"
                    value={mgr.newStaffModal.commissionType}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p
                          ? {
                              ...p,
                              commissionType: e.target.value as
                                | "none"
                                | "percentage"
                                | "fixed",
                            }
                          : p
                      )
                    }
                    className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="none">Sin comisión</option>
                    <option value="percentage">Porcentaje (%)</option>
                    <option value="fixed">Monto fijo (S/)</option>
                  </select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="ns-srv-c">Valor servicio</FieldLabel>
                  <Input
                    id="ns-srv-c"
                    value={mgr.newStaffModal.serviceCommissionValue}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p
                          ? { ...p, serviceCommissionValue: e.target.value }
                          : p
                      )
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="ns-prod-c">% Producto</FieldLabel>
                  <Input
                    id="ns-prod-c"
                    value={mgr.newStaffModal.productCommissionRate}
                    onChange={(e) =>
                      mgr.setNewStaffModal((p) =>
                        p ? { ...p, productCommissionRate: e.target.value } : p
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
              onClick={() => mgr.setNewStaffModal(null)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={mgr.isPending}
              onClick={mgr.saveNewStaffModal}
              className="rounded-full font-bold"
            >
              {mgr.isPending ? "Creando..." : "Crear barbero"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Editar Barbero / Comisión */}
      <Dialog
        open={Boolean(mgr.editBarberModal)}
        onOpenChange={(open) => {
          if (!open) mgr.setEditBarberModal(null);
        }}
      >
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              Editar barbero y comisión
            </DialogTitle>
          </DialogHeader>

          {mgr.editBarberModal && (
            <div className="space-y-3 py-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="eb-name">Nombre en agenda</FieldLabel>
                  <Input
                    id="eb-name"
                    value={mgr.editBarberModal.displayName}
                    onChange={(e) =>
                      mgr.setEditBarberModal((p) =>
                        p ? { ...p, displayName: e.target.value } : p
                      )
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="eb-branch">Sede asignada</FieldLabel>
                  <select
                    id="eb-branch"
                    value={mgr.editBarberModal.primaryBranchId}
                    onChange={(e) =>
                      mgr.setEditBarberModal((p) =>
                        p ? { ...p, primaryBranchId: e.target.value } : p
                      )
                    }
                    className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    {props.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.district}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="eb-spec">Especialidad</FieldLabel>
                <Input
                  id="eb-spec"
                  value={mgr.editBarberModal.specialty}
                  onChange={(e) =>
                    mgr.setEditBarberModal((p) =>
                      p ? { ...p, specialty: e.target.value } : p
                    )
                  }
                  className="h-9 rounded-xl"
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-3">
                <Field>
                  <FieldLabel htmlFor="eb-comm">Comisión</FieldLabel>
                  <select
                    id="eb-comm"
                    value={mgr.editBarberModal.commissionType}
                    onChange={(e) =>
                      mgr.setEditBarberModal((p) =>
                        p
                          ? {
                              ...p,
                              commissionType: e.target.value as
                                | "none"
                                | "percentage"
                                | "fixed",
                            }
                          : p
                      )
                    }
                    className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="none">Sin comisión</option>
                    <option value="percentage">Porcentaje (%)</option>
                    <option value="fixed">Monto fijo (S/)</option>
                  </select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="eb-srv">Servicio</FieldLabel>
                  <Input
                    id="eb-srv"
                    value={mgr.editBarberModal.serviceCommissionValue}
                    onChange={(e) =>
                      mgr.setEditBarberModal((p) =>
                        p
                          ? { ...p, serviceCommissionValue: e.target.value }
                          : p
                      )
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="eb-prod">% Producto</FieldLabel>
                  <Input
                    id="eb-prod"
                    value={mgr.editBarberModal.productCommissionRate}
                    onChange={(e) =>
                      mgr.setEditBarberModal((p) =>
                        p
                          ? { ...p, productCommissionRate: e.target.value }
                          : p
                      )
                    }
                    className="h-9 rounded-xl tabular-nums"
                  />
                </Field>
              </div>

              <button
                type="button"
                onClick={() =>
                  mgr.setEditBarberModal((p) =>
                    p
                      ? { ...p, isAcceptingBookings: !p.isAcceptingBookings }
                      : p
                  )
                }
                className={cn(
                  "flex w-full items-center justify-between rounded-2xl border px-4 py-2.5 text-xs font-bold",
                  mgr.editBarberModal.isAcceptingBookings
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-border bg-background text-muted-foreground"
                )}
              >
                <span>Disponible para reservas online</span>
                <span>
                  {mgr.editBarberModal.isAcceptingBookings ? "Sí" : "No"}
                </span>
              </button>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => mgr.setEditBarberModal(null)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={mgr.isPending}
              onClick={mgr.saveEditBarberModal}
              className="rounded-full font-bold"
            >
              {mgr.isPending ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
