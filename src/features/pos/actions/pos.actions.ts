"use server";

import { revalidatePath } from "next/cache";
import { guardedAction } from "@/lib/security/action-guard";
import { checkoutOrderSchema, lookupClientSchema } from "../schemas/pos.schemas";
import { lookupClientForPos, processPosCheckout } from "../services/pos.service";

export const lookupClientAction = guardedAction({
  schema: lookupClientSchema,
  allowedRoles: ["owner", "manager", "barber"],
  action: async (data) => {
    return lookupClientForPos(data.query);
  },
});

export const checkoutOrderAction = guardedAction({
  schema: checkoutOrderSchema,
  allowedRoles: ["owner", "manager", "barber"],
  action: async (data, ctx) => {
    const result = await processPosCheckout(ctx, data);
    revalidatePath("/dashboard/caja");
    revalidatePath("/dashboard/agenda");
    revalidatePath("/dashboard/inventario");
    revalidatePath("/dashboard");
    revalidatePath("/mi-cuenta");
    revalidatePath("/mi-cuenta/turnos");
    revalidatePath("/mi-cuenta/referidos");
    return result;
  },
});
