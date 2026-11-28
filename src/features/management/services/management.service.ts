import { randomBytes } from "node:crypto";
import { and, asc, eq, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  barberProfiles,
  barberSchedules,
  branches,
  loyaltyTiers,
  promoSettings,
  services,
  users,
} from "@/db/schema";
import { normalizePeruWhatsapp } from "@/features/auth/services/auth.service";
import { hashPassword } from "@/lib/security/password";
import type {
  CreateLoyaltyTierInput,
  CreateServiceInput,
  CreateStaffBarberInput,
  UpdateBarberConfigInput,
  UpdateLoyaltyTierInput,
  UpdatePromoSettingsInput,
  UpdateServiceInput,
} from "../schemas/management.schemas";

export async function getManagementBootstrapData() {
  const [promoRows, tierRows, serviceRows, branchRows, barberRows] =
    await Promise.all([
      db
        .select()
        .from(promoSettings)
        .where(eq(promoSettings.key, "default"))
        .limit(1),
      db
        .select()
        .from(loyaltyTiers)
        .orderBy(asc(loyaltyTiers.stampsRequired)),
      db.select().from(services).orderBy(asc(services.price)),
      db
        .select({
          id: branches.id,
          name: branches.name,
          district: branches.district,
        })
        .from(branches)
        .where(eq(branches.isActive, true))
        .orderBy(asc(branches.name)),
      db
        .select({
          id: barberProfiles.id,
          userId: barberProfiles.userId,
          primaryBranchId: barberProfiles.primaryBranchId,
          displayName: barberProfiles.displayName,
          specialty: barberProfiles.specialty,
          commissionType: barberProfiles.commissionType,
          serviceCommissionValue: barberProfiles.serviceCommissionValue,
          productCommissionRate: barberProfiles.productCommissionRate,
          isAcceptingBookings: barberProfiles.isAcceptingBookings,
          fullName: users.fullName,
          email: users.email,
          whatsapp: users.whatsapp,
          role: users.role,
          branchDistrict: branches.district,
        })
        .from(barberProfiles)
        .innerJoin(users, eq(barberProfiles.userId, users.id))
        .innerJoin(branches, eq(barberProfiles.primaryBranchId, branches.id))
        .orderBy(asc(barberProfiles.displayName)),
    ]);

  const promo = promoRows[0] ?? {
    birthdayDiscountPercent: 15,
    birthdayMaxUsesPerYear: 1,
    referralRewardType: "fixed_discount" as const,
    referralRewardValue: "10.00",
    allowStackingPromos: false,
    stampsCycleMax: 9,
  };

  return {
    promo: {
      birthdayDiscountPercent: promo.birthdayDiscountPercent,
      birthdayMaxUsesPerYear: promo.birthdayMaxUsesPerYear,
      referralRewardType:
        promo.referralRewardType === "percentage_discount"
          ? ("percentage_discount" as const)
          : ("fixed_discount" as const),
      referralRewardValue: promo.referralRewardValue,
      allowStackingPromos: promo.allowStackingPromos,
      stampsCycleMax: promo.stampsCycleMax,
    },
    tiers: tierRows,
    services: serviceRows,
    branches: branchRows,
    barbers: barberRows,
  };
}

export async function updatePromoSettings(input: UpdatePromoSettingsInput) {
  await db
    .insert(promoSettings)
    .values({
      key: "default",
      birthdayDiscountPercent: input.birthdayDiscountPercent,
      birthdayMaxUsesPerYear: input.birthdayMaxUsesPerYear,
      referralRewardType: input.referralRewardType,
      referralRewardValue: Number(input.referralRewardValue).toFixed(2),
      allowStackingPromos: input.allowStackingPromos,
      stampsCycleMax: input.stampsCycleMax,
    })
    .onConflictDoUpdate({
      target: [promoSettings.key],
      set: {
        birthdayDiscountPercent: input.birthdayDiscountPercent,
        birthdayMaxUsesPerYear: input.birthdayMaxUsesPerYear,
        referralRewardType: input.referralRewardType,
        referralRewardValue: Number(input.referralRewardValue).toFixed(2),
        allowStackingPromos: input.allowStackingPromos,
        stampsCycleMax: input.stampsCycleMax,
      },
    });

  return { saved: true };
}

export async function createLoyaltyTier(input: CreateLoyaltyTierInput) {
  const [dup] = await db
    .select({ id: loyaltyTiers.id })
    .from(loyaltyTiers)
    .where(eq(loyaltyTiers.stampsRequired, input.stampsRequired))
    .limit(1);

  if (dup) {
    throw new Error(
      `Ya existe un premio configurado para ${input.stampsRequired} sellos.`
    );
  }

  const [created] = await db
    .insert(loyaltyTiers)
    .values({
      name: input.name.trim(),
      stampsRequired: input.stampsRequired,
      rewardType: input.rewardType,
      rewardValue: Number(input.rewardValue).toFixed(2),
      description: input.description.trim(),
      isActive: input.isActive,
    })
    .returning({ id: loyaltyTiers.id });

  return created;
}

export async function updateLoyaltyTier(input: UpdateLoyaltyTierInput) {
  const [dup] = await db
    .select({ id: loyaltyTiers.id })
    .from(loyaltyTiers)
    .where(
      and(
        eq(loyaltyTiers.stampsRequired, input.stampsRequired),
        ne(loyaltyTiers.id, input.tierId)
      )
    )
    .limit(1);

  if (dup) {
    throw new Error(
      `Ya existe otro premio para ${input.stampsRequired} sellos.`
    );
  }

  await db
    .update(loyaltyTiers)
    .set({
      name: input.name.trim(),
      stampsRequired: input.stampsRequired,
      rewardType: input.rewardType,
      rewardValue: Number(input.rewardValue).toFixed(2),
      description: input.description.trim(),
      isActive: input.isActive,
    })
    .where(eq(loyaltyTiers.id, input.tierId));

  return { tierId: input.tierId };
}

