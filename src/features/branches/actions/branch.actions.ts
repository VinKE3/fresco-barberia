"use server";

import { revalidatePath } from "next/cache";
import { guardedAction } from "@/lib/security/action-guard";
import {
  createBranchSchema,
  deleteBranchOverrideSchema,
  updateBranchSchedulesSchema,
  updateBranchSchema,
  upsertBranchOverrideSchema,
} from "../schemas/branch.schemas";
import {
  createBranch,
  deleteBranchOverride,
  updateBranch,
  updateBranchWeeklySchedule,
  upsertBranchOverride,
} from "../services/branch.service";

function revalidateBranchPaths() {
  revalidatePath("/dashboard/sedes");
  revalidatePath("/dashboard");
  revalidatePath("/");
  revalidatePath("/register");
  revalidatePath("/mi-cuenta/reservar");
}

export const createBranchAction = guardedAction({
  schema: createBranchSchema,
  allowedRoles: ["owner"],
  action: async (data) => {
    const created = await createBranch(data);
    revalidateBranchPaths();
    return created;
  },
});

export const updateBranchAction = guardedAction({
  schema: updateBranchSchema,
  allowedRoles: ["owner", "manager"],
  action: async (data, ctx) => {
    const updated = await updateBranch(ctx, data);
    revalidateBranchPaths();
    return updated;
  },
});

export const updateBranchSchedulesAction = guardedAction({
  schema: updateBranchSchedulesSchema,
  allowedRoles: ["owner", "manager"],
  action: async (data, ctx) => {
    const updated = await updateBranchWeeklySchedule(ctx, data);
    revalidateBranchPaths();
    return updated;
  },
});

export const upsertBranchOverrideAction = guardedAction({
  schema: upsertBranchOverrideSchema,
  allowedRoles: ["owner", "manager"],
  action: async (data, ctx) => {
    const saved = await upsertBranchOverride(ctx, data);
    revalidateBranchPaths();
    return saved;
  },
});

export const deleteBranchOverrideAction = guardedAction({
  schema: deleteBranchOverrideSchema,
  allowedRoles: ["owner", "manager"],
  action: async (data, ctx) => {
    const deleted = await deleteBranchOverride(
      ctx,
      data.branchId,
      data.overrideId
    );
    revalidateBranchPaths();
    return deleted;
  },
});
