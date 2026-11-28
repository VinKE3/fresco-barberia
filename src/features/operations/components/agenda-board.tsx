"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  Footprints,
  Globe,
  MapPin,
  Play,
  Plus,
  Receipt,
  Scissors,
  User,
  UserX,
  XCircle,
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
import { cn } from "@/lib/utils";
import { useAgendaBoard } from "../hooks/use-agenda-board";

type AgendaBranch = {
  id: string;
  name: string;
  district: string;
};

type AgendaBarber = {
  id: string;
  displayName: string;
  specialty: string | null;
};

type AgendaService = {
  id: string;
  name: string;
  price: string;
  durationMinutes: number;
};

type AgendaAppointment = {
  id: string;
  scheduledStart: Date;
  scheduledEnd: Date;
  status: string;
  source: string;
  notes: string | null;
  walkInName: string | null;
  walkInPhone: string | null;
  clientId: string | null;
  clientName: string | null;
  clientWhatsapp: string | null;
  clientStamps: number | null;
  clientNoShows: number | null;
  barberId: string;
  barberName: string;
  serviceName: string;
  servicePrice: string;
  serviceDuration: number;
};

type AgendaBoardProps = {
  branches: AgendaBranch[];
  selectedBranchId: string;
  selectedDate: string;
  todayYmd: string;
  currentTimeHm: string;
  barbers: AgendaBarber[];
  services: AgendaService[];
  appointments: AgendaAppointment[];
};

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pending: {
    label: "Pendiente",
    className: "bg-warning/20 text-warning-foreground",
  },
  confirmed: {
    label: "Confirmado",
    className: "bg-secondary text-brand-deep",
  },
  in_progress: {
    label: "En silla",
    className: "bg-primary text-primary-foreground",
  },
  completed: {
    label: "Cobrado",
    className: "bg-success/15 text-success",
  },
  cancelled: {
    label: "Cancelado",
    className: "bg-destructive/10 text-destructive",
  },
  no_show: {
    label: "No asistió",
    className: "bg-destructive/10 text-destructive",
  },
};

function formatTimeHm(date: Date) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(date));
}

