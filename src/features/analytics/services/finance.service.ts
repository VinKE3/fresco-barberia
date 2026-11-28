import { and, eq, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import { branchExpenses, cashRegisterClosures, orders } from "@/db/schema";
import { assertCanOperateBranch } from "@/features/operations/services/agenda.service";
import type { SessionPayload } from "@/lib/security/crypto";
import type {
  CloseCashRegisterInput,
  CreateExpenseInput,
} from "../schemas/finance.schemas";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export async function createBranchExpense(
  ctx: SessionPayload,
  input: CreateExpenseInput
) {
  assertCanOperateBranch(ctx, input.branchId);

  const [created] = await db
    .insert(branchExpenses)
    .values({
      branchId: input.branchId,
      category: input.category,
      description: input.description.trim(),
      amount: Number(input.amount).toFixed(2),
      expenseDate: input.expenseDate,
      recordedByUserId: ctx.userId,
    })
    .returning({ id: branchExpenses.id });

  return created;
}

export async function deleteBranchExpense(
  ctx: SessionPayload,
  expenseId: string
) {
  const [existing] = await db
    .select({ id: branchExpenses.id, branchId: branchExpenses.branchId })
    .from(branchExpenses)
    .where(eq(branchExpenses.id, expenseId))
    .limit(1);

  if (!existing) {
    throw new Error("No se encontró el gasto indicado.");
  }

  assertCanOperateBranch(ctx, existing.branchId);
  await db.delete(branchExpenses).where(eq(branchExpenses.id, expenseId));
  return { expenseId };
}

export async function closeDailyCashRegister(
  ctx: SessionPayload,
  input: CloseCashRegisterInput
) {
  assertCanOperateBranch(ctx, input.branchId);

  const dayStart = new Date(`${input.closureDate}T00:00:00-05:00`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  const dayOrders = await db
    .select({
      total: orders.total,
      paymentMethod: orders.paymentMethod,
    })
    .from(orders)
    .where(
      and(
        eq(orders.branchId, input.branchId),
        eq(orders.status, "completed"),
        gte(orders.paidAt, dayStart),
        lt(orders.paidAt, dayEnd)
      )
    );

  let expectedCash = 0;
  let digitalTotal = 0;

  for (const ord of dayOrders) {
    const val = Number(ord.total);
    if (ord.paymentMethod === "cash") expectedCash += val;
    else digitalTotal += val;
  }

  expectedCash = round2(expectedCash);
  digitalTotal = round2(digitalTotal);
  const countedCash = round2(Number(input.countedCash));
  const difference = round2(countedCash - expectedCash);

  await db
    .insert(cashRegisterClosures)
    .values({
      branchId: input.branchId,
      closureDate: input.closureDate,
      expectedCash: expectedCash.toFixed(2),
      countedCash: countedCash.toFixed(2),
      difference: difference.toFixed(2),
      digitalTotal: digitalTotal.toFixed(2),
      notes: input.notes.trim() || null,
      closedByUserId: ctx.userId,
      closedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [cashRegisterClosures.branchId, cashRegisterClosures.closureDate],
      set: {
        expectedCash: expectedCash.toFixed(2),
        countedCash: countedCash.toFixed(2),
        difference: difference.toFixed(2),
        digitalTotal: digitalTotal.toFixed(2),
        notes: input.notes.trim() || null,
        closedByUserId: ctx.userId,
        closedAt: new Date(),
      },
    });

  return {
    closureDate: input.closureDate,
    expectedCash: expectedCash.toFixed(2),
    countedCash: countedCash.toFixed(2),
    difference: difference.toFixed(2),
  };
}
