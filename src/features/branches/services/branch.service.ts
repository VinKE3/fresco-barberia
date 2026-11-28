import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  barberProfiles,
  branches,
  branchInventory,
  branchScheduleOverrides,
  branchSchedules,
  products,
} from "@/db/schema";
import type { SessionPayload } from "@/lib/security/crypto";
import type {
  CreateBranchInput,
  UpdateBranchInput,
  UpdateBranchSchedulesInput,
  UpsertBranchOverrideInput,
} from "../schemas/branch.schemas";

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("51")) return `+${digits}`;
  if (digits.length === 9 && digits.startsWith("9")) return `+51${digits}`;
  return digits;
}

function toDbTime(hhmm: string): string {
  return hhmm.length === 5 ? `${hhmm}:00` : hhmm;
}

function toUiTime(timeVal: string | null): string {
  return timeVal ? timeVal.slice(0, 5) : "";
}

function assertBranchAccess(ctx: SessionPayload, branchId: string) {
  if (ctx.role === "owner") return;
  if (ctx.role === "manager" && ctx.branchId === branchId) return;
  throw new Error("No tienes permisos para modificar esta sede.");
}

export type BranchScheduleItemDto = {
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  breakStart: string;
  breakEnd: string;
};

export type BranchOverrideDto = {
  id: string;
  date: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  reason: string;
};

export type StaffBranchDto = {
  id: string;
  name: string;
  slug: string;
  district: string;
  address: string;
  phone: string;
  isActive: boolean;
  barberCount: number;
  schedules: BranchScheduleItemDto[];
  overrides: BranchOverrideDto[];
};

export async function listBranchesForStaff(
  ctx: SessionPayload
): Promise<StaffBranchDto[]> {
  const branchRows = await db
    .select()
    .from(branches)
    .where(
      ctx.role !== "owner" && ctx.branchId
        ? eq(branches.id, ctx.branchId)
        : undefined
    )
    .orderBy(asc(branches.name));

  const [scheduleRows, overrideRows, barberRows] = await Promise.all([
    db
      .select()
      .from(branchSchedules)
      .orderBy(asc(branchSchedules.dayOfWeek)),
    db
      .select()
      .from(branchScheduleOverrides)
      .orderBy(asc(branchScheduleOverrides.date)),
    db
      .select({ primaryBranchId: barberProfiles.primaryBranchId })
      .from(barberProfiles),
  ]);

  const barberCountByBranch = new Map<string, number>();
  for (const b of barberRows) {
    barberCountByBranch.set(
      b.primaryBranchId,
      (barberCountByBranch.get(b.primaryBranchId) ?? 0) + 1
    );
  }

  return branchRows.map((branch) => {
    const branchDayMap = new Map(
      scheduleRows
        .filter((s) => s.branchId === branch.id)
        .map((s) => [s.dayOfWeek, s])
    );

    const schedules: BranchScheduleItemDto[] = [0, 1, 2, 3, 4, 5, 6].map(
      (dayOfWeek) => {
        const found = branchDayMap.get(dayOfWeek);
        if (!found) {
          return {
            dayOfWeek,
            isOpen: true,
            openTime: dayOfWeek === 0 ? "10:00" : "09:00",
            closeTime: dayOfWeek === 0 ? "19:00" : "21:00",
            breakStart: "13:30",
            breakEnd: "14:30",
          };
        }
        return {
          dayOfWeek,
          isOpen: found.isOpen,
          openTime: toUiTime(found.openTime),
          closeTime: toUiTime(found.closeTime),
          breakStart: toUiTime(found.breakStart),
          breakEnd: toUiTime(found.breakEnd),
        };
      }
    );

    const overrides: BranchOverrideDto[] = overrideRows
      .filter((o) => o.branchId === branch.id)
      .map((o) => ({
        id: o.id,
        date: o.date,
        isOpen: o.isOpen,
        openTime: toUiTime(o.openTime),
        closeTime: toUiTime(o.closeTime),
        reason: o.reason,
      }));

    return {
      id: branch.id,
      name: branch.name,
      slug: branch.slug,
      district: branch.district,
      address: branch.address,
      phone: branch.phone,
      isActive: branch.isActive,
      barberCount: barberCountByBranch.get(branch.id) ?? 0,
      schedules,
      overrides,
    };
  });
}

