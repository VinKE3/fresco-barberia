import { z } from "zod";

export const loginSchema = z
  .object({
    identifier: z
      .string()
      .trim()
      .min(3, "Ingresa tu correo o nombre de usuario."),
    password: z
      .string()
      .min(6, "La contraseña debe tener al menos 6 caracteres."),
  })
  .strict();

export const registerClientSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(3, "Ingresa tu nombre completo.")
      .max(120, "El nombre es demasiado largo."),
    username: z
      .string()
      .trim()
      .regex(
        /^[a-zA-Z0-9_.-]{3,30}$/,
        "Usa 3 a 30 caracteres (letras, números, punto o guion)."
      ),
    email: z.email("Ingresa un correo electrónico válido."),
    whatsapp: z
      .string()
      .trim()
      .regex(
        /^(\+?51)?\s*9\d{2}[\s-]?\d{3}[\s-]?\d{3}$/,
        "Ingresa un celular peruano válido (ej. 987654321 o +51987654321)."
      ),
    birthDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Selecciona una fecha válida.")
      .refine((val) => {
        const parsed = new Date(`${val}T00:00:00Z`);
        return !Number.isNaN(parsed.getTime()) && parsed < new Date();
      }, "La fecha de nacimiento debe estar en el pasado."),
    branchId: z.uuid("Selecciona tu sede principal."),
    referralCode: z.string().trim().max(24),
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres.")
      .max(72, "Contraseña demasiado larga."),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterClientInput = z.infer<typeof registerClientSchema>;
