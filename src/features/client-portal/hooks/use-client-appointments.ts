"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cancelAppointmentAction } from "@/features/appointments/actions/appointment.actions";

export function useClientAppointments() {
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function cancelAppointment(appointmentId: string) {
    setCancellingId(appointmentId);
    startTransition(async () => {
      const res = await cancelAppointmentAction({
        appointmentId,
        reason: "Cancelado por el cliente desde el portal web",
      });

      setCancellingId(null);

      if (!res.success) {
        toast.error(res.error ?? "No se pudo cancelar el turno.");
        return;
      }

      toast.success("Turno cancelado correctamente.");
    });
  }

  return {
    cancellingId,
    isPending,
    cancelAppointment,
  };
}
