"use client";

import Link from "next/link";
import {
  CalendarPlus,
  Clock,
  MapPin,
  MessageCircle,
  Scissors,
  User,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useClientAppointments } from "../hooks/use-client-appointments";

export type ClientAppointmentItem = {
  id: string;
  scheduledStart: Date;
  scheduledEnd: Date;
  status: string;
  source: string;
  notes: string | null;
  cancelledReason: string | null;
  branchName: string;
  branchDistrict: string;
  branchAddress: string;
  branchPhone: string;
  barberName: string;
  serviceName: string;
  servicePrice: string;
  serviceDurationMinutes: number;
};

const STATUS_META: Record<
  string,
  { label: string; className: string }
> = {
  confirmed: {
    label: "Confirmado",
    className: "bg-secondary text-brand-deep",
  },
  pending: {
    label: "Pendiente",
    className: "bg-warning/20 text-warning-foreground",
  },
  in_progress: {
    label: "En atención",
    className: "bg-primary text-primary-foreground",
  },
  completed: {
    label: "Atendido",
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

function formatLimaDateTime(date: Date) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(date));
}

export function AppointmentsList({
  items,
}: {
  items: ClientAppointmentItem[];
}) {
  const { cancellingId, isPending, cancelAppointment } =
    useClientAppointments();

  if (items.length === 0) {
    return (
      <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
        <CardContent className="flex flex-col items-center p-8 text-center">
          <Scissors className="size-10 text-primary" />
          <h2 className="mt-3 text-lg font-extrabold text-foreground">
            Aún no tienes turnos registrados
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Reserva tu próximo corte en Villa El Salvador o Villa María del
            Triunfo.
          </p>
          <Link
            href="/mi-cuenta/reservar"
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-5 rounded-full font-bold"
            )}
          >
            <CalendarPlus className="size-4" />
            Reservar turno ahora
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const meta = STATUS_META[item.status] ?? {
          label: item.status,
          className: "bg-muted text-muted-foreground",
        };
        const canCancel =
          item.status === "pending" || item.status === "confirmed";
        const cleanPhone = item.branchPhone.replace(/\D/g, "");
        const formattedWhen = formatLimaDateTime(item.scheduledStart);
        const waMessage = `Hola ${item.branchName}, consulto sobre mi turno de ${item.serviceName} con ${item.barberName} (${formattedWhen}).`;

        return (
          <Card
            key={item.id}
            className="rounded-2xl border border-border bg-card shadow-xs ring-0"
          >
            <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-bold",
                      meta.className
                    )}
                  >
                    {meta.label}
                  </Badge>
                  <span className="text-xs font-semibold tabular-nums text-brand-deep">
                    {formattedWhen}
                  </span>
                </div>

                <h3 className="text-base font-extrabold text-foreground">
                  {item.serviceName}{" "}
                  <span className="font-bold tabular-nums text-brand-deep">
                    · S/ {item.servicePrice}
                  </span>
                </h3>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5 text-primary" />
                    {item.branchDistrict}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <User className="size-3.5 text-primary" />
                    Barbero: {item.barberName}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="size-3.5 text-primary" />
                    {item.serviceDurationMinutes} min
                  </span>
                </div>

                {item.notes && (
                  <p className="text-xs text-muted-foreground">
                    Nota: {item.notes}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(waMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonVariants({ variant: "secondary", size: "sm" }),
                    "rounded-full font-semibold"
                  )}
                >
                  <MessageCircle className="size-3.5" />
                  WhatsApp sede
                </a>

                {canCancel && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={isPending && cancellingId === item.id}
                    onClick={() => cancelAppointment(item.id)}
                    className="rounded-full font-semibold"
                  >
                    <XCircle className="size-3.5" />
                    {isPending && cancellingId === item.id
                      ? "Cancelando..."
                      : "Cancelar"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
