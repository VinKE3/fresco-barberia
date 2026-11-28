import { z } from "zod";

export const createWalkInSchema = z
  .object({
    branchId: z.uuid("Sede inválida."),
    barberProfileId: z.uuid("Selecciona un barbero."),
    serviceId: z.uuid("Selecciona un servicio."),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida (HH:MM)."),
    walkInName: z
      .string()
      .trim()
      .min(2, "Ingresa el nombre del cliente.")
      .max(120, "Nombre demasiado largo."),
    walkInPhone: z.string().trim().max(24).optional().default(""),
    notes: z.string().trim().max(240).optional().default(""),
    startImmediately: z.boolean().default(true),
  })
  .strict();

export const updateAppointmentStatusSchema = z
  .object({
    appointmentId: z.uuid("Turno inválido."),
    status: z.enum([
      "confirmed",
      "in_progress",
      "completed",
      "cancelled",
      "no_show",
    ]),
    reason: z.string().trim().max(200).optional().default(""),
  })
  .strict();

export type CreateWalkInInput = z.infer<typeof createWalkInSchema>;
export type UpdateAppointmentStatusInput = z.infer<
  typeof updateAppointmentStatusSchema
>;
