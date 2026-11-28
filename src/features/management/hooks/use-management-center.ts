"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createLoyaltyTierAction,
  createServiceAction,
  createStaffBarberAction,
  updateBarberConfigAction,
  updateLoyaltyTierAction,
  updatePromoSettingsAction,
  updateServiceAction,
} from "../actions/management.actions";

export type PromoFormState = {
  birthdayDiscountPercent: number;
  birthdayMaxUsesPerYear: number;
  referralRewardType: "percentage_discount" | "fixed_discount";
  referralRewardValue: string;
  allowStackingPromos: boolean;
  stampsCycleMax: number;
};

export type LoyaltyTierDto = {
  id: string;
  name: string;
  stampsRequired: number;
  rewardType:
    | "percentage_discount"
    | "fixed_discount"
    | "free_service"
    | "free_product";
  rewardValue: string;
  description: string;
  isActive: boolean;
};

export type ServiceDto = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string;
  price: string;
  durationMinutes: number;
  stampsAwarded: number;
  isActive: boolean;
};

export type BarberConfigDto = {
  id: string;
  primaryBranchId: string;
  displayName: string;
  specialty: string | null;
  commissionType: "none" | "percentage" | "fixed";
  serviceCommissionValue: string;
  productCommissionRate: string;
  isAcceptingBookings: boolean;
  fullName: string;
  email: string;
  whatsapp: string;
  role: string;
  branchDistrict: string;
};

type TierModalState = {
  mode: "create" | "edit";
  tierId?: string;
  name: string;
  stampsRequired: number;
  rewardType:
    | "percentage_discount"
    | "fixed_discount"
    | "free_service"
    | "free_product";
  rewardValue: string;
  description: string;
  isActive: boolean;
};

type ServiceModalState = {
  mode: "create" | "edit";
  serviceId?: string;
  name: string;
  slug: string;
  slugTouched: boolean;
  description: string;
  category: string;
  price: string;
  durationMinutes: number;
  stampsAwarded: number;
  isActive: boolean;
};

type NewStaffModalState = {
  fullName: string;
  username: string;
  email: string;
  whatsapp: string;
  password: string;
  role: "manager" | "barber";
  primaryBranchId: string;
  displayName: string;
  specialty: string;
  commissionType: "none" | "percentage" | "fixed";
  serviceCommissionValue: string;
  productCommissionRate: string;
};

