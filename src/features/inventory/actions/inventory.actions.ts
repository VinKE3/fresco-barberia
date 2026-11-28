"use server";

import { revalidatePath } from "next/cache";
import { guardedAction } from "@/lib/security/action-guard";
import {
  createProductSchema,
  recordMovementSchema,
  transferStockSchema,
  updateProductSchema,
} from "../schemas/inventory.schemas";
import {
  createProduct,
  recordInventoryMovement,
  transferInventoryBetweenBranches,
  updateProduct,
} from "../services/inventory.service";

function revalidateInventoryPaths() {
  revalidatePath("/dashboard/inventario");
  revalidatePath("/dashboard/caja");
  revalidatePath("/dashboard");
}

export const createProductAction = guardedAction({
  schema: createProductSchema,
  allowedRoles: ["owner", "manager"],
  action: async (data) => {
    const created = await createProduct(data);
    revalidateInventoryPaths();
    return created;
  },
});

export const updateProductAction = guardedAction({
  schema: updateProductSchema,
  allowedRoles: ["owner", "manager"],
  action: async (data, ctx) => {
    const updated = await updateProduct(ctx, data);
    revalidateInventoryPaths();
    return updated;
  },
});

export const recordMovementAction = guardedAction({
  schema: recordMovementSchema,
  allowedRoles: ["owner", "manager", "barber"],
  action: async (data, ctx) => {
    const result = await recordInventoryMovement(ctx, data);
    revalidateInventoryPaths();
    return result;
  },
});

export const transferStockAction = guardedAction({
  schema: transferStockSchema,
  allowedRoles: ["owner", "manager"],
  action: async (data, ctx) => {
    const result = await transferInventoryBetweenBranches(ctx, data);
    revalidateInventoryPaths();
    return result;
  },
});
