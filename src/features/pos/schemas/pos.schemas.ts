import { z } from "zod";

export const lookupClientSchema = z
  .object({
    query: z
      .string()
      .trim()
      .min(2, "Ingresa al menos 2 caracteres (QR, WhatsApp o nombre).")
      .max(120),
  })
  .strict();

export const checkoutProductItemSchema = z
  .object({
    productId: z.uuid("Producto inválido."),
    quantity: z.number().int().min(1).max(20),
  })
  .strict();

export const checkoutOrderSchema = z
  .object({
    branchId: z.uuid("Sede inválida."),
    appointmentId: z.uuid().nullable(),
    clientId: z.uuid().nullable(),
    barberProfileId: z.uuid("Selecciona el barbero que atendió."),
    serviceIds: z.array(z.uuid()).max(6),
    products: z.array(checkoutProductItemSchema).max(15),
    paymentMethod: z.enum(["cash", "yape", "plin", "card", "mixed"]),
    promoChoice: z.enum([
      "none",
      "loyalty_tier",
      "birthday",
      "referral_first_visit",
    ]),
    loyaltyTierId: z.uuid().nullable(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.serviceIds.length === 0 && val.products.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "Agrega al menos un servicio o producto para cobrar.",
        path: ["serviceIds"],
      });
    }
    if (val.promoChoice === "loyalty_tier" && !val.loyaltyTierId) {
      ctx.addIssue({
        code: "custom",
        message: "Selecciona el premio de cuponera a canjear.",
        path: ["loyaltyTierId"],
      });
    }
  });

export type LookupClientInput = z.infer<typeof lookupClientSchema>;
export type CheckoutOrderInput = z.infer<typeof checkoutOrderSchema>;
