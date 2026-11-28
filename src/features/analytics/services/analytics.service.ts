import { and, asc, desc, eq, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  barberProfiles,
  branches,
  branchExpenses,
  branchInventory,
  cashRegisterClosures,
  inventoryMovements,
  orderItems,
  orders,
  products,
  referrals,
  services,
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

function toLimaYmd(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "01";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function toLimaHour(date: Date): number {
  const hourStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    hour: "2-digit",
    hour12: false,
  }).format(date);
  return Number(hourStr) % 24;
}

function formatShortDay(ymd: string): string {
  const d = new Date(`${ymd}T12:00:00-05:00`);
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "short",
  }).format(d);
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
  const periodDays = range === "today" ? 1 : range === "7d" ? 7 : 30;
  const startYmd = shiftLimaDate(limaNow.dateYmd, -(periodDays - 1));
  const endYmd = shiftLimaDate(limaNow.dateYmd, 1);
  const prevStartYmd = shiftLimaDate(startYmd, -periodDays);

  const rangeStart = new Date(`${startYmd}T00:00:00-05:00`);
  const rangeEnd = new Date(`${endYmd}T00:00:00-05:00`);
  const prevRangeStart = new Date(`${prevStartYmd}T00:00:00-05:00`);
  const thirtyDaysAgo = new Date(
    new Date(`${shiftLimaDate(limaNow.dateYmd, -29)}T00:00:00-05:00`)
  );
  const currentMonth = Number(limaNow.dateYmd.split("-")[1]);

  const { allowedBranches } = await resolveAllowedBranches(ctx);
  const branchIds = allowedBranches.map((b) => b.id);

  const [
    staffRow,
    orderRows,
    prevOrderRows,
    voidedOrdersRows,
    internalMovementRows,
    negativeAdjRows,
    expenseRows,
    recentClosuresRows,
    appointmentRows,
    barberRows,
    activeServiceRows,
    retailStockRows,
    lowStockRows,
    birthdayClients,
    allClientsRows,
    lastOrderPerClientRows,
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
            clientId: orders.clientId,
            barberProfileId: orders.barberProfileId,
            total: orders.total,
            discountAmount: orders.discountAmount,
            paymentMethod: orders.paymentMethod,
            barberCommissionAmount: orders.barberCommissionAmount,
            paidAt: orders.paidAt,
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
          .select({ total: orders.total })
          .from(orders)
          .where(
            and(
              inArray(orders.branchId, branchIds),
              eq(orders.status, "completed"),
              gte(orders.paidAt, prevRangeStart),
              lt(orders.paidAt, rangeStart)
            )
          )
      : Promise.resolve([]),
    branchIds.length > 0
      ? db
          .select({ count: sql<number>`count(*)::int` })
          .from(orders)
          .where(
            and(
              inArray(orders.branchId, branchIds),
              eq(orders.status, "voided"),
              gte(orders.paidAt, rangeStart),
              lt(orders.paidAt, rangeEnd)
            )
          )
      : Promise.resolve([{ count: 0 }]),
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
          .select({ count: sql<number>`count(*)::int` })
          .from(inventoryMovements)
          .where(
            and(
              inArray(inventoryMovements.branchId, branchIds),
              eq(inventoryMovements.type, "adjustment"),
              lt(inventoryMovements.quantityDelta, 0),
              gte(inventoryMovements.createdAt, rangeStart),
              lt(inventoryMovements.createdAt, rangeEnd)
            )
          )
      : Promise.resolve([{ count: 0 }]),
    branchIds.length > 0
      ? db
          .select({
            id: branchExpenses.id,
            branchId: branchExpenses.branchId,
            branchDistrict: branches.district,
            category: branchExpenses.category,
            description: branchExpenses.description,
            amount: branchExpenses.amount,
            expenseDate: branchExpenses.expenseDate,
            recordedByName: users.fullName,
          })
          .from(branchExpenses)
          .innerJoin(branches, eq(branchExpenses.branchId, branches.id))
          .innerJoin(users, eq(branchExpenses.recordedByUserId, users.id))
          .where(
            and(
              inArray(branchExpenses.branchId, branchIds),
              gte(branchExpenses.expenseDate, startYmd),
              lt(branchExpenses.expenseDate, endYmd)
            )
          )
          .orderBy(desc(branchExpenses.expenseDate), desc(branchExpenses.createdAt))
      : Promise.resolve([]),
    branchIds.length > 0
      ? db
          .select({
            id: cashRegisterClosures.id,
            branchDistrict: branches.district,
            closureDate: cashRegisterClosures.closureDate,
            expectedCash: cashRegisterClosures.expectedCash,
            countedCash: cashRegisterClosures.countedCash,
            difference: cashRegisterClosures.difference,
            digitalTotal: cashRegisterClosures.digitalTotal,
            notes: cashRegisterClosures.notes,
            closedByName: users.fullName,
          })
          .from(cashRegisterClosures)
          .innerJoin(branches, eq(cashRegisterClosures.branchId, branches.id))
          .innerJoin(users, eq(cashRegisterClosures.closedByUserId, users.id))
          .where(inArray(cashRegisterClosures.branchId, branchIds))
          .orderBy(desc(cashRegisterClosures.closureDate))
          .limit(6)
      : Promise.resolve([]),
    branchIds.length > 0
      ? db
          .select({
            branchId: appointments.branchId,
            status: appointments.status,
            source: appointments.source,
            scheduledStart: appointments.scheduledStart,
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
    db
      .select({ id: services.id, durationMinutes: services.durationMinutes })
      .from(services),
    branchIds.length > 0
      ? db
          .select({
            productId: products.id,
            name: products.name,
            branchDistrict: branches.district,
            quantity: branchInventory.quantity,
            costPrice: products.costPrice,
          })
          .from(branchInventory)
          .innerJoin(products, eq(branchInventory.productId, products.id))
          .innerJoin(branches, eq(branchInventory.branchId, branches.id))
          .where(
            and(
              inArray(branchInventory.branchId, branchIds),
              eq(products.isActive, true),
              eq(products.usageType, "retail"),
              gte(branchInventory.quantity, 1)
            )
          )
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
      .select({
        id: users.id,
        fullName: users.fullName,
        whatsapp: users.whatsapp,
        loyaltyStamps: users.loyaltyStamps,
        totalVisits: users.totalVisits,
        createdAt: users.createdAt,
        branchDistrict: branches.district,
      })
      .from(users)
      .leftJoin(branches, eq(users.branchId, branches.id))
      .where(and(eq(users.role, "client"), eq(users.isActive, true))),
    db
      .select({
        clientId: orders.clientId,
        lastPaidAt: sql<Date>`max(${orders.paidAt})`,
      })
      .from(orders)
      .where(and(eq(orders.status, "completed"), sql`${orders.clientId} is not null`))
      .groupBy(orders.clientId),
    db.select({ status: referrals.status }).from(referrals),
  ]);

  const orderIds = orderRows.map((o) => o.id);
  const [itemRows, last30ProductItems] = await Promise.all([
    orderIds.length > 0
      ? db
          .select({
            orderId: orderItems.orderId,
            itemType: orderItems.itemType,
            serviceId: orderItems.serviceId,
            productId: orderItems.productId,
            description: orderItems.description,
            quantity: orderItems.quantity,
            unitCostSnapshot: orderItems.unitCostSnapshot,
            lineTotal: orderItems.lineTotal,
          })
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
      : Promise.resolve([]),
    branchIds.length > 0
      ? db
          .select({ productId: orderItems.productId })
          .from(orderItems)
          .innerJoin(orders, eq(orderItems.orderId, orders.id))
          .where(
            and(
              inArray(orders.branchId, branchIds),
              eq(orders.status, "completed"),
              eq(orderItems.itemType, "product"),
              gte(orders.paidAt, thirtyDaysAgo)
            )
          )
      : Promise.resolve([]),
  ]);

  const orderBranchMap = new Map(orderRows.map((o) => [o.id, o.branchId]));
  const serviceDurationMap = new Map(
    activeServiceRows.map((s) => [s.id, s.durationMinutes])
  );

  // Totales globales y variación vs periodo anterior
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

  const prevRevenue = prevOrderRows.reduce((s, o) => s + Number(o.total), 0);
  const revenueDeltaPercent =
    prevRevenue > 0
      ? Math.round(((totalRevenue - prevRevenue) / prevRevenue) * 100)
      : null;

  let servicesRevenue = 0;
  let productsRevenue = 0;
  let productsCost = 0;

  const serviceAgg = new Map<
    string,
    { name: string; count: number; revenue: number; durationMin: number }
  >();
  const productAgg = new Map<
    string,
    { name: string; unitsSold: number; revenue: number; profit: number }
  >();

  for (const item of itemRows) {
    const line = Number(item.lineTotal);
    if (item.itemType === "service") {
      servicesRevenue += line;
      const key = item.serviceId ?? item.description;
      const prev = serviceAgg.get(key) ?? {
        name: item.description,
        count: 0,
        revenue: 0,
        durationMin: item.serviceId
          ? serviceDurationMap.get(item.serviceId) ?? 30
          : 30,
      };
      prev.count += item.quantity;
      prev.revenue += line;
      serviceAgg.set(key, prev);
    } else {
      const cost = Number(item.unitCostSnapshot) * item.quantity;
      productsRevenue += line;
      productsCost += cost;
      const key = item.productId ?? item.description;
      const prev = productAgg.get(key) ?? {
        name: item.description,
        unitsSold: 0,
        revenue: 0,
        profit: 0,
      };
      prev.unitsSold += item.quantity;
      prev.revenue += line;
      prev.profit += line - cost;
      productAgg.set(key, prev);
    }
  }

  const productsProfit = productsRevenue - productsCost;
  const internalSupplyCost = internalMovementRows.reduce(
    (s, m) => s + Math.abs(m.quantityDelta) * Number(m.unitCostSnapshot),
    0
  );
  const totalExpenses = expenseRows.reduce((s, e) => s + Number(e.amount), 0);
  const netProfit =
    totalRevenue -
    productsCost -
    internalSupplyCost -
    totalCommissions -
    totalExpenses;

  const topServices = [...serviceAgg.values()]
    .map((s) => {
      const totalHours = (s.count * s.durationMin) / 60;
      return {
        name: s.name,
        count: s.count,
        revenue: round2(s.revenue),
        revenuePerHour: totalHours > 0 ? round2(s.revenue / totalHours) : 0,
      };
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const topProducts = [...productAgg.values()]
    .map((p) => ({
      name: p.name,
      unitsSold: p.unitsSold,
      revenue: round2(p.revenue),
      profit: round2(p.profit),
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const sold30Set = new Set(
    last30ProductItems.map((i) => i.productId).filter(Boolean)
  );
  const dormantProducts = retailStockRows
    .filter((r) => !sold30Set.has(r.productId))
    .slice(0, 6);

  // Serie diaria para gráfico VES vs VMT (máx últimos 14 días para legibilidad)
  const chartDaysCount = range === "30d" ? 14 : 7;
  const chartDays: string[] = [];
  for (let i = chartDaysCount - 1; i >= 0; i--) {
    chartDays.push(shiftLimaDate(limaNow.dateYmd, -i));
  }

  const dailyBucket = new Map<string, Map<string, number>>();
  for (const d of chartDays) {
    dailyBucket.set(d, new Map());
  }
  for (const ord of orderRows) {
    const ymd = toLimaYmd(new Date(ord.paidAt));
    const branchMap = dailyBucket.get(ymd);
    if (!branchMap) continue;
    branchMap.set(
      ord.branchId,
      (branchMap.get(ord.branchId) ?? 0) + Number(ord.total)
    );
  }

  const dailySeries = chartDays.map((ymd) => {
    const branchMap = dailyBucket.get(ymd)!;
    const byBranch = allowedBranches.map((b) => ({
      branchId: b.id,
      district: b.district,
      amount: round2(branchMap.get(b.id) ?? 0),
    }));
    return {
      dateYmd: ymd,
      label: formatShortDay(ymd),
      total: round2(byBranch.reduce((s, x) => s + x.amount, 0)),
      byBranch,
    };
  });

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
    const bExpenses = expenseRows
      .filter((e) => e.branchId === b.id)
      .reduce((s, e) => s + Number(e.amount), 0);

    const bAppts = appointmentRows.filter((a) => a.branchId === b.id);
    const bWalkIns = bAppts.filter((a) => a.source === "walk_in").length;
    const bNetProfit =
      bRevenue - bProductsCost - bInternalCost - bCommissions - bExpenses;

    return {
      id: b.id,
      name: b.name,
      district: b.district,
      ordersCount: bOrders.length,
      ticketAverage:
        bOrders.length > 0 ? round2(bRevenue / bOrders.length) : 0,
      revenue: round2(bRevenue),
      servicesRevenue: round2(bServicesRev),
      productsRevenue: round2(bProductsRev),
      productsProfit: round2(bProductsRev - bProductsCost),
      internalSupplyCost: round2(bInternalCost),
      expenses: round2(bExpenses),
      commissions: round2(bCommissions),
      netProfit: round2(bNetProfit),
      appointmentsCount: bAppts.length,
      walkInsCount: bWalkIns,
    };
  });

  const branchDistrictMap = new Map(
    allowedBranches.map((b) => [b.id, b.district])
  );

  // Ranking barberos con ticket promedio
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
        ticketAverage:
          bOrders.length > 0 ? round2(generated / bOrders.length) : 0,
        generatedRevenue: round2(generated),
        commissionAmount: round2(commission),
      };
    })
    .sort((a, b) => b.generatedRevenue - a.generatedRevenue);

  // Horas pico
  const hourSlots = [
    { label: "09:00 – 12:00", min: 9, max: 12, count: 0 },
    { label: "12:00 – 15:00", min: 12, max: 15, count: 0 },
    { label: "15:00 – 18:00", min: 15, max: 18, count: 0 },
    { label: "18:00 – 21:00", min: 18, max: 22, count: 0 },
  ];
  for (const appt of appointmentRows) {
    if (appt.status === "cancelled") continue;
    const hr = toLimaHour(new Date(appt.scheduledStart));
    const slot = hourSlots.find((s) => hr >= s.min && hr < s.max);
    if (slot) slot.count += 1;
  }

  // Retención y Clientes Dormidos (>= 25 días sin venir)
  const clientVisitMap = new Map(
    allClientsRows.map((c) => [c.id, c.totalVisits])
  );
  const periodClientIds = [
    ...new Set(orderRows.map((o) => o.clientId).filter(Boolean) as string[]),
  ];
  const returningInPeriod = periodClientIds.filter(
    (cid) => (clientVisitMap.get(cid) ?? 0) > 1
  ).length;
  const returningRate =
    periodClientIds.length > 0
      ? Math.round((returningInPeriod / periodClientIds.length) * 100)
      : 0;

  const lastPaidMap = new Map(
    lastOrderPerClientRows
      .filter((r) => Boolean(r.clientId))
      .map((r) => [r.clientId!, new Date(r.lastPaidAt)])
  );

  const nowMs = Date.now();
  const dormantClients = allClientsRows
    .filter((c) => c.totalVisits >= 1)
    .map((c) => {
      const lastDate = lastPaidMap.get(c.id) ?? new Date(c.createdAt);
      const daysSince = Math.floor(
        (nowMs - lastDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      return {
        id: c.id,
        fullName: c.fullName,
        whatsapp: c.whatsapp,
        loyaltyStamps: c.loyaltyStamps,
        branchDistrict: c.branchDistrict,
        daysSince,
      };
    })
    .filter((c) => c.daysSince >= 25)
    .sort((a, b) => b.daysSince - a.daysSince)
    .slice(0, 6);

  const totalAppts = appointmentRows.length;
  const noShows = appointmentRows.filter((a) => a.status === "no_show").length;
  const walkIns = appointmentRows.filter((a) => a.source === "walk_in").length;

  return {
    staffName: staffRow[0]?.fullName ?? "Equipo Fresco",
    staffRole: staffRow[0]?.role ?? ctx.role,
    branches: allowedBranches,
    range,
    todayYmd: limaNow.dateYmd,
    kpis: {
      totalRevenue: round2(totalRevenue),
      revenueDeltaPercent,
      ordersCount: orderRows.length,
      ticketAverage:
        orderRows.length > 0 ? round2(totalRevenue / orderRows.length) : 0,
      servicesRevenue: round2(servicesRevenue),
      productsRevenue: round2(productsRevenue),
      productsProfit: round2(productsProfit),
      internalSupplyCost: round2(internalSupplyCost),
      totalExpenses: round2(totalExpenses),
      netProfit: round2(netProfit),
      totalDiscounts: round2(totalDiscounts),
      totalCommissions: round2(totalCommissions),
      totalAppointments: totalAppts,
      walkInsCount: walkIns,
      noShowRate: totalAppts > 0 ? Math.round((noShows / totalAppts) * 100) : 0,
      returningRate,
      totalClients: allClientsRows.length,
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
    dailySeries,
    branchComparison,
    barberStats,
    topServices,
    topProducts,
    dormantProducts,
    hourSlots,
    lowStockAlerts: lowStockRows,
    birthdayClients,
    dormantClients,
    recentExpenses: expenseRows.slice(0, 8),
    audit: {
      voidedOrdersCount: voidedOrdersRows[0]?.count ?? 0,
      negativeAdjustmentsCount: negativeAdjRows[0]?.count ?? 0,
      recentClosures: recentClosuresRows,
    },
  };
}