type EditBarberModalState = {
  barberProfileId: string;
  primaryBranchId: string;
  displayName: string;
  specialty: string;
  commissionType: "none" | "percentage" | "fixed";
  serviceCommissionValue: string;
  productCommissionRate: string;
  isAcceptingBookings: boolean;
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export function useManagementCenter(params: {
  initialPromo: PromoFormState;
  defaultBranchId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<"loyalty" | "services" | "team">(
    "loyalty"
  );

  const [promoForm, setPromoForm] = useState<PromoFormState>(
    params.initialPromo
  );
  const [tierModal, setTierModal] = useState<TierModalState | null>(null);
  const [serviceModal, setServiceModal] = useState<ServiceModalState | null>(
    null
  );
  const [newStaffModal, setNewStaffModal] =
    useState<NewStaffModalState | null>(null);
  const [editBarberModal, setEditBarberModal] =
    useState<EditBarberModalState | null>(null);

  function savePromoSettings() {
    startTransition(async () => {
      const res = await updatePromoSettingsAction(promoForm);
      if (!res.success) {
        toast.error(res.error ?? "No se pudieron guardar las reglas.");
        return;
      }
      toast.success("Reglas de cumpleaños y referidos actualizadas.");
      router.refresh();
    });
  }

  function openCreateTier() {
    setTierModal({
      mode: "create",
      name: "",
      stampsRequired: 12,
      rewardType: "percentage_discount",
      rewardValue: "30.00",
      description: "",
      isActive: true,
    });
  }

  function openEditTier(t: LoyaltyTierDto) {
    setTierModal({
      mode: "edit",
      tierId: t.id,
      name: t.name,
      stampsRequired: t.stampsRequired,
      rewardType: t.rewardType,
      rewardValue: t.rewardValue,
      description: t.description,
      isActive: t.isActive,
    });
  }

  function saveTierModal() {
    if (!tierModal) return;

    startTransition(async () => {
      if (tierModal.mode === "create") {
        const res = await createLoyaltyTierAction({
          name: tierModal.name,
          stampsRequired: tierModal.stampsRequired,
          rewardType: tierModal.rewardType,
          rewardValue: tierModal.rewardValue,
          description: tierModal.description,
          isActive: tierModal.isActive,
        });
        if (!res.success) {
          toast.error(res.error ?? "No se pudo crear el premio.");
          return;
        }
        toast.success("Nivel de cuponera creado.");
      } else if (tierModal.tierId) {
        const res = await updateLoyaltyTierAction({
          tierId: tierModal.tierId,
          name: tierModal.name,
          stampsRequired: tierModal.stampsRequired,
          rewardType: tierModal.rewardType,
          rewardValue: tierModal.rewardValue,
          description: tierModal.description,
          isActive: tierModal.isActive,
        });
        if (!res.success) {
          toast.error(res.error ?? "No se pudo actualizar el premio.");
          return;
        }
        toast.success("Nivel de cuponera actualizado.");
      }

      setTierModal(null);
      router.refresh();
    });
  }

  function openCreateService() {
    setServiceModal({
      mode: "create",
      name: "",
      slug: "",
      slugTouched: false,
      description: "",
      category: "corte",
      price: "30.00",
      durationMinutes: 40,
      stampsAwarded: 1,
      isActive: true,
    });
  }

  function openEditService(s: ServiceDto) {
    setServiceModal({
      mode: "edit",
      serviceId: s.id,
      name: s.name,
      slug: s.slug,
      slugTouched: true,
      description: s.description ?? "",
      category: s.category,
      price: s.price,
      durationMinutes: s.durationMinutes,
      stampsAwarded: s.stampsAwarded,
      isActive: s.isActive,
    });
  }

  function updateServiceField<K extends keyof ServiceModalState>(
    key: K,
    value: ServiceModalState[K]
  ) {
    setServiceModal((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [key]: value };
      if (key === "name" && prev.mode === "create" && !prev.slugTouched) {
        next.slug = slugify(String(value));
      }
      if (key === "slug") next.slugTouched = true;
      return next;
    });
  }

  function saveServiceModal() {
    if (!serviceModal) return;

    startTransition(async () => {
      if (serviceModal.mode === "create") {
        const res = await createServiceAction({
          name: serviceModal.name,
          slug: serviceModal.slug,
          description: serviceModal.description,
          category: serviceModal.category,
          price: serviceModal.price,
          durationMinutes: serviceModal.durationMinutes,
          stampsAwarded: serviceModal.stampsAwarded,
          isActive: serviceModal.isActive,
        });
        if (!res.success) {
          toast.error(res.error ?? "No se pudo crear el servicio.");
          return;
        }
        toast.success("Servicio agregado al catálogo.");
      } else if (serviceModal.serviceId) {
        const res = await updateServiceAction({
          serviceId: serviceModal.serviceId,
          name: serviceModal.name,
          slug: serviceModal.slug,
          description: serviceModal.description,
          category: serviceModal.category,
          price: serviceModal.price,
          durationMinutes: serviceModal.durationMinutes,
          stampsAwarded: serviceModal.stampsAwarded,
          isActive: serviceModal.isActive,
        });
        if (!res.success) {
          toast.error(res.error ?? "No se pudo actualizar el servicio.");
          return;
        }
        toast.success("Servicio actualizado.");
      }

      setServiceModal(null);
      router.refresh();
    });
  }

  function openNewStaffModal() {
    setNewStaffModal({
      fullName: "",
      username: "",
      email: "",
      whatsapp: "",
      password: "",
      role: "barber",
      primaryBranchId: params.defaultBranchId,
      displayName: "",
      specialty: "",
      commissionType: "none",
      serviceCommissionValue: "0.00",
      productCommissionRate: "0.00",
    });
  }

  function saveNewStaffModal() {
    if (!newStaffModal) return;

    startTransition(async () => {
      const res = await createStaffBarberAction(newStaffModal);
      if (!res.success) {
        toast.error(res.error ?? "No se pudo registrar al barbero.");
        return;
      }
      toast.success("Barbero / encargado creado con agenda lista.");
      setNewStaffModal(null);
      router.refresh();
    });
  }

  function openEditBarberModal(b: BarberConfigDto) {
    setEditBarberModal({
      barberProfileId: b.id,
      primaryBranchId: b.primaryBranchId,
      displayName: b.displayName,
      specialty: b.specialty ?? "",
      commissionType: b.commissionType,
      serviceCommissionValue: b.serviceCommissionValue,
      productCommissionRate: b.productCommissionRate,
      isAcceptingBookings: b.isAcceptingBookings,
    });
  }

  function saveEditBarberModal() {
    if (!editBarberModal) return;

    startTransition(async () => {
      const res = await updateBarberConfigAction(editBarberModal);
      if (!res.success) {
        toast.error(res.error ?? "No se pudo actualizar el barbero.");
        return;
      }
      toast.success("Configuración del barbero actualizada.");
      setEditBarberModal(null);
      router.refresh();
    });
  }

  return {
    isPending,
    activeTab,
    promoForm,
    tierModal,
    serviceModal,
    newStaffModal,
    editBarberModal,
    setActiveTab,
    setPromoForm,
    setTierModal,
    setServiceModal,
    setNewStaffModal,
    setEditBarberModal,
    savePromoSettings,
    openCreateTier,
    openEditTier,
    saveTierModal,
    openCreateService,
    openEditService,
    updateServiceField,
    saveServiceModal,
    openNewStaffModal,
    saveNewStaffModal,
    openEditBarberModal,
    saveEditBarberModal,
  };
}
