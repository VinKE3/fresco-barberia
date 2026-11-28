"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createWalkInAction,
  updateAppointmentStatusAction,
} from "../actions/agenda.actions";

type WalkInFormState = {
  walkInName: string;
  walkInPhone: string;
  barberProfileId: string;
  serviceId: string;
  startTime: string;
  notes: string;
  startImmediately: boolean;
};

export function useAgendaBoard(params: {
  selectedBranchId: string;
  selectedDate: string;
  defaultBarberId: string;
  defaultServiceId: string;
  defaultTimeHm: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInForm, setWalkInForm] = useState<WalkInFormState>({
    walkInName: "",
    walkInPhone: "",
    barberProfileId: params.defaultBarberId,
    serviceId: params.defaultServiceId,
    startTime: params.defaultTimeHm,
    notes: "",
    startImmediately: true,
  });

  function navigateFilters(nextBranchId: string, nextDate: string) {
    const qs = new URLSearchParams({
      branchId: nextBranchId,
      date: nextDate,
    });
    router.push(`/dashboard/agenda?${qs.toString()}`);
  }

  function openWalkInModal() {
    setWalkInForm({
      walkInName: "",
      walkInPhone: "",
      barberProfileId: params.defaultBarberId,
      serviceId: params.defaultServiceId,
      startTime: params.defaultTimeHm,
      notes: "",
      startImmediately: true,
    });
    setWalkInOpen(true);
  }

  function submitWalkIn() {
    startTransition(async () => {
      const res = await createWalkInAction({
        branchId: params.selectedBranchId,
        barberProfileId: walkInForm.barberProfileId,
        serviceId: walkInForm.serviceId,
        date: params.selectedDate,
        startTime: walkInForm.startTime,
        walkInName: walkInForm.walkInName,
        walkInPhone: walkInForm.walkInPhone,
        notes: walkInForm.notes,
        startImmediately: walkInForm.startImmediately,
      });

      if (!res.success) {
        toast.error(res.error ?? "No se pudo registrar el cliente al paso.");
        return;
      }

      toast.success("Cliente al paso agregado a la agenda.");
      setWalkInOpen(false);
      router.refresh();
    });
  }

  function changeStatus(
    appointmentId: string,
    status: "confirmed" | "in_progress" | "completed" | "cancelled" | "no_show"
  ) {
    startTransition(async () => {
      const res = await updateAppointmentStatusAction({
        appointmentId,
        status,
        reason: "",
      });

      if (!res.success) {
        toast.error(res.error ?? "No se pudo actualizar el turno.");
        return;
      }

      toast.success("Estado del turno actualizado.");
      router.refresh();
    });
  }

  return {
    isPending,
    walkInOpen,
    walkInForm,
    setWalkInOpen,
    setWalkInForm,
    navigateFilters,
    openWalkInModal,
    submitWalkIn,
    changeStatus,
  };
}
