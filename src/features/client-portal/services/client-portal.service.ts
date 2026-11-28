import QRCode from "qrcode";
import { and, asc, desc, eq, gte, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  barberProfiles,
  branches,
  branchScheduleOverrides,
  loyaltyLedger,
  loyaltyTiers,
  promoSettings,
  referrals,
  services,
  users,
} from "@/db/schema";
import { getLimaTodayInfo } from "@/features/appointments/services/availability.service";

export async function getClientShellUser(userId: string) {
  const [user] = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      username: users.username,
      role: users.role,
      loyaltyStamps: users.loyaltyStamps,
    })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.isActive, true)))
    .limit(1);

  return user ?? null;
}

export async function getClientPortalOverview(userId: string) {
  const [user] = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      username: users.username,
      email: users.email,
      whatsapp: users.whatsapp,
      branchId: users.branchId,
      birthDate: users.birthDate,
      qrCodeToken: users.qrCodeToken,
      referralCode: users.referralCode,
      loyaltyStamps: users.loyaltyStamps,
      totalVisits: users.totalVisits,
    })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.isActive, true)))
    .limit(1);

  if (!user) return null;

  const limaNow = getLimaTodayInfo();
  const currentMonth = Number(limaNow.dateYmd.split("-")[1]);
  const currentYear = Number(limaNow.dateYmd.split("-")[0]);
  const birthMonth = user.birthDate
    ? Number(user.birthDate.split("-")[1])
    : null;
  const isBirthdayMonth = birthMonth !== null && birthMonth === currentMonth;

  const yearStart = new Date(`${currentYear}-01-01T00:00:00-05:00`);
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const [
    preferredBranchRows,
    tiers,
    promoRows,
    upcomingAppointments,
    recentLedger,
    birthdayRedemptions,
    clientReferrals,
    qrDataUrl,
  ] = await Promise.all([
    user.branchId
      ? db
          .select({
            id: branches.id,
            name: branches.name,
            district: branches.district,
            phone: branches.phone,
          })
          .from(branches)
          .where(eq(branches.id, user.branchId))
          .limit(1)
      : Promise.resolve([]),
    db
      .select({
        id: loyaltyTiers.id,
        name: loyaltyTiers.name,
        stampsRequired: loyaltyTiers.stampsRequired,
        rewardType: loyaltyTiers.rewardType,
        rewardValue: loyaltyTiers.rewardValue,
        description: loyaltyTiers.description,
      })
      .from(loyaltyTiers)
      .where(eq(loyaltyTiers.isActive, true))
      .orderBy(asc(loyaltyTiers.stampsRequired)),
    db
      .select()
      .from(promoSettings)
      .where(eq(promoSettings.key, "default"))
      .limit(1),
    db
      .select({
        id: appointments.id,
        scheduledStart: appointments.scheduledStart,
        scheduledEnd: appointments.scheduledEnd,
        status: appointments.status,
        branchName: branches.name,
        branchDistrict: branches.district,
        branchPhone: branches.phone,
        barberName: barberProfiles.displayName,
        serviceName: services.name,
        servicePrice: services.price,
      })
      .from(appointments)
      .innerJoin(branches, eq(appointments.branchId, branches.id))
      .innerJoin(
        barberProfiles,
        eq(appointments.barberProfileId, barberProfiles.id)
      )
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(
        and(
          eq(appointments.clientId, userId),
          inArray(appointments.status, ["pending", "confirmed"]),
          gte(appointments.scheduledStart, oneHourAgo)
        )
      )
      .orderBy(asc(appointments.scheduledStart))
      .limit(3),
    db
      .select({
        id: loyaltyLedger.id,
        type: loyaltyLedger.type,
        stampsDelta: loyaltyLedger.stampsDelta,
        notes: loyaltyLedger.notes,
        createdAt: loyaltyLedger.createdAt,
        branchDistrict: branches.district,
      })
      .from(loyaltyLedger)
      .innerJoin(branches, eq(loyaltyLedger.branchId, branches.id))
      .where(eq(loyaltyLedger.clientId, userId))
      .orderBy(desc(loyaltyLedger.createdAt))
      .limit(6),
    db
      .select({ id: loyaltyLedger.id })
      .from(loyaltyLedger)
      .where(
        and(
          eq(loyaltyLedger.clientId, userId),
          eq(loyaltyLedger.type, "birthday_redeemed"),
          gte(loyaltyLedger.createdAt, yearStart)
        )
      ),
    db
      .select({ status: referrals.status })
      .from(referrals)
      .where(eq(referrals.referrerId, userId)),
    QRCode.toDataURL(user.qrCodeToken, {
      width: 340,
      margin: 1,
      color: {
        dark: "#1E2436",
        light: "#FFFFFF",
      },
    }),
  ]);

  const promo = promoRows[0] ?? null;
  const maxBirthdayUses = promo?.birthdayMaxUsesPerYear ?? 1;
  const birthdayBenefitAvailable =
    isBirthdayMonth && birthdayRedemptions.length < maxBirthdayUses;

  return {
    user,
    preferredBranch: preferredBranchRows[0] ?? null,
    tiers,
    promo: promo
      ? {
          birthdayDiscountPercent: promo.birthdayDiscountPercent,
          referralRewardType: promo.referralRewardType,
          referralRewardValue: promo.referralRewardValue,
          stampsCycleMax: promo.stampsCycleMax,
        }
      : {
          birthdayDiscountPercent: 15,
          referralRewardType: "fixed_discount" as const,
          referralRewardValue: "10.00",
          stampsCycleMax: 9,
        },
    isBirthdayMonth,
    birthdayBenefitAvailable,
    upcomingAppointments,
    recentLedger,
    referralCounts: {
      rewarded: clientReferrals.filter((r) => r.status === "rewarded").length,
      pending: clientReferrals.filter(
        (r) => r.status === "pending_first_visit"
      ).length,
    },
    qrDataUrl,
  };
}

