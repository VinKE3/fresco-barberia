"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createBranchAction,
  deleteBranchOverrideAction,
  updateBranchAction,
  updateBranchSchedulesAction,
  upsertBranchOverrideAction,
} from "../actions/branch.actions";
import type {
  BranchScheduleItemDto,
  StaffBranchDto,
} from "../services/branch.service";

type BranchFormState = {
  mode: "create" | "edit";
  branchId?: string;
  name: string;
  district: string;
  slug: string;
  slugTouched: boolean;
  address: string;
  phone: string;
  isActive: boolean;
};

type OverrideFormState = {
  date: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  reason: string;
};

function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export function useBranchesManager() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [branchForm, setBranchForm] = useState<BranchFormState | null>(null);
  const [scheduleTarget, setScheduleTarget] = useState<{
    branchId: string;
    branchName: string;
    days: BranchScheduleItemDto[];
  } | null>(null);
  const [overrideTarget, setOverrideTarget] = useState<StaffBranchDto | null>(
    null
  );
  const [overrideForm, setOverrideForm] = useState<OverrideFormState>({
    date: "",
    isOpen: false,
    openTime: "09:00",
    closeTime: "13:00",
    reason: "",
  });

  function openCreateBranch() {
    setBranchForm({
      mode: "create",
      name: "",
      district: "",
      slug: "",
      slugTouched: false,
      address: "",
      phone: "",
      isActive: true,
    });
  }

  function openEditBranch(branch: StaffBranchDto) {
    setBranchForm({
      mode: "edit",
      branchId: branch.id,
      name: branch.name,
      district: branch.district,
      slug: branch.slug,
      slugTouched: true,
      address: branch.address,
      phone: branch.phone,
      isActive: branch.isActive,
    });
  }

  function updateBranchField<K extends keyof BranchFormState>(
    key: K,
    value: BranchFormState[K]
  ) {
    setBranchForm((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [key]: value };
      if (key === "district" && prev.mode === "create" && !prev.slugTouched) {
        next.slug = slugifyText(String(value));
      }
      if (key === "slug") {
        next.slugTouched = true;
      }
      return next;
    });
  }

  function submitBranchForm() {
    if (!branchForm) return;

    startTransition(async () => {
      if (branchForm.mode === "create") {
        const res = await createBranchAction({
          name: branchForm.name,
          district: branchForm.district,
          slug: branchForm.slug,
          address: branchForm.address,
          phone: branchForm.phone,
          isActive: branchForm.isActive,
        });
        if (!res.success) {
          toast.error(res.error ?? "No se pudo crear la sede.");
          return;
        }
        toast.success("Nueva sede creada con horarios e inventario listos.");
      } else if (branchForm.branchId) {
        const res = await updateBranchAction({
          branchId: branchForm.branchId,
          name: branchForm.name,
          district: branchForm.district,
          slug: branchForm.slug,
          address: branchForm.address,
          phone: branchForm.phone,
          isActive: branchForm.isActive,
        });
        if (!res.success) {
          toast.error(res.error ?? "No se pudo actualizar la sede.");
          return;
        }
        toast.success("Datos de la sede actualizados.");
      }

      setBranchForm(null);
      router.refresh();
    });
  }

  function openScheduleModal(branch: StaffBranchDto) {
    setScheduleTarget({
      branchId: branch.id,
      branchName: branch.name,
      days: branch.schedules.map((s) => ({ ...s })),
    });
  }

  function updateScheduleDay(
    dayOfWeek: number,
    patch: Partial<BranchScheduleItemDto>
  ) {
    setScheduleTarget((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d
        ),
      };
    });
  }

  function submitScheduleModal() {
    if (!scheduleTarget) return;

    startTransition(async () => {
      const res = await updateBranchSchedulesAction({
        branchId: scheduleTarget.branchId,
        days: scheduleTarget.days,
      });

      if (!res.success) {
        toast.error(res.error ?? "No se pudo guardar el horario semanal.");
        return;
      }

      toast.success("Horario semanal actualizado.");
      setScheduleTarget(null);
      router.refresh();
    });
  }

  function openOverridesModal(branch: StaffBranchDto) {
    setOverrideTarget(branch);
    setOverrideForm({
      date: "",
      isOpen: false,
      openTime: "09:00",
      closeTime: "13:00",
      reason: "",
    });
  }

  function submitOverrideForm() {
    if (!overrideTarget) return;

    startTransition(async () => {
      const res = await upsertBranchOverrideAction({
        branchId: overrideTarget.id,
        date: overrideForm.date,
        isOpen: overrideForm.isOpen,
        openTime: overrideForm.isOpen ? overrideForm.openTime : "",
        closeTime: overrideForm.isOpen ? overrideForm.closeTime : "",
        reason: overrideForm.reason,
      });

      if (!res.success) {
        toast.error(res.error ?? "No se pudo guardar la excepción.");
        return;
      }

      toast.success("Fecha especial guardada.");
      setOverrideTarget(null);
      router.refresh();
    });
  }

  function deleteOverride(branchId: string, overrideId: string) {
    startTransition(async () => {
      const res = await deleteBranchOverrideAction({ branchId, overrideId });
      if (!res.success) {
        toast.error(res.error ?? "No se pudo eliminar la excepción.");
        return;
      }
      toast.success("Excepción eliminada.");
      setOverrideTarget((prev) =>
        prev
          ? {
              ...prev,
              overrides: prev.overrides.filter((o) => o.id !== overrideId),
            }
          : null
      );
      router.refresh();
    });
  }

  return {
    isPending,
    branchForm,
    scheduleTarget,
    overrideTarget,
    overrideForm,
    setBranchForm,
    setScheduleTarget,
    setOverrideTarget,
    setOverrideForm,
    openCreateBranch,
    openEditBranch,
    updateBranchField,
    submitBranchForm,
    openScheduleModal,
    updateScheduleDay,
    submitScheduleModal,
    openOverridesModal,
    submitOverrideForm,
    deleteOverride,
  };
}
