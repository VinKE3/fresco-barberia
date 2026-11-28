"use server";

import { revalidatePath } from "next/cache";
import { guardedAction } from "@/lib/security/action-guard";
import {
  createWalkInSchema,
  updateAppointmentStatusSchema,
} from "../schemas/agenda.schemas";
import {
  createWalkInAppointment,
  updateStaffAppointmentStatus,
} from "../services/agenda.service";

function revalidateAgendaPaths() {
  revalidatePath("/dashboard/agenda");
  revalidatePath("/dashboard");
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-cuenta/turnos");
}

export const createWalkInAction = guardedAction({
  schema: createWalkInSchema,
  allowedRoles: ["owner", "manager", "barber"],
  action: async (data, ctx) => {
    const created = await createWalkInAppointment(ctx, data);
    revalidateAgendaPaths();
    return created;
  },
});

export const updateAppointmentStatusAction = guardedAction({
  schema: updateAppointmentStatusSchema,
  allowedRoles: ["owner", "manager", "barber"],
  action: async (data, ctx) => {
    const updated = await updateStaffAppointmentStatus(ctx, data);
    revalidateAgendaPaths();
    return updated;
  },
});
