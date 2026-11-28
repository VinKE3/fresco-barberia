import { z } from "zod";

const moneyStringSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Ingresa un monto válido (ej. 25.00).");

export const updatePromoSettingsSchema = z
  .object({
    birthdayDiscountPercent: z.number().int().min(0).max(100),
    birthdayMaxUsesPerYear: z.number().int().min(1).max(5),
    referralRewardType: z.enum(["percentage_discount", "fixed_discount"]),
    referralRewardValue: moneyStringSchema,
    allowStackingPromos: z.boolean(),
    stampsCycleMax: z.number().int().min(3).max(20),
  })
  .strict();

export const createLoyaltyTierSchema = z
  .object({
    name: z.string().trim().min(3, "Nombre demasiado corto.").max(120),
    stampsRequired: z.number().int().min(1).max(30),
    rewardType: z.enum([
      "percentage_discount",
      "fixed_discount",
      "free_service",
      "free_product",
    ]),
    rewardValue: moneyStringSchema,
    description: z.string().trim().min(3).max(240),
    isActive: z.boolean(),
  })
  .strict();

export const updateLoyaltyTierSchema = createLoyaltyTierSchema
  .extend({
    tierId: z.uuid("Nivel inválido."),
  })
  .strict();

export const createServiceSchema = z
  .object({
    name: z.string().trim().min(2, "Nombre inválido.").max(120),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]{2,80}$/, "Slug inválido (minúsculas y guiones)."),
    description: z.string().trim().max(240),
    category: z.string().trim().min(2).max(60),
    price: moneyStringSchema,
    durationMinutes: z.number().int().min(10).max(300),
    stampsAwarded: z.number().int().min(0).max(10),
    isActive: z.boolean(),
  })
  .strict();

export const updateServiceSchema = createServiceSchema
  .extend({
    serviceId: z.uuid("Servicio inválido."),
  })
  .strict();

export const createStaffBarberSchema = z
  .object({
    fullName: z.string().trim().min(3).max(140),
    username: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_.-]{3,30}$/, "Usuario inválido."),
    email: z.email("Correo inválido."),
    whatsapp: z
      .string()
      .trim()
      .regex(
        /^(\+?51)?\s*9\d{2}[\s-]?\d{3}[\s-]?\d{3}$/,
        "Celular peruano inválido."
      ),
    password: z.string().min(8, "Mínimo 8 caracteres.").max(72),
    role: z.enum(["manager", "barber"]),
    primaryBranchId: z.uuid("Selecciona la sede."),
    displayName: z.string().trim().min(2).max(100),
    specialty: z.string().trim().max(140),
    commissionType: z.enum(["none", "percentage", "fixed"]),
    serviceCommissionValue: moneyStringSchema,
    productCommissionRate: moneyStringSchema,
  })
  .strict();

export const updateBarberConfigSchema = z
  .object({
    barberProfileId: z.uuid("Barbero inválido."),
    primaryBranchId: z.uuid("Sede inválida."),
    displayName: z.string().trim().min(2).max(100),
    specialty: z.string().trim().max(140),
    commissionType: z.enum(["none", "percentage", "fixed"]),
    serviceCommissionValue: moneyStringSchema,
    productCommissionRate: moneyStringSchema,
    isAcceptingBookings: z.boolean(),
  })
  .strict();

export type UpdatePromoSettingsInput = z.infer<
  typeof updatePromoSettingsSchema
>;
export type CreateLoyaltyTierInput = z.infer<typeof createLoyaltyTierSchema>;
export type UpdateLoyaltyTierInput = z.infer<typeof updateLoyaltyTierSchema>;
export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type CreateStaffBarberInput = z.infer<typeof createStaffBarberSchema>;
export type UpdateBarberConfigInput = z.infer<typeof updateBarberConfigSchema>;
