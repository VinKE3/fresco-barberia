"use server";

import { revalidatePath } from "next/cache";
import { guardedAction } from "@/lib/security/action-guard";
import {
  closeCashRegisterSchema,
  createExpenseSchema,
  deleteExpenseSchema,
} from "../schemas/finance.schemas";
import {
  closeDailyCashRegister,
  createBranchExpense,
  deleteBranchExpense,
} from "../services/finance.service";

export const createExpenseAction = guardedAction({
  schema: createExpenseSchema,
  allowedRoles: ["owner", "manager"],
  action: async (data, ctx) => {
    const res = await createBranchExpense(ctx, data);
    revalidatePath("/dashboard");
    return res;
  },
});

export const deleteExpenseAction = guardedAction({
  schema: deleteExpenseSchema,
  allowedRoles: ["owner", "manager"],
  action: async (data, ctx) => {
    const res = await deleteBranchExpense(ctx, data.expenseId);
    revalidatePath("/dashboard");
    return res;
  },
});

export const closeCashRegisterAction = guardedAction({
  schema: closeCashRegisterSchema,
  allowedRoles: ["owner", "manager", "barber"],
  action: async (data, ctx) => {
    const res = await closeDailyCashRegister(ctx, data);
    revalidatePath("/dashboard/caja");
    revalidatePath("/dashboard");
    return res;
  },
});
