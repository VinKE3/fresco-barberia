import { and, asc, eq, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  barberProfiles,
  branches,
  branchInventory,
  inventoryMovements,
  orderItems,
  orders,
  products,
  referrals,
  users,
} from "@/db/schema";
import { getLimaTodayInfo } from "@/features/appointments/services/availability.service";
import { resolveAllowedBranches } from "@/features/operations/services/agenda.service";
import type { SessionPayload } from "@/lib/security/crypto";

export type AnalyticsRange = "today" | "7d" | "30d";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function shiftLimaDate(ymd: string, deltaDays: number): string {
  const d = new Date(`${ymd}T12:00:00-05:00`);
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function getExecutiveAnalytics(
  ctx: SessionPayload,
  rangeParam?: string
) {
  const range: AnalyticsRange =
    rangeParam === "today" || rangeParam === "7d" || rangeParam === "30d"
      ? rangeParam
      : "30d";

  const limaNow = getLimaTodayInfo();
  const daysBack = range === "today" ? 0 : range === "7d" ? 6 : 29;
  const startYmd = shiftLimaDate(limaNow.dateYmd, -daysBack);
  const endYmd = shiftLimaDate(limaNow.dateYmd, 1);

  const rangeStart = new Date(`${startYmd}T00:00:00-05:00`);
  const rangeEnd = new Date(`${endYmd}T00:00:00-05:00`);
  const currentMonth = Number(limaNow.dateYmd.split("-")[1]);

  const { allowedBranches } = await resolveAllowedBranches(ctx);
  const branchIds = allowedBranches.map((b) => b.id);

  const [
    staffRow,
    orderRows,
    internalMovementRows,
    appointmentRows,
    barberRows,
    lowStockRows,
    birthdayClients,
    clientStatsRows,
    referralRows,
  ] = await Promise.all([
    db
      .select({ fullName: users.fullName, role: users.role })
      .from(users)
      .where(eq(users.id, ctx.userId))
      .limit(1),
    branchIds.length > 0
      ? db
          .select({
            id: orders.id,
            branchId: orders.branchId,
            barberProfileId: orders.barberProfileId,
            total: orders.total,
            discountAmount: orders.discountAmount,
            paymentMethod: orders.paymentMethod,
            barberCommissionAmount: orders.barberCommissionAmount,
          })
          .from(orders)
          .where(
            and(
              inArray(orders.branchId, branchIds),
              eq(orders.status, "completed"),
              gte(orders.paidAt, rangeStart),
              lt(orders.paidAt, rangeEnd)
            )
          )
      : Promise.resolve([]),
    branchIds.length > 0
      ? db
          .select({
            branchId: inventoryMovements.branchId,
            quantityDelta: inventoryMovements.quantityDelta,
            unitCostSnapshot: inventoryMovements.unitCostSnapshot,
          })
          .from(inventoryMovements)
          .where(
            and(
              inArray(inventoryMovements.branchId, branchIds),
              eq(inventoryMovements.type, "internal_consumption"),
              gte(inventoryMovements.createdAt, rangeStart),
              lt(inventoryMovements.createdAt, rangeEnd)
            )
          )
      : Promise.resolve([]),
    branchIds.length > 0
      ? db
          .select({
            branchId: appointments.branchId,
            status: appointments.status,
            source: appointments.source,
          })
          .from(appointments)
          .where(
            and(
              inArray(appointments.branchId, branchIds),
              gte(appointments.scheduledStart, rangeStart),
              lt(appointments.scheduledStart, rangeEnd)
            )
          )
      : Promise.resolve([]),
    branchIds.length > 0
      ? db
          .select({
            id: barberProfiles.id,
            displayName: barberProfiles.displayName,
            primaryBranchId: barberProfiles.primaryBranchId,
            commissionType: barberProfiles.commissionType,
          })
          .from(barberProfiles)
          .innerJoin(users, eq(barberProfiles.userId, users.id))
          .where(
            and(
              inArray(barberProfiles.primaryBranchId, branchIds),
              eq(users.isActive, true)
            )
          )
          .orderBy(asc(barberProfiles.displayName))
      : Promise.resolve([]),
    branchIds.length > 0
      ? db
          .select({
            branchId: branches.id,
            branchDistrict: branches.district,
            productName: products.name,
            usageType: products.usageType,
            quantity: branchInventory.quantity,
            minStock: branchInventory.minStock,
          })
          .from(branchInventory)
          .innerJoin(branches, eq(branchInventory.branchId, branches.id))
          .innerJoin(products, eq(branchInventory.productId, products.id))
          .where(
            and(
              inArray(branchInventory.branchId, branchIds),
              eq(products.isActive, true),
              lte(branchInventory.quantity, branchInventory.minStock)
            )
          )
      : Promise.resolve([]),
    db
      .select({
        id: users.id,
        fullName: users.fullName,
        whatsapp: users.whatsapp,
        loyaltyStamps: users.loyaltyStamps,
        birthDate: users.birthDate,
        branchDistrict: branches.district,
      })
      .from(users)
      .leftJoin(branches, eq(users.branchId, branches.id))
      .where(
        and(
          eq(users.role, "client"),
          eq(users.isActive, true),
          sql`EXTRACT(MONTH FROM ${users.birthDate}) = ${currentMonth}`
        )
      )
      .orderBy(asc(users.fullName)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(and(eq(users.role, "client"), eq(users.isActive, true))),
    db.select({ status: referrals.status }).from(referrals),
  ]);

  const orderIds = orderRows.map((o) => o.id);
  const itemRows =
    orderIds.length > 0
      ? await db
          .select({
            orderId: orderItems.orderId,
            itemType: orderItems.itemType,
            quantity: orderItems.quantity,
            unitCostSnapshot: orderItems.unitCostSnapshot,
            lineTotal: orderItems.lineTotal,
          })
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
      : [];

  const orderBranchMap = new Map(orderRows.map((o) => [o.id, o.branchId]));

  // Totales globales
  let totalRevenue = 0;
  let totalDiscounts = 0;
  let totalCommissions = 0;
  const paymentTotals = {
    yape: 0,
    plin: 0,
    cash: 0,
    card: 0,
    mixed: 0,
  };

  for (const ord of orderRows) {
    const val = Number(ord.total);
    totalRevenue += val;
    totalDiscounts += Number(ord.discountAmount);
    totalCommissions += Number(ord.barberCommissionAmount);
    paymentTotals[ord.paymentMethod] += val;
  }

  let servicesRevenue = 0;
  let productsRevenue = 0;
  let productsCost = 0;

  for (const item of itemRows) {
    const line = Number(item.lineTotal);
    if (item.itemType === "service") {
      servicesRevenue += line;
    } else {
      productsRevenue += line;
      productsCost += Number(item.unitCostSnapshot) * item.quantity;
    }
  }
  const productsProfit = productsRevenue - productsCost;

  let internalSupplyCost = 0;
  for (const mov of internalMovementRows) {
    internalSupplyCost +=
      Math.abs(mov.quantityDelta) * Number(mov.unitCostSnapshot);
  }

  // Comparativa por sede
  const branchComparison = allowedBranches.map((b) => {
    const bOrders = orderRows.filter((o) => o.branchId === b.id);
    const bRevenue = bOrders.reduce((s, o) => s + Number(o.total), 0);
    const bCommissions = bOrders.reduce(
      (s, o) => s + Number(o.barberCommissionAmount),
      0
    );

    let bServicesRev = 0;
    let bProductsRev = 0;
    let bProductsCost = 0;
    for (const item of itemRows) {
      if (orderBranchMap.get(item.orderId) !== b.id) continue;
      if (item.itemType === "service") bServicesRev += Number(item.lineTotal);
      else {
        bProductsRev += Number(item.lineTotal);
        bProductsCost += Number(item.unitCostSnapshot) * item.quantity;
      }
    }

    const bInternalCost = internalMovementRows
      .filter((m) => m.branchId === b.id)
      .reduce(
        (s, m) => s + Math.abs(m.quantityDelta) * Number(m.unitCostSnapshot),
        0
      );

    const bAppts = appointmentRows.filter((a) => a.branchId === b.id);
    const bWalkIns = bAppts.filter((a) => a.source === "walk_in").length;

    return {
      id: b.id,
      name: b.name,
      district: b.district,
      ordersCount: bOrders.length,
      revenue: round2(bRevenue),
      servicesRevenue: round2(bServicesRev),
      productsRevenue: round2(bProductsRev),
      productsProfit: round2(bProductsRev - bProductsCost),
      internalSupplyCost: round2(bInternalCost),
      commissions: round2(bCommissions),
      appointmentsCount: bAppts.length,
      walkInsCount: bWalkIns,
    };
  });

  const branchDistrictMap = new Map(
    allowedBranches.map((b) => [b.id, b.district])
  );

  // Ranking de barberos
  const barberStats = barberRows
    .map((barber) => {
      const bOrders = orderRows.filter((o) => o.barberProfileId === barber.id);
      const generated = bOrders.reduce((s, o) => s + Number(o.total), 0);
      const commission = bOrders.reduce(
        (s, o) => s + Number(o.barberCommissionAmount),
        0
      );
      return {
        id: barber.id,
        displayName: barber.displayName,
        branchDistrict: branchDistrictMap.get(barber.primaryBranchId) ?? "",
        commissionType: barber.commissionType,
        ticketsCount: bOrders.length,
        generatedRevenue: round2(generated),
        commissionAmount: round2(commission),
      };
    })
    .sort((a, b) => b.generatedRevenue - a.generatedRevenue);

  const totalAppts = appointmentRows.length;
  const noShows = appointmentRows.filter((a) => a.status === "no_show").length;
  const walkIns = appointmentRows.filter((a) => a.source === "walk_in").length;

  return {
    staffName: staffRow[0]?.fullName ?? "Equipo Fresco",
    staffRole: staffRow[0]?.role ?? ctx.role,
    range,
    todayYmd: limaNow.dateYmd,
    kpis: {
      totalRevenue: round2(totalRevenue),
      ordersCount: orderRows.length,
      servicesRevenue: round2(servicesRevenue),
      productsRevenue: round2(productsRevenue),
      productsProfit: round2(productsProfit),
      internalSupplyCost: round2(internalSupplyCost),
      totalDiscounts: round2(totalDiscounts),
      totalCommissions: round2(totalCommissions),
      totalAppointments: totalAppts,
      walkInsCount: walkIns,
      noShowRate: totalAppts > 0 ? Math.round((noShows / totalAppts) * 100) : 0,
      totalClients: clientStatsRows[0]?.count ?? 0,
      rewardedReferrals: referralRows.filter((r) => r.status === "rewarded")
        .length,
      pendingReferrals: referralRows.filter(
        (r) => r.status === "pending_first_visit"
      ).length,
      paymentTotals: {
        yape: round2(paymentTotals.yape),
        plin: round2(paymentTotals.plin),
        cash: round2(paymentTotals.cash),
        card: round2(paymentTotals.card),
        mixed: round2(paymentTotals.mixed),
      },
    },
    branchComparison,
    barberStats,
    lowStockAlerts: lowStockRows,
    birthdayClients,
  };
}
