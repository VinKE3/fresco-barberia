"use server";

import { revalidatePath } from "next/cache";
import { guardedAction } from "@/lib/security/action-guard";
import {
  cancelClientAppointmentSchema,
  createClientAppointmentSchema,
} from "../schemas/appointment.schemas";
import {
  cancelClientAppointment,
  createClientAppointment,
} from "../services/availability.service";

export const createAppointmentAction = guardedAction({
  schema: createClientAppointmentSchema,
  allowedRoles: ["client", "owner", "manager", "barber"],
  action: async (data, ctx) => {
    const created = await createClientAppointment(ctx.userId, data);
    revalidatePath("/mi-cuenta");
    revalidatePath("/mi-cuenta/turnos");
    revalidatePath("/mi-cuenta/reservar");
    return created;
  },
});

export const cancelAppointmentAction = guardedAction({
  schema: cancelClientAppointmentSchema,
  allowedRoles: ["client", "owner", "manager", "barber"],
  action: async (data, ctx) => {
    const result = await cancelClientAppointment(
      ctx.userId,
      data.appointmentId,
      data.reason
    );
    revalidatePath("/mi-cuenta");
    revalidatePath("/mi-cuenta/turnos");
    revalidatePath("/mi-cuenta/reservar");
    return result;
  },
});