function addDaysYmd(ymd: string, days: number): string {
  const d = new Date(`${ymd}T12:00:00-05:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function AgendaBoard(props: AgendaBoardProps) {
  const board = useAgendaBoard({
    selectedBranchId: props.selectedBranchId,
    selectedDate: props.selectedDate,
    defaultBarberId: props.barbers[0]?.id ?? "",
    defaultServiceId: props.services[0]?.id ?? "",
    defaultTimeHm: props.currentTimeHm,
  });

  const tomorrowYmd = addDaysYmd(props.todayYmd, 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Agenda diaria y Walk-ins
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Controla las citas web y registra clientes al paso en segundos.
          </p>
        </div>

        <Button
          type="button"
          onClick={board.openWalkInModal}
          disabled={props.barbers.length === 0}
          className="h-10 rounded-full px-5 font-bold"
        >
          <Plus className="size-4" />
          Cliente al paso (Walk-in)
        </Button>
      </div>

      {/* Filtros de Sede y Fecha */}
      <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
        <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            {props.branches.map((branch) => {
              const active = branch.id === props.selectedBranchId;
              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() =>
                    board.navigateFilters(branch.id, props.selectedDate)
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:border-primary/50"
                  )}
                >
                  <MapPin className="size-3.5" />
                  {branch.district}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              value={props.selectedDate}
              onChange={(e) =>
                board.navigateFilters(props.selectedBranchId, e.target.value)
              }
              className="h-9 w-40 rounded-xl text-xs tabular-nums"
            />
            <Button
              type="button"
              size="sm"
              variant={props.selectedDate === props.todayYmd ? "secondary" : "outline"}
              className="rounded-full text-xs font-bold"
              onClick={() =>
                board.navigateFilters(props.selectedBranchId, props.todayYmd)
              }
            >
              Hoy
            </Button>
            <Button
              type="button"
              size="sm"
              variant={props.selectedDate === tomorrowYmd ? "secondary" : "outline"}
              className="rounded-full text-xs font-bold"
              onClick={() =>
                board.navigateFilters(props.selectedBranchId, tomorrowYmd)
              }
            >
              Mañana
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Lista de turnos */}
      {props.appointments.length === 0 ? (
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="flex flex-col items-center p-10 text-center">
            <Scissors className="size-10 text-primary" />
            <h2 className="mt-3 text-lg font-extrabold text-foreground">
              Sin turnos programados para esta fecha
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Puedes agregar clientes que llegan directo con el botón{" "}
              <strong>Cliente al paso</strong>.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {props.appointments.map((appt) => {
            const badge = STATUS_BADGE[appt.status] ?? {
              label: appt.status,
              className: "bg-muted text-muted-foreground",
            };
            const isWalkIn = appt.source === "walk_in";
            const displayClient =
              appt.clientName ?? appt.walkInName ?? "Cliente sin nombre";
            const displayPhone = appt.clientWhatsapp ?? appt.walkInPhone;
            const canStart =
              appt.status === "pending" || appt.status === "confirmed";
            const canCheckout =
              appt.status !== "completed" &&
              appt.status !== "cancelled" &&
              appt.status !== "no_show";

            return (
              <Card
                key={appt.id}
                className="rounded-2xl border border-border bg-card shadow-xs ring-0"
              >
                <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-0.5 text-xs font-extrabold tabular-nums text-brand-deep">
                        <Clock className="size-3.5 text-primary" />
                        {formatTimeHm(appt.scheduledStart)} –{" "}
                        {formatTimeHm(appt.scheduledEnd)}
                      </span>
                      <Badge
                        className={cn(
                          "rounded-full text-[11px] font-bold",
                          badge.className
                        )}
                      >
                        {badge.label}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="rounded-full text-[11px] font-semibold"
                      >
                        {isWalkIn ? (
                          <>
                            <Footprints className="mr-1 size-3 text-primary" />
                            Al paso
                          </>
                        ) : (
                          <>
                            <Globe className="mr-1 size-3 text-primary" />
                            Web
                          </>
                        )}
                      </Badge>
                      {appt.clientNoShows !== null && appt.clientNoShows >= 2 && (
                        <Badge className="rounded-full bg-warning/20 text-[11px] font-bold tabular-nums text-warning-foreground">
                          <AlertTriangle className="mr-1 size-3" />
                          {appt.clientNoShows} inasistencias
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-baseline gap-2">
                      <h3 className="text-base font-extrabold text-foreground">
                        {displayClient}
                      </h3>
                      {displayPhone && (
                        <span className="text-xs font-medium tabular-nums text-muted-foreground">
                          {displayPhone}
                        </span>
                      )}
                      {appt.clientStamps !== null && (
                        <span className="text-xs font-bold tabular-nums text-brand-deep">
                          · {appt.clientStamps} sellos
                        </span>
                      )}
                    </div>

                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {appt.serviceName} (S/{" "}
                        <span className="tabular-nums">{appt.servicePrice}</span>)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <User className="size-3.5 text-primary" />
                        Barbero: {appt.barberName}
                      </span>
                    </p>

                    {appt.notes && (
                      <p className="text-xs text-muted-foreground">
                        Nota: {appt.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canStart && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={board.isPending}
                        onClick={() =>
                          board.changeStatus(appt.id, "in_progress")
                        }
                        className="rounded-full font-semibold"
                      >
                        <Play className="size-3.5" />
                        Iniciar
                      </Button>
                    )}

                    {canCheckout && (
                      <Link
                        href={`/dashboard/caja?branchId=${props.selectedBranchId}&appointmentId=${appt.id}`}
                        className={cn(
                          buttonVariants({ size: "sm" }),
                          "rounded-full font-bold"
                        )}
                      >
                        <Receipt className="size-3.5" />
                        Cobrar en Caja
                      </Link>
                    )}

                    {canStart && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={board.isPending}
                          onClick={() => board.changeStatus(appt.id, "no_show")}
                          className="rounded-full text-xs font-semibold"
                        >
                          <UserX className="size-3.5" />
                          No vino
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={board.isPending}
                          onClick={() =>
                            board.changeStatus(appt.id, "cancelled")
                          }
                          className="rounded-full text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <XCircle className="size-3.5" />
                          Cancelar
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Walk-In */}
      <Dialog open={board.walkInOpen} onOpenChange={board.setWalkInOpen}>
        <DialogContent className="rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              Registrar cliente al paso (Walk-in)
            </DialogTitle>
            <DialogDescription>
              Bloquea el horario en la agenda al instante para atender sin cita
              previa.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="wi-name">Nombre del cliente</FieldLabel>
                <Input
                  id="wi-name"
                  placeholder="ej. Rodrigo Pérez"
                  value={board.walkInForm.walkInName}
                  onChange={(e) =>
                    board.setWalkInForm((p) => ({
                      ...p,
                      walkInName: e.target.value,
                    }))
                  }
                  className="h-10 rounded-xl"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="wi-phone">
                  WhatsApp (opcional)
                </FieldLabel>
                <Input
                  id="wi-phone"
                  placeholder="987654321"
                  value={board.walkInForm.walkInPhone}
                  onChange={(e) =>
                    board.setWalkInForm((p) => ({
                      ...p,
                      walkInPhone: e.target.value,
                    }))
                  }
                  className="h-10 rounded-xl tabular-nums"
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="wi-barber">Barbero</FieldLabel>
                <select
                  id="wi-barber"
                  value={board.walkInForm.barberProfileId}
                  onChange={(e) =>
                    board.setWalkInForm((p) => ({
                      ...p,
                      barberProfileId: e.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {props.barbers.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.displayName}
                    </option>
                  ))}
                </select>
              </Field>

              <Field>
                <FieldLabel htmlFor="wi-time">Hora de inicio</FieldLabel>
                <Input
                  id="wi-time"
                  type="time"
                  value={board.walkInForm.startTime}
                  onChange={(e) =>
                    board.setWalkInForm((p) => ({
                      ...p,
                      startTime: e.target.value,
                    }))
                  }
                  className="h-10 rounded-xl tabular-nums"
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="wi-service">Servicio</FieldLabel>
              <select
                id="wi-service"
                value={board.walkInForm.serviceId}
                onChange={(e) =>
                  board.setWalkInForm((p) => ({
                    ...p,
                    serviceId: e.target.value,
                  }))
                }
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {props.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — S/ {s.price} ({s.durationMinutes} min)
                  </option>
                ))}
              </select>
            </Field>

            <button
              type="button"
              onClick={() =>
                board.setWalkInForm((p) => ({
                  ...p,
                  startImmediately: !p.startImmediately,
                }))
              }
              className={cn(
                "flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-xs font-bold",
                board.walkInForm.startImmediately
                  ? "border-primary bg-secondary text-brand-deep"
                  : "border-border bg-background text-muted-foreground"
              )}
            >
              <span>Pasa directo a silla ahora mismo (&ldquo;En silla&rdquo;)</span>
              <span>{board.walkInForm.startImmediately ? "Sí" : "No"}</span>
            </button>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => board.setWalkInOpen(false)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={board.isPending}
              onClick={board.submitWalkIn}
              className="rounded-full font-bold"
            >
              {board.isPending ? "Guardando..." : "Registrar turno"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
