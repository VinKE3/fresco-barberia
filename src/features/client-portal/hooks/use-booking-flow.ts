"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { createAppointmentAction } from "@/features/appointments/actions/appointment.actions";
import type { AvailabilityResult } from "@/features/appointments/services/availability.service";

export type BookingBranch = {
  id: string;
  name: string;
  district: string;
  address: string;
  phone: string;
  slug: string;
};

export type BookingService = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: string;
  durationMinutes: number;
  stampsAwarded: number;
};

export type BookingBarber = {
  id: string;
  primaryBranchId: string;
  displayName: string;
  specialty: string | null;
};

export type BookingConfirmation = {
  appointmentId: string;
  branchName: string;
  branchDistrict: string;
  branchPhone: string;
  barberName: string;
  serviceName: string;
  price: string;
  date: string;
  startTime: string;
};

export function useBookingFlow(params: {
  preferredBranchId: string;
  todayYmd: string;
  branches: BookingBranch[];
  services: BookingService[];
  barbers: BookingBarber[];
}) {
  const [branchId, setBranchId] = useState(
    params.preferredBranchId || params.branches[0]?.id || ""
  );
  const [serviceId, setServiceId] = useState(params.services[0]?.id ?? "");

  const branchBarbers = useMemo(
    () => params.barbers.filter((b) => b.primaryBranchId === branchId),
    [params.barbers, branchId]
  );

  const [barberProfileId, setBarberProfileId] = useState(
    () =>
      params.barbers.find(
        (b) =>
          b.primaryBranchId ===
          (params.preferredBranchId || params.branches[0]?.id)
      )?.id ?? ""
  );

  const [date, setDate] = useState(params.todayYmd);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const [fetchState, setFetchState] = useState<{
    key: string;
    data: AvailabilityResult | null;
    error: string | null;
  }>({ key: "", data: null, error: null });
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(
    null
  );
  const [isSubmitting, startTransition] = useTransition();

  const canFetch = Boolean(branchId && barberProfileId && serviceId && date);
  const queryKey = canFetch
    ? `${branchId}|${barberProfileId}|${serviceId}|${date}|${refreshTick}`
    : "";

  const isLoadingSlots = Boolean(queryKey) && fetchState.key !== queryKey;
  const availability =
    queryKey && fetchState.key === queryKey ? fetchState.data : null;
  const slotsError =
    queryKey && fetchState.key === queryKey ? fetchState.error : null;

  function selectBranch(nextBranchId: string) {
    setBranchId(nextBranchId);
    setSelectedSlot("");
    setConfirmation(null);
    const firstBarber = params.barbers.find(
      (b) => b.primaryBranchId === nextBranchId
    );
    setBarberProfileId(firstBarber?.id ?? "");
  }

  function selectService(nextServiceId: string) {
    setServiceId(nextServiceId);
    setSelectedSlot("");
    setConfirmation(null);
  }

  function selectBarber(nextBarberId: string) {
    setBarberProfileId(nextBarberId);
    setSelectedSlot("");
    setConfirmation(null);
  }

  function selectDate(nextDate: string) {
    setDate(nextDate);
    setSelectedSlot("");
    setConfirmation(null);
  }

  useEffect(() => {
    if (!queryKey) return;

    const controller = new AbortController();
    const qs = new URLSearchParams({
      branchId,
      barberProfileId,
      serviceId,
      date,
    });

    fetch(`/api/public/availability?${qs.toString()}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error ?? "No se pudo consultar horarios.");
        }
        setFetchState({
          key: queryKey,
          data: json.data as AvailabilityResult,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        const msg =
          err instanceof Error ? err.message : "Error cargando horarios.";
        setFetchState({
          key: queryKey,
          data: null,
          error: msg,
        });
      });

    return () => controller.abort();
  }, [queryKey, branchId, barberProfileId, serviceId, date]);

  function submitBooking() {
    if (!selectedSlot) {
      toast.error("Elige un horario disponible primero.");
      return;
    }

    startTransition(async () => {
      const res = await createAppointmentAction({
        branchId,
        barberProfileId,
        serviceId,
        date,
        startTime: selectedSlot,
        notes,
      });

      if (!res.success || !res.data) {
        toast.error(res.error ?? "No se pudo confirmar tu turno.");
        return;
      }

      setConfirmation(res.data);
      setSelectedSlot("");
      setNotes("");
      setRefreshTick((t) => t + 1);
      toast.success("¡Turno confirmado! Te esperamos en Fresco Barbería.");
    });
  }

  function resetConfirmation() {
    setConfirmation(null);
  }

  const selectedBranch = params.branches.find((b) => b.id === branchId) ?? null;
  const selectedService =
    params.services.find((s) => s.id === serviceId) ?? null;
  const selectedBarber =
    branchBarbers.find((b) => b.id === barberProfileId) ?? null;

  return {
    branchId,
    serviceId,
    barberProfileId,
    branchBarbers,
    date,
    selectedSlot,
    notes,
    availability,
    isLoadingSlots,
    slotsError,
    isSubmitting,
    confirmation,
    selectedBranch,
    selectedService,
    selectedBarber,
    selectBranch,
    selectService,
    selectBarber,
    selectDate,
    setSelectedSlot,
    setNotes,
    submitBooking,
    resetConfirmation,
  };
}