export async function getBookingCatalog(userId: string) {
  const limaNow = getLimaTodayInfo();

  const [userRow, activeBranches, activeServices, activeBarbers, upcomingOverrides] =
    await Promise.all([
      db
        .select({ branchId: users.branchId })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1),
      db
        .select({
          id: branches.id,
          name: branches.name,
          district: branches.district,
          address: branches.address,
          phone: branches.phone,
          slug: branches.slug,
        })
        .from(branches)
        .where(eq(branches.isActive, true))
        .orderBy(asc(branches.name)),
      db
        .select({
          id: services.id,
          name: services.name,
          description: services.description,
          category: services.category,
          price: services.price,
          durationMinutes: services.durationMinutes,
          stampsAwarded: services.stampsAwarded,
        })
        .from(services)
        .where(eq(services.isActive, true))
        .orderBy(asc(services.price)),
      db
        .select({
          id: barberProfiles.id,
          primaryBranchId: barberProfiles.primaryBranchId,
          displayName: barberProfiles.displayName,
          specialty: barberProfiles.specialty,
        })
        .from(barberProfiles)
        .innerJoin(users, eq(barberProfiles.userId, users.id))
        .where(
          and(
            eq(barberProfiles.isAcceptingBookings, true),
            eq(users.isActive, true)
          )
        )
        .orderBy(asc(barberProfiles.displayName)),
      db
        .select({
          id: branchScheduleOverrides.id,
          branchId: branchScheduleOverrides.branchId,
          date: branchScheduleOverrides.date,
          isOpen: branchScheduleOverrides.isOpen,
          openTime: branchScheduleOverrides.openTime,
          closeTime: branchScheduleOverrides.closeTime,
          reason: branchScheduleOverrides.reason,
        })
        .from(branchScheduleOverrides)
        .where(gte(branchScheduleOverrides.date, limaNow.dateYmd))
        .orderBy(asc(branchScheduleOverrides.date))
        .limit(8),
    ]);

  return {
    preferredBranchId: userRow[0]?.branchId ?? activeBranches[0]?.id ?? "",
    todayYmd: limaNow.dateYmd,
    branches: activeBranches,
    services: activeServices,
    barbers: activeBarbers,
    upcomingOverrides,
  };
}

export async function getClientAppointments(userId: string) {
  return db
    .select({
      id: appointments.id,
      scheduledStart: appointments.scheduledStart,
      scheduledEnd: appointments.scheduledEnd,
      status: appointments.status,
      source: appointments.source,
      notes: appointments.notes,
      cancelledReason: appointments.cancelledReason,
      branchName: branches.name,
      branchDistrict: branches.district,
      branchAddress: branches.address,
      branchPhone: branches.phone,
      barberName: barberProfiles.displayName,
      serviceName: services.name,
      servicePrice: services.price,
      serviceDurationMinutes: services.durationMinutes,
    })
    .from(appointments)
    .innerJoin(branches, eq(appointments.branchId, branches.id))
    .innerJoin(
      barberProfiles,
      eq(appointments.barberProfileId, barberProfiles.id)
    )
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(eq(appointments.clientId, userId))
    .orderBy(desc(appointments.scheduledStart));
}

export async function getClientReferrals(userId: string) {
  const [userRow, promoRows, referralRows] = await Promise.all([
    db
      .select({ referralCode: users.referralCode })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1),
    db
      .select()
      .from(promoSettings)
      .where(eq(promoSettings.key, "default"))
      .limit(1),
    db
      .select({
        id: referrals.id,
        status: referrals.status,
        createdAt: referrals.createdAt,
        rewardedAt: referrals.rewardedAt,
        referredName: users.fullName,
        referredUsername: users.username,
        referredVisits: users.totalVisits,
      })
      .from(referrals)
      .innerJoin(users, eq(referrals.referredUserId, users.id))
      .where(eq(referrals.referrerId, userId))
      .orderBy(desc(referrals.createdAt)),
  ]);

  return {
    referralCode: userRow[0]?.referralCode ?? "",
    rewardValue: promoRows[0]?.referralRewardValue ?? "10.00",
    referrals: referralRows,
  };
}
