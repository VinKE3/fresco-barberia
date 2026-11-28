"use client";

import {
  CalendarDays,
  Clock,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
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
import type { UserRole } from "@/lib/security/crypto";
import { cn } from "@/lib/utils";
import { useBranchesManager } from "../hooks/use-branches-manager";
import type { StaffBranchDto } from "../services/branch.service";

const DAY_NAMES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

type BranchesManagerProps = {
  branches: StaffBranchDto[];
  userRole: UserRole;
};

export function BranchesManager({ branches, userRole }: BranchesManagerProps) {
  const mgr = useBranchesManager();
  const isOwner = userRole === "owner";
  const canEdit = userRole === "owner" || userRole === "manager";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Sedes, horarios y feriados
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Agrega nuevas sucursales, actualiza direcciones si cambian de local
            y programa feriados o medios días por sede.
          </p>
        </div>

        {isOwner && (
          <Button
            type="button"
            onClick={mgr.openCreateBranch}
            className="h-10 rounded-full px-5 font-bold"
          >
            <Plus className="size-4" />
            Nueva sede
          </Button>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {branches.map((branch) => {
          const openDays = branch.schedules.filter((s) => s.isOpen).length;
          return (
            <Card
              key={branch.id}
              className="rounded-3xl border border-border bg-card shadow-xs ring-0"
            >
              <CardContent className="flex h-full flex-col justify-between space-y-5 p-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className="rounded-full text-[11px] font-bold text-brand-deep"
                        >
                          {branch.district}
                        </Badge>
                        <Badge
                          className={cn(
                            "rounded-full text-[11px] font-bold",
                            branch.isActive
                              ? "bg-success/15 text-success"
                              : "bg-destructive/10 text-destructive"
                          )}
                        >
                          {branch.isActive ? "Activa" : "Inactiva"}
                        </Badge>
                      </div>
                      <h2 className="mt-2 text-lg font-extrabold text-foreground">
                        {branch.name}
                      </h2>
                    </div>

                    <span className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-semibold tabular-nums text-muted-foreground">
                      /{branch.slug}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-sm text-muted-foreground">
                    <p className="flex items-start gap-2 text-foreground">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{branch.address}</span>
                    </p>
                    <p className="flex items-center gap-2 tabular-nums">
                      <Phone className="size-4 shrink-0 text-primary" />
                      <span>{branch.phone}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Users className="size-3.5 text-primary" />
                        {branch.barberCount}{" "}
                        {branch.barberCount === 1 ? "barbero" : "barberos"}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="size-3.5 text-primary" />
                        Abre {openDays} días/semana
                      </span>
                    </div>
                  </div>

                  {branch.overrides.length > 0 && (
                    <div className="space-y-1.5 rounded-2xl border border-border bg-background p-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-brand-deep">
                        <CalendarDays className="size-3.5" />
                        Fechas especiales / feriados
                      </p>
                      <div className="space-y-1">
                        {branch.overrides.slice(0, 3).map((ov) => (
                          <div
                            key={ov.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate text-foreground">
                              <strong className="tabular-nums">{ov.date}</strong>{" "}
                              · {ov.reason}
                            </span>
                            <span className="shrink-0 font-semibold tabular-nums text-muted-foreground">
                              {ov.isOpen
                                ? `${ov.openTime}-${ov.closeTime}`
                                : "Cerrado"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {canEdit && (
                  <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => mgr.openEditBranch(branch)}
                      className="rounded-full font-semibold"
                    >
                      <Pencil className="size-3.5" />
                      Editar sede
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => mgr.openScheduleModal(branch)}
                      className="rounded-full font-semibold"
                    >
                      <Clock className="size-3.5" />
                      Horarios
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => mgr.openOverridesModal(branch)}
                      className="rounded-full font-semibold"
                    >
                      <CalendarDays className="size-3.5" />
                      Feriados ({branch.overrides.length})
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Modal Crear / Editar Sede */}
      <Dialog
        open={Boolean(mgr.branchForm)}
        onOpenChange={(open) => {
          if (!open) mgr.setBranchForm(null);
        }}
      >
        <DialogContent className="rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              {mgr.branchForm?.mode === "create"
                ? "Agregar nueva sede"
                : "Editar datos de la sede"}
            </DialogTitle>
            <DialogDescription>
              Cualquier cambio en dirección, teléfono o estado se refleja de
              inmediato en la web y reservas.
            </DialogDescription>
          </DialogHeader>

          {mgr.branchForm && (
            <div className="space-y-4 py-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="branch-district">Distrito</FieldLabel>
                  <Input
                    id="branch-district"
                    placeholder="ej. San Juan de Miraflores"
                    value={mgr.branchForm.district}
                    onChange={(e) =>
                      mgr.updateBranchField("district", e.target.value)
                    }
                    className="h-10 rounded-xl"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="branch-slug">
                    Código corto (slug)
                  </FieldLabel>
                  <Input
                    id="branch-slug"
                    placeholder="ej. sjm"
                    disabled={mgr.branchForm.mode === "edit" && !isOwner}
                    value={mgr.branchForm.slug}
                    onChange={(e) =>
                      mgr.updateBranchField("slug", e.target.value)
                    }
                    className="h-10 rounded-xl"
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="branch-name">Nombre comercial</FieldLabel>
                <Input
                  id="branch-name"
                  placeholder="ej. Fresco Barbería - San Juan de Miraflores"
                  value={mgr.branchForm.name}
                  onChange={(e) => mgr.updateBranchField("name", e.target.value)}
                  className="h-10 rounded-xl"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="branch-address">
                  Dirección del local
                </FieldLabel>
                <Input
                  id="branch-address"
                  placeholder="Av. Los Héroes 450"
                  value={mgr.branchForm.address}
                  onChange={(e) =>
                    mgr.updateBranchField("address", e.target.value)
                  }
                  className="h-10 rounded-xl"
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="branch-phone">
                    WhatsApp / Teléfono
                  </FieldLabel>
                  <Input
                    id="branch-phone"
                    placeholder="987654103"
                    value={mgr.branchForm.phone}
                    onChange={(e) =>
                      mgr.updateBranchField("phone", e.target.value)
                    }
                    className="h-10 rounded-xl tabular-nums"
                  />
                </Field>

                {isOwner && (
                  <Field>
                    <FieldLabel>Estado de la sede</FieldLabel>
                    <button
                      type="button"
                      onClick={() =>
                        mgr.updateBranchField(
                          "isActive",
                          !mgr.branchForm?.isActive
                        )
                      }
                      className={cn(
                        "flex h-10 w-full items-center justify-between rounded-xl border px-3 text-sm font-semibold",
                        mgr.branchForm.isActive
                          ? "border-success/40 bg-success/10 text-success"
                          : "border-destructive/30 bg-destructive/10 text-destructive"
                      )}
                    >
                      <span>
                        {mgr.branchForm.isActive
                          ? "Activa (visible en web)"
                          : "Inactiva (oculta)"}
                      </span>
                    </button>
                  </Field>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => mgr.setBranchForm(null)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={mgr.isPending}
              onClick={mgr.submitBranchForm}
              className="rounded-full font-bold"
            >
              {mgr.isPending ? "Guardando..." : "Guardar sede"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Horario Semanal */}
      <Dialog
        open={Boolean(mgr.scheduleTarget)}
        onOpenChange={(open) => {
          if (!open) mgr.setScheduleTarget(null);
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              Horario semanal · {mgr.scheduleTarget?.branchName}
            </DialogTitle>
            <DialogDescription>
              Define apertura, cierre y refrigerio habitual por día.
            </DialogDescription>
          </DialogHeader>

          {mgr.scheduleTarget && (
            <div className="space-y-2.5">
              {mgr.scheduleTarget.days.map((day) => (
                <div
                  key={day.dayOfWeek}
                  className="grid items-center gap-2 rounded-2xl border border-border bg-background p-3 sm:grid-cols-12"
                >
                  <div className="flex items-center justify-between sm:col-span-3">
                    <span className="text-sm font-bold text-foreground">
                      {DAY_NAMES[day.dayOfWeek]}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        mgr.updateScheduleDay(day.dayOfWeek, {
                          isOpen: !day.isOpen,
                        })
                      }
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                        day.isOpen
                          ? "bg-secondary text-brand-deep"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {day.isOpen ? "Abierto" : "Cerrado"}
                    </button>
                  </div>

                  {day.isOpen ? (
                    <div className="grid grid-cols-2 gap-2 sm:col-span-9 sm:grid-cols-4">
                      <div>
                        <span className="block text-[10px] font-semibold text-muted-foreground">
                          Abre
                        </span>
                        <Input
                          type="time"
                          value={day.openTime}
                          onChange={(e) =>
                            mgr.updateScheduleDay(day.dayOfWeek, {
                              openTime: e.target.value,
                            })
                          }
                          className="h-8 rounded-lg text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] font-semibold text-muted-foreground">
                          Cierra
                        </span>
                        <Input
                          type="time"
                          value={day.closeTime}
                          onChange={(e) =>
                            mgr.updateScheduleDay(day.dayOfWeek, {
                              closeTime: e.target.value,
                            })
                          }
                          className="h-8 rounded-lg text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] font-semibold text-muted-foreground">
                          Refrig. ini
                        </span>
                        <Input
                          type="time"
                          value={day.breakStart}
                          onChange={(e) =>
                            mgr.updateScheduleDay(day.dayOfWeek, {
                              breakStart: e.target.value,
                            })
                          }
                          className="h-8 rounded-lg text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] font-semibold text-muted-foreground">
                          Refrig. fin
                        </span>
                        <Input
                          type="time"
                          value={day.breakEnd}
                          onChange={(e) =>
                            mgr.updateScheduleDay(day.dayOfWeek, {
                              breakEnd: e.target.value,
                            })
                          }
                          className="h-8 rounded-lg text-xs tabular-nums"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground sm:col-span-9">
                      Sin atención regular este día.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => mgr.setScheduleTarget(null)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={mgr.isPending}
              onClick={mgr.submitScheduleModal}
              className="rounded-full font-bold"
            >
              {mgr.isPending ? "Guardando..." : "Guardar horarios"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Feriados y Excepciones */}
      <Dialog
        open={Boolean(mgr.overrideTarget)}
        onOpenChange={(open) => {
          if (!open) mgr.setOverrideTarget(null);
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              Feriados y excepciones · {mgr.overrideTarget?.district}
            </DialogTitle>
            <DialogDescription>
              Configura si la sede cierra todo el día o atiende en horario
              especial (ej. 25 de diciembre hasta mediodía).
            </DialogDescription>
          </DialogHeader>

          {mgr.overrideTarget && (
            <div className="space-y-4">
              {mgr.overrideTarget.overrides.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Excepciones configuradas
                  </p>
                  {mgr.overrideTarget.overrides.map((ov) => (
                    <div
                      key={ov.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-foreground">
                          <span className="tabular-nums">{ov.date}</span> ·{" "}
                          {ov.reason}
                        </p>
                        <p className="tabular-nums text-muted-foreground">
                          {ov.isOpen
                            ? `Horario especial: ${ov.openTime} a ${ov.closeTime}`
                            : "Cerrado todo el día"}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={mgr.isPending}
                        onClick={() =>
                          mgr.deleteOverride(mgr.overrideTarget!.id, ov.id)
                        }
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
                <p className="text-xs font-extrabold text-foreground">
                  Agregar o actualizar fecha especial
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="ov-date">Fecha</FieldLabel>
                    <Input
                      id="ov-date"
                      type="date"
                      value={mgr.overrideForm.date}
                      onChange={(e) =>
                        mgr.setOverrideForm((p) => ({
                          ...p,
                          date: e.target.value,
                        }))
                      }
                      className="h-9 rounded-xl tabular-nums"
                    />
                  </Field>

                  <Field>
                    <FieldLabel>Modalidad</FieldLabel>
                    <button
                      type="button"
                      onClick={() =>
                        mgr.setOverrideForm((p) => ({
                          ...p,
                          isOpen: !p.isOpen,
                        }))
                      }
                      className={cn(
                        "h-9 w-full rounded-xl border px-3 text-xs font-bold",
                        mgr.overrideForm.isOpen
                          ? "border-primary bg-secondary text-brand-deep"
                          : "border-warning/40 bg-warning/15 text-foreground"
                      )}
                    >
                      {mgr.overrideForm.isOpen
                        ? "Horario especial (abierto)"
                        : "Cerrado todo el día"}
                    </button>
                  </Field>
                </div>

                {mgr.overrideForm.isOpen && (
                  <div className="grid grid-cols-2 gap-3">
                    <Field>
                      <FieldLabel htmlFor="ov-open">Abre</FieldLabel>
                      <Input
                        id="ov-open"
                        type="time"
                        value={mgr.overrideForm.openTime}
                        onChange={(e) =>
                          mgr.setOverrideForm((p) => ({
                            ...p,
                            openTime: e.target.value,
                          }))
                        }
                        className="h-9 rounded-xl tabular-nums"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="ov-close">Cierra</FieldLabel>
                      <Input
                        id="ov-close"
                        type="time"
                        value={mgr.overrideForm.closeTime}
                        onChange={(e) =>
                          mgr.setOverrideForm((p) => ({
                            ...p,
                            closeTime: e.target.value,
                          }))
                        }
                        className="h-9 rounded-xl tabular-nums"
                      />
                    </Field>
                  </div>
                )}

                <Field>
                  <FieldLabel htmlFor="ov-reason">Motivo</FieldLabel>
                  <Input
                    id="ov-reason"
                    placeholder="ej. Fiestas Patrias - Atención hasta la 1pm"
                    value={mgr.overrideForm.reason}
                    onChange={(e) =>
                      mgr.setOverrideForm((p) => ({
                        ...p,
                        reason: e.target.value,
                      }))
                    }
                    className="h-9 rounded-xl"
                  />
                </Field>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => mgr.setOverrideTarget(null)}
              className="rounded-full"
            >
              Cerrar
            </Button>
            <Button
              type="button"
              disabled={mgr.isPending}
              onClick={mgr.submitOverrideForm}
              className="rounded-full font-bold"
            >
              {mgr.isPending ? "Guardando..." : "Guardar excepción"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