export async function createBranch(input: CreateBranchInput) {
  const normalizedSlug = input.slug.trim().toLowerCase();
  const normalizedPhone = normalizePhone(input.phone);

  const [existingSlug] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(eq(branches.slug, normalizedSlug))
    .limit(1);

  if (existingSlug) {
    throw new Error(
      `Ya existe una sede con el identificador "${normalizedSlug}".`
    );
  }

  const [created] = await db
    .insert(branches)
    .values({
      name: input.name.trim(),
      district: input.district.trim(),
      slug: normalizedSlug,
      address: input.address.trim(),
      phone: normalizedPhone,
      isActive: input.isActive,
    })
    .returning({ id: branches.id });

  const defaultSchedules = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
    branchId: created.id,
    dayOfWeek,
    isOpen: true,
    openTime: dayOfWeek === 0 ? "10:00:00" : "09:00:00",
    closeTime: dayOfWeek === 0 ? "19:00:00" : "21:00:00",
    breakStart: "13:30:00",
    breakEnd: "14:30:00",
  }));
  await db.insert(branchSchedules).values(defaultSchedules);

  const activeProducts = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.isActive, true));

  if (activeProducts.length > 0) {
    await db.insert(branchInventory).values(
      activeProducts.map((p) => ({
        branchId: created.id,
        productId: p.id,
        quantity: 0,
        minStock: 3,
      }))
    );
  }

  return created;
}

export async function updateBranch(
  ctx: SessionPayload,
  input: UpdateBranchInput
) {
  assertBranchAccess(ctx, input.branchId);

  const [current] = await db
    .select({
      id: branches.id,
      slug: branches.slug,
      isActive: branches.isActive,
    })
    .from(branches)
    .where(eq(branches.id, input.branchId))
    .limit(1);

  if (!current) {
    throw new Error("La sede solicitada no existe.");
  }

  const nextSlug =
    ctx.role === "owner" ? input.slug.trim().toLowerCase() : current.slug;
  const nextActive = ctx.role === "owner" ? input.isActive : current.isActive;

  if (nextSlug !== current.slug) {
    const [dupSlug] = await db
      .select({ id: branches.id })
      .from(branches)
      .where(and(eq(branches.slug, nextSlug), ne(branches.id, input.branchId)))
      .limit(1);

    if (dupSlug) {
      throw new Error(`El identificador "${nextSlug}" ya está en uso.`);
    }
  }

  await db
    .update(branches)
    .set({
      name: input.name.trim(),
      district: input.district.trim(),
      slug: nextSlug,
      address: input.address.trim(),
      phone: normalizePhone(input.phone),
      isActive: nextActive,
    })
    .where(eq(branches.id, input.branchId));

  return { branchId: input.branchId };
}

export async function updateBranchWeeklySchedule(
  ctx: SessionPayload,
  input: UpdateBranchSchedulesInput
) {
  assertBranchAccess(ctx, input.branchId);

  for (const day of input.days) {
    await db
      .insert(branchSchedules)
      .values({
        branchId: input.branchId,
        dayOfWeek: day.dayOfWeek,
        isOpen: day.isOpen,
        openTime: toDbTime(day.openTime),
        closeTime: toDbTime(day.closeTime),
        breakStart: day.breakStart ? toDbTime(day.breakStart) : null,
        breakEnd: day.breakEnd ? toDbTime(day.breakEnd) : null,
      })
      .onConflictDoUpdate({
        target: [branchSchedules.branchId, branchSchedules.dayOfWeek],
        set: {
          isOpen: day.isOpen,
          openTime: toDbTime(day.openTime),
          closeTime: toDbTime(day.closeTime),
          breakStart: day.breakStart ? toDbTime(day.breakStart) : null,
          breakEnd: day.breakEnd ? toDbTime(day.breakEnd) : null,
        },
      });
  }

  return { branchId: input.branchId };
}

export async function upsertBranchOverride(
  ctx: SessionPayload,
  input: UpsertBranchOverrideInput
) {
  assertBranchAccess(ctx, input.branchId);

  const openTime = input.isOpen && input.openTime ? toDbTime(input.openTime) : null;
  const closeTime =
    input.isOpen && input.closeTime ? toDbTime(input.closeTime) : null;

  await db
    .insert(branchScheduleOverrides)
    .values({
      branchId: input.branchId,
      date: input.date,
      isOpen: input.isOpen,
      openTime,
      closeTime,
      reason: input.reason.trim(),
    })
    .onConflictDoUpdate({
      target: [branchScheduleOverrides.branchId, branchScheduleOverrides.date],
      set: {
        isOpen: input.isOpen,
        openTime,
        closeTime,
        reason: input.reason.trim(),
      },
    });

  return { branchId: input.branchId, date: input.date };
}

export async function deleteBranchOverride(
  ctx: SessionPayload,
  branchId: string,
  overrideId: string
) {
  assertBranchAccess(ctx, branchId);

  await db
    .delete(branchScheduleOverrides)
    .where(
      and(
        eq(branchScheduleOverrides.id, overrideId),
        eq(branchScheduleOverrides.branchId, branchId)
      )
    );

  return { overrideId };
}
