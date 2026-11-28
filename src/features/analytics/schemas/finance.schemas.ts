import { z } from "zod";

const moneyStringSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Ingresa un monto válido (ej. 150.00).");

export const createExpenseSchema = z
  .object({
    branchId: z.uuid("Sede inválida."),
    category: z.enum([
      "rent",
      "utilities",
      "internet",
      "marketing",
      "maintenance",
      "salary",
      "other",
    ]),
    description: z
      .string()
      .trim()
      .min(3, "Describe el gasto.")
      .max(180, "Descripción demasiado larga."),
    amount: moneyStringSchema.refine(
      (v) => Number(v) > 0,
      "El monto debe ser mayor a 0."
    ),
    expenseDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Selecciona una fecha válida."),
  })
  .strict();

export const deleteExpenseSchema = z
  .object({
    expenseId: z.uuid("Gasto inválido."),
  })
  .strict();

export const closeCashRegisterSchema = z
  .object({
    branchId: z.uuid("Sede inválida."),
    closureDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de cierre inválida."),
    countedCash: moneyStringSchema,
    notes: z.string().trim().max(240).optional().default(""),
  })
  .strict();

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type CloseCashRegisterInput = z.infer<typeof closeCashRegisterSchema>;
