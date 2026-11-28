"use server";

import { revalidatePath } from "next/cache";
import { guardedAction } from "@/lib/security/action-guard";
import {
  createLoyaltyTierSchema,
  createServiceSchema,
  createStaffBarberSchema,
  updateBarberConfigSchema,
  updateLoyaltyTierSchema,
  updatePromoSettingsSchema,
  updateServiceSchema,
} from "../schemas/management.schemas";
import {
  createLoyaltyTier,
  createService,
  createStaffBarber,
  updateBarberConfig,
  updateLoyaltyTier,
  updatePromoSettings,
  updateService,
} from "../services/management.service";

function revalidateAllManagementPaths() {
  revalidatePath("/dashboard/configuracion");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/agenda");
  revalidatePath("/dashboard/caja");
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-cuenta/reservar");
  revalidatePath("/mi-cuenta/referidos");
  revalidatePath("/");
}

export const updatePromoSettingsAction = guardedAction({
  schema: updatePromoSettingsSchema,
  allowedRoles: ["owner"],
  action: async (data) => {
    const res = await updatePromoSettings(data);
    revalidateAllManagementPaths();
    return res;
  },
});

export const createLoyaltyTierAction = guardedAction({
  schema: createLoyaltyTierSchema,
  allowedRoles: ["owner"],
  action: async (data) => {
    const res = await createLoyaltyTier(data);
    revalidateAllManagementPaths();
    return res;
  },
});

export const updateLoyaltyTierAction = guardedAction({
  schema: updateLoyaltyTierSchema,
  allowedRoles: ["owner"],
  action: async (data) => {
    const res = await updateLoyaltyTier(data);
    revalidateAllManagementPaths();
    return res;
  },
});

export const createServiceAction = guardedAction({
  schema: createServiceSchema,
  allowedRoles: ["owner"],
  action: async (data) => {
    const res = await createService(data);
    revalidateAllManagementPaths();
    return res;
  },
});

export const updateServiceAction = guardedAction({
  schema: updateServiceSchema,
  allowedRoles: ["owner"],
  action: async (data) => {
    const res = await updateService(data);
    revalidateAllManagementPaths();
    return res;
  },
});

export const createStaffBarberAction = guardedAction({
  schema: createStaffBarberSchema,
  allowedRoles: ["owner"],
  action: async (data) => {
    const res = await createStaffBarber(data);
    revalidateAllManagementPaths();
    return res;
  },
});

export const updateBarberConfigAction = guardedAction({
  schema: updateBarberConfigSchema,
  allowedRoles: ["owner"],
  action: async (data) => {
    const res = await updateBarberConfig(data);
    revalidateAllManagementPaths();
    return res;
  },
});
