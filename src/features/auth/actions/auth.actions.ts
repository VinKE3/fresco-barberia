"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { unstable_rethrow } from "next/navigation";
import type { ActionResponse } from "@/lib/safe-action";
import { getClientIp } from "@/lib/security/get-client-ip";
import { authLimiter } from "@/lib/security/rate-limit";
import {
  clearSessionCookie,
  createSessionCookie,
} from "@/lib/security/session";
import { loginSchema, registerClientSchema } from "../schemas/auth.schemas";
import { authenticateUser, registerClient } from "../services/auth.service";

export async function loginAction(
  rawData: unknown
): Promise<ActionResponse<{ redirectTo: string }>> {
  try {
    const ip = await getClientIp();
    const rate = authLimiter.check(`login:${ip}`);
    if (!rate.success) {
      return {
        success: false,
        error: `Demasiados intentos. Intenta nuevamente en ${rate.resetInSeconds}s.`,
      };
    }

    const parsed = loginSchema.parse(rawData);
    const sessionPayload = await authenticateUser(
      parsed.identifier,
      parsed.password
    );
    await createSessionCookie(sessionPayload);

    const redirectTo =
      sessionPayload.role === "client" ? "/mi-cuenta" : "/dashboard";
    return { success: true, data: { redirectTo } };
  } catch (err: unknown) {
    unstable_rethrow(err);
    if (err instanceof z.ZodError) {
      return {
        success: false,
        error: "Revisa los campos ingresados.",
        details: z.flattenError(err),
      };
    }
    const message =
      err instanceof Error ? err.message : "No se pudo iniciar sesión.";
    return { success: false, error: message };
  }
}

export async function registerAction(
  rawData: unknown
): Promise<ActionResponse<{ redirectTo: string }>> {
  try {
    const ip = await getClientIp();
    const rate = authLimiter.check(`register:${ip}`);
    if (!rate.success) {
      return {
        success: false,
        error: `Demasiados intentos. Intenta nuevamente en ${rate.resetInSeconds}s.`,
      };
    }

    const parsed = registerClientSchema.parse(rawData);
    const sessionPayload = await registerClient(parsed);
    await createSessionCookie(sessionPayload);

    return { success: true, data: { redirectTo: "/mi-cuenta" } };
  } catch (err: unknown) {
    unstable_rethrow(err);
    if (err instanceof z.ZodError) {
      return {
        success: false,
        error: "Revisa los datos del formulario.",
        details: z.flattenError(err),
      };
    }
    const message =
      err instanceof Error ? err.message : "No se pudo completar el registro.";
    return { success: false, error: message };
  }
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
