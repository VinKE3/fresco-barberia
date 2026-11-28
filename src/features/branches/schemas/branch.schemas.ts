import { z } from "zod";

const timeRegex = /^\d{2}:\d{2}$/;
const optionalTimeSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || timeRegex.test(val),
    "Formato de hora inválido (HH:MM)."
  );

export const createBranchSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Ingresa el nombre de la sede.")
      .max(120, "Nombre demasiado largo."),
    district: z
      .string()
      .trim()
      .min(2, "Ingresa el distrito.")
      .max(120, "Distrito demasiado largo."),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^[a-z0-9-]{2,60}$/,
        "Usa solo minúsculas, números y guiones (ej. sjm o ves-2)."
      ),
    address: z
      .string()
      .trim()
      .min(5, "Ingresa la dirección completa.")
      .max(255, "Dirección demasiado larga."),
    phone: z
      .string()
      .trim()
      .regex(
        /^(\+?51)?\s*\d{7,11}$/,
        "Ingresa un teléfono o WhatsApp válido (ej. 987654321)."
      ),
    isActive: z.boolean(),
  })
  .strict();

export const updateBranchSchema = createBranchSchema
  .extend({
    branchId: z.uuid("Sede inválida."),
  })
  .strict();

export const dayScheduleItemSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    isOpen: z.boolean(),
    openTime: z.string().regex(timeRegex, "Hora de apertura inválida."),
    closeTime: z.string().regex(timeRegex, "Hora de cierre inválida."),
    breakStart: optionalTimeSchema,
    breakEnd: optionalTimeSchema,
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.isOpen && val.openTime >= val.closeTime) {
      ctx.addIssue({
        code: "custom",
        message: "La hora de cierre debe ser mayor a la de apertura.",
        path: ["closeTime"],
      });
    }
    if ((val.breakStart && !val.breakEnd) || (!val.breakStart && val.breakEnd)) {
      ctx.addIssue({
        code: "custom",
        message: "Completa inicio y fin del refrigerio o deja ambos vacíos.",
        path: ["breakEnd"],
      });
    }
    if (val.breakStart && val.breakEnd && val.breakStart >= val.breakEnd) {
      ctx.addIssue({
        code: "custom",
        message: "El fin del refrigerio debe ser posterior al inicio.",
        path: ["breakEnd"],
      });
    }
  });

export const updateBranchSchedulesSchema = z
  .object({
    branchId: z.uuid("Sede inválida."),
    days: z.array(dayScheduleItemSchema).length(7),
  })
  .strict();

export const upsertBranchOverrideSchema = z
  .object({
    branchId: z.uuid("Sede inválida."),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Selecciona una fecha válida."),
    isOpen: z.boolean(),
    openTime: optionalTimeSchema,
    closeTime: optionalTimeSchema,
    reason: z
      .string()
      .trim()
      .min(3, "Indica el motivo (ej. Navidad - Hasta mediodía).")
      .max(180, "Motivo demasiado largo."),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.isOpen) {
      if (!val.openTime || !val.closeTime) {
        ctx.addIssue({
          code: "custom",
          message: "Si abre en fecha especial, indica apertura y cierre.",
          path: ["openTime"],
        });
      } else if (val.openTime >= val.closeTime) {
        ctx.addIssue({
          code: "custom",
          message: "La hora de cierre debe ser mayor a la de apertura.",
          path: ["closeTime"],
        });
      }
    }
  });

export const deleteBranchOverrideSchema = z
  .object({
    branchId: z.uuid("Sede inválida."),
    overrideId: z.uuid("Excepción inválida."),
  })
  .strict();

export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type UpdateBranchInput = z.infer<typeof updateBranchSchema>;
export type UpdateBranchSchedulesInput = z.infer<
  typeof updateBranchSchedulesSchema
>;
export type UpsertBranchOverrideInput = z.infer<
  typeof upsertBranchOverrideSchema
>;