export async function createService(input: CreateServiceInput) {
  const slug = input.slug.trim().toLowerCase();
  const [dup] = await db
    .select({ id: services.id })
    .from(services)
    .where(eq(services.slug, slug))
    .limit(1);

  if (dup) {
    throw new Error(`Ya existe un servicio con el slug "${slug}".`);
  }

  const [created] = await db
    .insert(services)
    .values({
      name: input.name.trim(),
      slug,
      description: input.description.trim() || null,
      category: input.category.trim(),
      price: Number(input.price).toFixed(2),
      durationMinutes: input.durationMinutes,
      stampsAwarded: input.stampsAwarded,
      isActive: input.isActive,
    })
    .returning({ id: services.id });

  return created;
}

export async function updateService(input: UpdateServiceInput) {
  const slug = input.slug.trim().toLowerCase();
  const [dup] = await db
    .select({ id: services.id })
    .from(services)
    .where(and(eq(services.slug, slug), ne(services.id, input.serviceId)))
    .limit(1);

  if (dup) {
    throw new Error(`Otro servicio ya usa el slug "${slug}".`);
  }

  await db
    .update(services)
    .set({
      name: input.name.trim(),
      slug,
      description: input.description.trim() || null,
      category: input.category.trim(),
      price: Number(input.price).toFixed(2),
      durationMinutes: input.durationMinutes,
      stampsAwarded: input.stampsAwarded,
      isActive: input.isActive,
    })
    .where(eq(services.id, input.serviceId));

  return { serviceId: input.serviceId };
}

export async function createStaffBarber(input: CreateStaffBarberInput) {
  const email = input.email.trim().toLowerCase();
  const username = input.username.trim().toLowerCase();
  const whatsapp = normalizePeruWhatsapp(input.whatsapp);

  const existing = await db
    .select({
      email: users.email,
      username: users.username,
      whatsapp: users.whatsapp,
    })
    .from(users)
    .where(
      or(
        sql`lower(${users.email}) = ${email}`,
        sql`lower(${users.username}) = ${username}`,
        eq(users.whatsapp, whatsapp)
      )
    )
    .limit(3);

  for (const row of existing) {
    if (row.email.toLowerCase() === email) {
      throw new Error("Ese correo ya está registrado.");
    }
    if (row.username.toLowerCase() === username) {
      throw new Error("Ese nombre de usuario ya está en uso.");
    }
    if (row.whatsapp === whatsapp) {
      throw new Error("Ese WhatsApp ya está registrado.");
    }
  }

  const passwordHash = await hashPassword(input.password);
  const qrCodeToken = `FRESCO-STAFF-${randomBytes(10).toString("hex").toUpperCase()}`;
  const referralCode = `${username.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8)}-${randomBytes(2).toString("hex").toUpperCase()}`;

  const [createdUser] = await db
    .insert(users)
    .values({
      fullName: input.fullName.trim(),
      username,
      email,
      whatsapp,
      passwordHash,
      role: input.role,
      branchId: input.primaryBranchId,
      qrCodeToken,
      referralCode,
    })
    .returning({ id: users.id });

  const [createdBarber] = await db
    .insert(barberProfiles)
    .values({
      userId: createdUser.id,
      primaryBranchId: input.primaryBranchId,
      displayName: input.displayName.trim(),
      specialty: input.specialty.trim() || null,
      commissionType: input.commissionType,
      serviceCommissionValue: Number(input.serviceCommissionValue).toFixed(2),
      productCommissionRate: Number(input.productCommissionRate).toFixed(2),
      isAcceptingBookings: true,
    })
    .returning({ id: barberProfiles.id });

  await db.insert(barberSchedules).values(
    [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
      barberProfileId: createdBarber.id,
      branchId: input.primaryBranchId,
      dayOfWeek,
      isWorking: true,
      startTime: dayOfWeek === 0 ? "10:00:00" : "09:00:00",
      endTime: dayOfWeek === 0 ? "19:00:00" : "21:00:00",
    }))
  );

  return { barberProfileId: createdBarber.id };
}

export async function updateBarberConfig(input: UpdateBarberConfigInput) {
  const [barber] = await db
    .select({ id: barberProfiles.id, userId: barberProfiles.userId })
    .from(barberProfiles)
    .where(eq(barberProfiles.id, input.barberProfileId))
    .limit(1);

  if (!barber) {
    throw new Error("El perfil de barbero no existe.");
  }

  await db
    .update(barberProfiles)
    .set({
      primaryBranchId: input.primaryBranchId,
      displayName: input.displayName.trim(),
      specialty: input.specialty.trim() || null,
      commissionType: input.commissionType,
      serviceCommissionValue: Number(input.serviceCommissionValue).toFixed(2),
      productCommissionRate: Number(input.productCommissionRate).toFixed(2),
      isAcceptingBookings: input.isAcceptingBookings,
    })
    .where(eq(barberProfiles.id, input.barberProfileId));

  await db
    .update(users)
    .set({ branchId: input.primaryBranchId })
    .where(eq(users.id, barber.userId));

  await db
    .update(barberSchedules)
    .set({ branchId: input.primaryBranchId })
    .where(eq(barberSchedules.barberProfileId, input.barberProfileId));

  return { barberProfileId: input.barberProfileId };
}
