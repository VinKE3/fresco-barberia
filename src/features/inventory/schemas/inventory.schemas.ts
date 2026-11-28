import { z } from "zod";

const moneyStringSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Ingresa un monto válido (ej. 18.50).");

export const createProductSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(3, "Ingresa un código SKU.")
      .max(48),
    name: z.string().trim().min(2, "Ingresa el nombre del producto.").max(140),
    brand: z.string().trim().max(80),
    category: z.string().trim().min(2, "Ingresa la categoría.").max(80),
    usageType: z.enum(["retail", "internal_use"]),
    unit: z.string().trim().min(1, "Indica la unidad.").max(30),
    costPrice: moneyStringSchema,
    salePrice: moneyStringSchema,
    minStock: z.number().int().min(0).max(500),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.usageType === "retail" && Number(val.salePrice) <= 0) {
      ctx.addIssue({
        code: "custom",
        message: "Un producto de venta debe tener precio de venta mayor a 0.",
        path: ["salePrice"],
      });
    }
  });

export const updateProductSchema = z
  .object({
    productId: z.uuid("Producto inválido."),
    branchId: z.uuid("Sede inválida."),
    sku: z.string().trim().toUpperCase().min(3).max(48),
    name: z.string().trim().min(2).max(140),
    brand: z.string().trim().max(80),
    category: z.string().trim().min(2).max(80),
    usageType: z.enum(["retail", "internal_use"]),
    unit: z.string().trim().min(1).max(30),
    costPrice: moneyStringSchema,
    salePrice: moneyStringSchema,
    minStock: z.number().int().min(0).max(500),
    isActive: z.boolean(),
  })
  .strict();

export const recordMovementSchema = z
  .object({
    branchId: z.uuid("Sede inválida."),
    productId: z.uuid("Producto inválido."),
    type: z.enum(["purchase", "internal_consumption", "adjustment"]),
    quantity: z
      .number()
      .int()
      .refine((v) => v !== 0, "La cantidad no puede ser 0."),
    unitCost: moneyStringSchema,
    notes: z.string().trim().max(240),
  })
  .strict();

export const transferStockSchema = z
  .object({
    fromBranchId: z.uuid("Sede origen inválida."),
    toBranchId: z.uuid("Sede destino inválida."),
    productId: z.uuid("Producto inválido."),
    quantity: z.number().int().min(1, "Mínimo 1 unidad.").max(500),
    notes: z.string().trim().max(240),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.fromBranchId === val.toBranchId) {
      ctx.addIssue({
        code: "custom",
        message: "La sede destino debe ser distinta a la sede origen.",
        path: ["toBranchId"],
      });
    }
  });

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type RecordMovementInput = z.infer<typeof recordMovementSchema>;
export type TransferStockInput = z.infer<typeof transferStockSchema>;
