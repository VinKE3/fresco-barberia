import { z } from "zod";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import {
  verifySessionToken,
  type UserRole,
  type SessionPayload,
} from "./crypto";
import type { ActionResponse } from "@/lib/safe-action";

export type { UserRole, SessionPayload };

async function getAuthenticatedContext(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;

  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified.valid || !verified.data) {
    return null;
  }

  return verified.data;
}

export function guardedAction<TInput, TOutput>(options: {
  schema: z.ZodType<TInput>;
  requiredRole?: UserRole;
  allowedRoles?: UserRole[];
  action: (data: TInput, ctx: SessionPayload) => Promise<TOutput>;
}) {
  return async (rawData: unknown): Promise<ActionResponse<TOutput>> => {
    try {
      const ctx = await getAuthenticatedContext();
      if (!ctx) {
        return {
          success: false,
          error: "Sesión inválida o expirada. Inicie sesión nuevamente.",
        };
      }

      const isOwner = ctx.role === "owner";
      const missingAllowed =
        options.allowedRoles && !options.allowedRoles.includes(ctx.role);
      const missingRequired =
        options.requiredRole && ctx.role !== options.requiredRole;

      if (!isOwner && (missingAllowed || missingRequired)) {
        return {
          success: false,
          error: "Permisos insuficientes para realizar esta acción.",
        };
      }

      const parsedData = options.schema.parse(rawData);
      const result = await options.action(parsedData, ctx);
      return { success: true, data: result };
    } catch (err: unknown) {
      unstable_rethrow(err);
      if (err instanceof z.ZodError) {
        return {
          success: false,
          error: "Datos de entrada inválidos",
          details: z.flattenError(err),
        };
      }
      console.error("[Guarded Action Error]:", err);
      return { success: false, error: "Error interno al procesar la solicitud." };
    }
  };
}
