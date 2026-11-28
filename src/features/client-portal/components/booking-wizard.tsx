"use client";

import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Scissors,
  Sparkles,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  useBookingFlow,
  type BookingBarber,
  type BookingBranch,
  type BookingService,
} from "../hooks/use-booking-flow";

type OverrideNotice = {
  id: string;
  branchId: string;
  date: string;
  isOpen: boolean;
  openTime: string | null;
  closeTime: string | null;
  reason: string;
};

type BookingWizardProps = {
  preferredBranchId: string;
  todayYmd: string;
  branches: BookingBranch[];
  services: BookingService[];
  barbers: BookingBarber[];
  upcomingOverrides: OverrideNotice[];
};

function addDaysYmd(ymd: string, days: number): string {
  const date = new Date(`${ymd}T12:00:00-05:00`);
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function BookingWizard({
  preferredBranchId,
  todayYmd,
  branches,
  services,
  barbers,
  upcomingOverrides,
}: BookingWizardProps) {
  const flow = useBookingFlow({
    preferredBranchId,
    todayYmd,
    branches,
    services,
    barbers,
  });

  const tomorrowYmd = addDaysYmd(todayYmd, 1);
  const branchOverrides = upcomingOverrides.filter(
    (o) => o.branchId === flow.branchId
  );

  if (flow.confirmation) {
    const cleanPhone = flow.confirmation.branchPhone.replace(/\D/g, "");
    const whatsappText = `Hola ${flow.confirmation.branchName}, acabo de reservar mi turno para ${flow.confirmation.serviceName} con ${flow.confirmation.barberName} el ${flow.confirmation.date} a las ${flow.confirmation.startTime}.`;

    return (
      <Card className="mx-auto max-w-2xl rounded-3xl border border-border bg-card shadow-sm ring-0">
        <CardContent className="flex flex-col items-center p-6 text-center sm:p-10">
          <div className="flex size-16 items-center justify-center rounded-full bg-success/15 text-success">
            <CheckCircle2 className="size-9" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-foreground">
            ¡Turno reservado con éxito!
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Recuerda mostrar tu QR de Fresco Barbería al finalizar para sumar
            tus sellos.
          </p>

          <div className="mt-6 grid w-full gap-3 rounded-2xl border border-border bg-background p-4 text-left sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Sede</p>
              <p className="text-sm font-bold text-foreground">
                {flow.confirmation.branchDistrict}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Barbero
              </p>
              <p className="text-sm font-bold text-foreground">
                {flow.confirmation.barberName}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Servicio
              </p>
              <p className="text-sm font-bold text-foreground">
                {flow.confirmation.serviceName} · S/{" "}
                <span className="tabular-nums">{flow.confirmation.price}</span>
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Fecha y hora
              </p>
              <p className="text-sm font-bold tabular-nums text-brand-deep">
                {flow.confirmation.date} · {flow.confirmation.startTime}
              </p>
            </div>
          </div>

          <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
            <a
              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 flex-1 rounded-full font-bold"
              )}
            >
              <MessageCircle className="size-4" />
              Enviar confirmación por WhatsApp
            </a>
            <Link
              href="/mi-cuenta/turnos"
              className={cn(
                buttonVariants({ variant: "secondary", size: "lg" }),
                "h-11 flex-1 rounded-full font-bold"
              )}
            >
              Ver mis turnos
            </Link>
          </div>

          <button
            type="button"
            onClick={flow.resetConfirmation}
            className="mt-4 text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Reservar otro turno
          </button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-8">
        {/* Paso 1: Sede */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="p-5 sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground tabular-nums">
                1
              </span>
              <h2 className="text-base font-extrabold text-foreground">
                Elige la sede
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {branches.map((branch) => {
                const active = branch.id === flow.branchId;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => flow.selectBranch(branch.id)}
                    className={cn(
                      "flex flex-col items-start rounded-2xl border p-4 text-left transition-all",
                      active
                        ? "border-primary bg-secondary/70 ring-2 ring-primary/20"
                        : "border-border bg-background hover:border-primary/40"
                    )}
                  >
                    <span className="flex items-center gap-1.5 text-sm font-extrabold text-foreground">
                      <MapPin className="size-4 text-primary" />
                      {branch.district}
                    </span>
                    <span className="mt-1 text-xs text-muted-foreground">
                      {branch.address}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Paso 2: Servicio */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="p-5 sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground tabular-nums">
                2
              </span>
              <h2 className="text-base font-extrabold text-foreground">
                Selecciona tu servicio
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {services.map((service) => {
                const active = service.id === flow.serviceId;
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => flow.selectService(service.id)}
                    className={cn(
                      "flex flex-col justify-between rounded-2xl border p-4 text-left transition-all",
                      active
                        ? "border-primary bg-secondary/70 ring-2 ring-primary/20"
                        : "border-border bg-background hover:border-primary/40"
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-extrabold text-foreground">
                          {service.name}
                        </span>
                        <span className="shrink-0 text-sm font-extrabold tabular-nums text-brand-deep">
                          S/ {service.price}
                        </span>
                      </div>
                      {service.description && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {service.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold tabular-nums text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5 text-primary" />
                        {service.durationMinutes} min
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-brand-deep">
                        <Sparkles className="size-3.5" />+
                        {service.stampsAwarded}{" "}
                        {service.stampsAwarded === 1 ? "sello" : "sellos"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Paso 3: Barbero */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="p-5 sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground tabular-nums">
                3
              </span>
              <h2 className="text-base font-extrabold text-foreground">
                Elige tu barbero
              </h2>
            </div>

            {flow.branchBarbers.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay barberos disponibles en esta sede por ahora.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {flow.branchBarbers.map((barber) => {
                  const active = barber.id === flow.barberProfileId;
                  return (
                    <button
                      key={barber.id}
                      type="button"
                      onClick={() => flow.selectBarber(barber.id)}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all",
                        active
                          ? "border-primary bg-secondary/70 ring-2 ring-primary/20"
                          : "border-border bg-background hover:border-primary/40"
                      )}
                    >
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-deep text-sm font-extrabold text-brand-deep-foreground">
                        {barber.displayName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-foreground">
                          {barber.displayName}
                        </p>
                        {barber.specialty && (
                          <p className="truncate text-xs text-muted-foreground">
                            {barber.specialty}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Paso 4: Fecha y horario */}
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
          <CardContent className="p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground tabular-nums">
                  4
                </span>
                <h2 className="text-base font-extrabold text-foreground">
                  Fecha y horario disponible
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="date"
                min={todayYmd}
                value={flow.date}
                onChange={(e) => flow.selectDate(e.target.value)}
                className="h-10 w-44 rounded-xl tabular-nums"
              />
              <Button
                type="button"
                variant={flow.date === todayYmd ? "default" : "outline"}
                size="sm"
                className="rounded-full"
                onClick={() => flow.selectDate(todayYmd)}
              >
                Hoy
              </Button>
              <Button
                type="button"
                variant={flow.date === tomorrowYmd ? "default" : "outline"}
                size="sm"
                className="rounded-full"
                onClick={() => flow.selectDate(tomorrowYmd)}
              >
                Mañana
              </Button>
              <Button
                type="button"
                variant={flow.date === "2026-12-25" ? "default" : "outline"}
                size="sm"
                className="rounded-full"
                onClick={() => flow.selectDate("2026-12-25")}
              >
                25 Dic (Navidad)
              </Button>
            </div>

            {branchOverrides.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {branchOverrides.map((ov) => (
                  <Badge
                    key={ov.id}
                    variant="secondary"
                    className="rounded-full px-3 py-1 text-[11px] tabular-nums"
                  >
                    <CalendarDays className="mr-1 size-3" />
                    {ov.date}: {ov.reason}
                  </Badge>
                ))}
              </div>
            )}

            <div className="mt-4">
              {flow.isLoadingSlots ? (
                <p className="text-sm text-muted-foreground">
                  Consultando horarios reales...
                </p>
              ) : flow.slotsError ? (
                <div className="flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive">
                  <AlertCircle className="size-4 shrink-0" />
                  {flow.slotsError}
                </div>
              ) : flow.availability && !flow.availability.isOpen ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-warning/40 bg-warning/15 p-4 text-sm text-foreground">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning-foreground" />
                  <div>
                    <p className="font-bold">Sin atención en esta fecha</p>
                    <p className="text-xs text-muted-foreground">
                      {flow.availability.notice}
                    </p>
                  </div>
                </div>
              ) : flow.availability && flow.availability.slots.length === 0 ? (
                <div className="rounded-2xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
                  Ya no quedan bloques libres para este barbero en esa fecha.
                  Prueba con otro día u otro barbero.
                </div>
              ) : (
                <div className="space-y-3">
                  {flow.availability?.notice && (
                    <div className="flex items-center gap-2 rounded-2xl border border-primary/30 bg-secondary/70 px-3.5 py-2.5 text-xs font-semibold text-brand-deep">
                      <Sparkles className="size-3.5 shrink-0" />
                      Horario especial: {flow.availability.notice} (
                      <span className="tabular-nums">
                        {flow.availability.openTime} -{" "}
                        {flow.availability.closeTime}
                      </span>
                      )
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {flow.availability?.slots.map((slot) => {
                      const active = flow.selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => flow.setSelectedSlot(slot)}
                          className={cn(
                            "rounded-xl border px-3 py-2.5 text-sm font-bold tabular-nums transition-all",
                            active
                              ? "border-primary bg-primary text-primary-foreground shadow-xs"
                              : "border-border bg-background text-foreground hover:border-primary/50"
                          )}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="booking-notes"
                className="mb-1.5 block text-xs font-semibold text-muted-foreground"
              >
                Indicaciones para tu barbero (opcional)
              </label>
              <Textarea
                id="booking-notes"
                rows={2}
                placeholder="Ej. Mid fade con raya a la izquierda, o tengo código de cumpleaños..."
                className="rounded-xl"
                value={flow.notes}
                onChange={(e) => flow.setNotes(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Resumen flotante de reserva */}
      <div className="lg:col-span-4">
        <Card className="sticky top-20 rounded-3xl border border-border bg-card shadow-sm ring-0">
          <CardContent className="space-y-4 p-5 sm:p-6">
            <h3 className="text-lg font-extrabold text-foreground">
              Resumen de tu turno
            </h3>

            <div className="space-y-3 rounded-2xl border border-border bg-background p-4 text-sm">
              <div className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="size-4 text-primary" />
                  Sede
                </span>
                <span className="text-right font-bold text-foreground">
                  {flow.selectedBranch?.district ?? "—"}
                </span>
              </div>

              <div className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Scissors className="size-4 text-primary" />
                  Servicio
                </span>
                <span className="text-right font-bold text-foreground">
                  {flow.selectedService?.name ?? "—"}
                </span>
              </div>

              <div className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <User className="size-4 text-primary" />
                  Barbero
                </span>
                <span className="text-right font-bold text-foreground">
                  {flow.selectedBarber?.displayName ?? "—"}
                </span>
              </div>

              <div className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <CalendarDays className="size-4 text-primary" />
                  Fecha y hora
                </span>
                <span className="text-right font-bold tabular-nums text-brand-deep">
                  {flow.date} · {flow.selectedSlot || "Elige hora"}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-semibold text-muted-foreground">
                Total referencial
              </span>
              <span className="text-xl font-extrabold tabular-nums text-foreground">
                S/ {flow.selectedService?.price ?? "0.00"}
              </span>
            </div>

            <Button
              type="button"
              disabled={!flow.selectedSlot || flow.isSubmitting}
              onClick={flow.submitBooking}
              className="h-11 w-full rounded-full text-sm font-bold"
            >
              {flow.isSubmitting ? "Confirmando..." : "Confirmar turno"}
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              Los descuentos por cuponera, referidos o cumpleaños se aplican al
              escanear tu QR en caja.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
