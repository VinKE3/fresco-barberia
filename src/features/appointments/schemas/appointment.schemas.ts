import { z } from "zod";

export const availabilityQuerySchema = z
  .object({
    branchId: z.uuid("Sede inválida."),
    barberProfileId: z.uuid("Barbero inválido."),
    serviceId: z.uuid("Servicio inválido."),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha inválido (YYYY-MM-DD)."),
  })
  .strict();

export const createClientAppointmentSchema = z
  .object({
    branchId: z.uuid("Selecciona una sede válida."),
    barberProfileId: z.uuid("Selecciona un barbero válido."),
    serviceId: z.uuid("Selecciona un servicio válido."),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Selecciona una fecha válida."),
    startTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Selecciona un horario válido."),
    notes: z.string().trim().max(240).optional().default(""),
  })
  .strict();

export const cancelClientAppointmentSchema = z
  .object({
    appointmentId: z.uuid("Turno inválido."),
    reason: z
      .string()
      .trim()
      .max(200)
      .optional()
      .default("Cancelado por el cliente"),
  })
  .strict();

export type AvailabilityQueryInput = z.infer<typeof availabilityQuerySchema>;
export type CreateClientAppointmentInput = z.infer<
  typeof createClientAppointmentSchema
>;
export type CancelClientAppointmentInput = z.infer<
  typeof cancelClientAppointmentSchema
>;
