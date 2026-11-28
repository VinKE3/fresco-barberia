import { and, asc, desc, eq, gte, ilike, inArray, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  barberProfiles,
  branchInventory,
  cashRegisterClosures,
  inventoryMovements,
  loyaltyLedger,
  loyaltyTiers,
  orderItems,
  orders,
  products,
  promoSettings,
  referrals,
  services,
  users,
} from "@/db/schema";
import { getLimaTodayInfo } from "@/features/appointments/services/availability.service";
import {
  assertCanOperateBranch,
  resolveAllowedBranches,
} from "@/features/operations/services/agenda.service";
import type { SessionPayload } from "@/lib/security/crypto";
import type { CheckoutOrderInput } from "../schemas/pos.schemas";

export type PosUnlockedTier = {
  id: string;
  name: string;
  stampsRequired: number;
  rewardType: "percentage_discount" | "fixed_discount" | "free_service" | "free_product";
  rewardValue: string;
  description: string;
};

export type PosClientDto = {
  id: string;
  fullName: string;
  username: string;
  whatsapp: string;
  qrCodeToken: string;
  loyaltyStamps: number;
  totalVisits: number;
  noShowCount: number;
  unlockedTiers: PosUnlockedTier[];
  birthdayEligible: boolean;
  birthdayDiscountPercent: number;
  referralPending: boolean;
  referralRewardValue: string;
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

async function enrichPosClients(
  userRows: Array<{
    id: string;
    fullName: string;
    username: string;
    whatsapp: string;
    qrCodeToken: string;
    birthDate: string | null;
    loyaltyStamps: number;
    totalVisits: number;
    noShowCount: number;
  }>
): Promise<PosClientDto[]> {
  if (userRows.length === 0) return [];

  const limaNow = getLimaTodayInfo();
  const currentMonth = Number(limaNow.dateYmd.split("-")[1]);
  const currentYear = Number(limaNow.dateYmd.split("-")[0]);
  const yearStart = new Date(`${currentYear}-01-01T00:00:00-05:00`);
  const userIds = userRows.map((u) => u.id);

  const [tiers, promoRows, birthdayRows, pendingReferralRows] =
    await Promise.all([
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
        .select({ clientId: loyaltyLedger.clientId })
        .from(loyaltyLedger)
        .where(
          and(
            inArray(loyaltyLedger.clientId, userIds),
            eq(loyaltyLedger.type, "birthday_redeemed"),
            gte(loyaltyLedger.createdAt, yearStart)
          )
        ),
      db
        .select({ referredUserId: referrals.referredUserId })
        .from(referrals)
        .where(
          and(
            inArray(referrals.referredUserId, userIds),
            eq(referrals.status, "pending_first_visit")
          )
        ),
    ]);

  const promo = promoRows[0];
  const maxBirthdayUses = promo?.birthdayMaxUsesPerYear ?? 1;
  const birthdayDiscountPercent = promo?.birthdayDiscountPercent ?? 15;
  const referralRewardValue = promo?.referralRewardValue ?? "10.00";

  const birthdayUsedCount = new Map<string, number>();
  for (const row of birthdayRows) {
    birthdayUsedCount.set(
      row.clientId,
      (birthdayUsedCount.get(row.clientId) ?? 0) + 1
    );
  }
  const pendingReferralSet = new Set(
    pendingReferralRows.map((r) => r.referredUserId)
  );

  return userRows.map((u) => {
    const birthMonth = u.birthDate ? Number(u.birthDate.split("-")[1]) : null;
    const isBirthdayMonth = birthMonth !== null && birthMonth === currentMonth;
    const birthdayEligible =
      isBirthdayMonth && (birthdayUsedCount.get(u.id) ?? 0) < maxBirthdayUses;

    return {
      id: u.id,
      fullName: u.fullName,
      username: u.username,
      whatsapp: u.whatsapp,
      qrCodeToken: u.qrCodeToken,
      loyaltyStamps: u.loyaltyStamps,
      totalVisits: u.totalVisits,
      noShowCount: u.noShowCount,
      unlockedTiers: tiers.filter((t) => u.loyaltyStamps >= t.stampsRequired),
      birthdayEligible,
      birthdayDiscountPercent,
      referralPending: pendingReferralSet.has(u.id),
      referralRewardValue,
    };
  });
}

export async function lookupClientForPos(
  query: string
): Promise<PosClientDto[]> {
  const trimmed = query.trim();
  const upper = trimmed.toUpperCase();

  const matches = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      username: users.username,
      whatsapp: users.whatsapp,
      qrCodeToken: users.qrCodeToken,
      birthDate: users.birthDate,
      loyaltyStamps: users.loyaltyStamps,
      totalVisits: users.totalVisits,
      noShowCount: users.noShowCount,
    })
    .from(users)
    .where(
      and(
        eq(users.isActive, true),
        or(
          eq(users.qrCodeToken, trimmed),
          sql`upper(${users.referralCode}) = ${upper}`,
          and(
            eq(users.role, "client"),
            or(
              ilike(users.whatsapp, `%${trimmed}%`),
              ilike(users.username, `%${trimmed}%`),
              ilike(users.fullName, `%${trimmed}%`),
              ilike(users.email, `%${trimmed}%`)
            )
          )
        )
      )
    )
    .orderBy(asc(users.fullName))
    .limit(6);

  return enrichPosClients(matches);
}

export async function getPosBootstrapData(
  ctx: SessionPayload,
  branchIdParam?: string,
  appointmentIdParam?: string
) {
  const limaNow = getLimaTodayInfo();
  const { allowedBranches, selectedBranchId } = await resolveAllowedBranches(
    ctx,
    branchIdParam
  );

  const dayStart = new Date(`${limaNow.dateYmd}T00:00:00-05:00`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  const [
    branchBarbers,
    activeServices,
    retailProducts,
    tiers,
    promoRows,
    todayOrders,
    apptRows,
    todayClosureRows,
  ] = await Promise.all([
    selectedBranchId
      ? db
          .select({
            id: barberProfiles.id,
            displayName: barberProfiles.displayName,
            commissionType: barberProfiles.commissionType,
            serviceCommissionValue: barberProfiles.serviceCommissionValue,
            productCommissionRate: barberProfiles.productCommissionRate,
          })
          .from(barberProfiles)
          .innerJoin(users, eq(barberProfiles.userId, users.id))
          .where(
            and(
              eq(barberProfiles.primaryBranchId, selectedBranchId),
              eq(users.isActive, true)
            )
          )
          .orderBy(asc(barberProfiles.displayName))
      : Promise.resolve([]),
    db
      .select({
        id: services.id,
        name: services.name,
        price: services.price,
        durationMinutes: services.durationMinutes,
        stampsAwarded: services.stampsAwarded,
      })
      .from(services)
      .where(eq(services.isActive, true))
      .orderBy(asc(services.price)),
    selectedBranchId
      ? db
          .select({
            id: products.id,
            sku: products.sku,
            name: products.name,
            brand: products.brand,
            salePrice: products.salePrice,
            costPrice: products.costPrice,
            stock: sql<number>`coalesce(${branchInventory.quantity}, 0)`,
          })
          .from(products)
          .leftJoin(
            branchInventory,
            and(
              eq(branchInventory.productId, products.id),
              eq(branchInventory.branchId, selectedBranchId)
            )
          )
          .where(
            and(eq(products.isActive, true), eq(products.usageType, "retail"))
          )
          .orderBy(asc(products.name))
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
    selectedBranchId
      ? db
          .select({
            id: orders.id,
            total: orders.total,
            subtotal: orders.subtotal,
            discountAmount: orders.discountAmount,
            discountReason: orders.discountReason,
            paymentMethod: orders.paymentMethod,
            barberCommissionAmount: orders.barberCommissionAmount,
            paidAt: orders.paidAt,
            clientName: users.fullName,
            barberName: barberProfiles.displayName,
          })
          .from(orders)
          .leftJoin(users, eq(orders.clientId, users.id))
          .leftJoin(
            barberProfiles,
            eq(orders.barberProfileId, barberProfiles.id)
          )
          .where(
            and(
              eq(orders.branchId, selectedBranchId),
              eq(orders.status, "completed"),
              gte(orders.paidAt, dayStart),
              lt(orders.paidAt, dayEnd)
            )
          )
          .orderBy(desc(orders.paidAt))
      : Promise.resolve([]),
    appointmentIdParam
      ? db
          .select({
            id: appointments.id,
            branchId: appointments.branchId,
            barberProfileId: appointments.barberProfileId,
            serviceId: appointments.serviceId,
            clientId: appointments.clientId,
            walkInName: appointments.walkInName,
            status: appointments.status,
          })
          .from(appointments)
          .where(eq(appointments.id, appointmentIdParam))
          .limit(1)
      : Promise.resolve([]),
    selectedBranchId
      ? db
          .select({
            expectedCash: cashRegisterClosures.expectedCash,
            countedCash: cashRegisterClosures.countedCash,
            difference: cashRegisterClosures.difference,
            notes: cashRegisterClosures.notes,
            closedAt: cashRegisterClosures.closedAt,
          })
          .from(cashRegisterClosures)
          .where(
            and(
              eq(cashRegisterClosures.branchId, selectedBranchId),
              eq(cashRegisterClosures.closureDate, limaNow.dateYmd)
            )
          )
          .limit(1)
      : Promise.resolve([]),
  ]);

  const orderIds = todayOrders.map((o) => o.id);
  const todayItems =
    orderIds.length > 0
      ? await db
          .select({
            orderId: orderItems.orderId,
            itemType: orderItems.itemType,
            lineTotal: orderItems.lineTotal,
          })
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
      : [];

  const totalsByMethod = {
    cash: 0,
    yape: 0,
    plin: 0,
    card: 0,
    mixed: 0,
  };
  let grandTotal = 0;
  let totalDiscounts = 0;
  let totalCommissions = 0;

  for (const ord of todayOrders) {
    const val = Number(ord.total);
    grandTotal += val;
    totalDiscounts += Number(ord.discountAmount);
    totalCommissions += Number(ord.barberCommissionAmount);
    totalsByMethod[ord.paymentMethod] += val;
  }

  let servicesRevenue = 0;
  let productsRevenue = 0;
  for (const item of todayItems) {
    if (item.itemType === "service") servicesRevenue += Number(item.lineTotal);
    else productsRevenue += Number(item.lineTotal);
  }

  let initialAppointment: {
    appointmentId: string;
    barberProfileId: string;
    serviceId: string;
    walkInName: string | null;
    client: PosClientDto | null;
  } | null = null;

  const matchedAppt = apptRows[0];
  if (
    matchedAppt &&
    matchedAppt.branchId === selectedBranchId &&
    matchedAppt.status !== "completed" &&
    matchedAppt.status !== "cancelled" &&
    matchedAppt.status !== "no_show"
  ) {
    let clientDto: PosClientDto | null = null;
    if (matchedAppt.clientId) {
      const [c] = await db
        .select({
          id: users.id,
          fullName: users.fullName,
          username: users.username,
          whatsapp: users.whatsapp,
          qrCodeToken: users.qrCodeToken,
          birthDate: users.birthDate,
          loyaltyStamps: users.loyaltyStamps,
          totalVisits: users.totalVisits,
          noShowCount: users.noShowCount,
        })
        .from(users)
        .where(eq(users.id, matchedAppt.clientId))
        .limit(1);

      if (c) {
        const enriched = await enrichPosClients([c]);
        clientDto = enriched[0] ?? null;
      }
    }

    initialAppointment = {
      appointmentId: matchedAppt.id,
      barberProfileId: matchedAppt.barberProfileId,
      serviceId: matchedAppt.serviceId,
      walkInName: matchedAppt.walkInName,
      client: clientDto,
    };
  }

  return {
    branches: allowedBranches,
    selectedBranchId,
    todayYmd: limaNow.dateYmd,
    barbers: branchBarbers,
    services: activeServices,
    products: retailProducts,
    tiers,
    promo: promoRows[0] ?? null,
    initialAppointment,
    cashSummary: {
      ordersCount: todayOrders.length,
      grandTotal: round2(grandTotal),
      servicesRevenue: round2(servicesRevenue),
      productsRevenue: round2(productsRevenue),
      totalDiscounts: round2(totalDiscounts),
      totalCommissions: round2(totalCommissions),
      totalsByMethod: {
        cash: round2(totalsByMethod.cash),
        yape: round2(totalsByMethod.yape),
        plin: round2(totalsByMethod.plin),
        card: round2(totalsByMethod.card),
        mixed: round2(totalsByMethod.mixed),
      },
      recentOrders: todayOrders.slice(0, 10),
      todayClosure: todayClosureRows[0] ?? null,
    },
  };
}

export async function processPosCheckout(
  ctx: SessionPayload,
  input: CheckoutOrderInput
) {
  assertCanOperateBranch(ctx, input.branchId);

  const [barber] = await db
    .select()
    .from(barberProfiles)
    .where(eq(barberProfiles.id, input.barberProfileId))
    .limit(1);

  if (!barber) {
    throw new Error("El barbero seleccionado no existe.");
  }

  const uniqueServiceIds = [...new Set(input.serviceIds)];
  const serviceRows =
    uniqueServiceIds.length > 0
      ? await db
          .select()
          .from(services)
          .where(
            and(
              inArray(services.id, uniqueServiceIds),
              eq(services.isActive, true)
            )
          )
      : [];

  if (serviceRows.length !== uniqueServiceIds.length) {
    throw new Error("Uno o más servicios seleccionados no están disponibles.");
  }

  const productQtyMap = new Map<string, number>();
  for (const p of input.products) {
    productQtyMap.set(
      p.productId,
      (productQtyMap.get(p.productId) ?? 0) + p.quantity
    );
  }
  const uniqueProductIds = [...productQtyMap.keys()];

  const productRows =
    uniqueProductIds.length > 0
      ? await db
          .select({
            id: products.id,
            name: products.name,
            usageType: products.usageType,
            costPrice: products.costPrice,
            salePrice: products.salePrice,
            isActive: products.isActive,
            stock: sql<number>`coalesce(${branchInventory.quantity}, 0)`,
          })
          .from(products)
          .leftJoin(
            branchInventory,
            and(
              eq(branchInventory.productId, products.id),
              eq(branchInventory.branchId, input.branchId)
            )
          )
          .where(inArray(products.id, uniqueProductIds))
      : [];

  if (productRows.length !== uniqueProductIds.length) {
    throw new Error("Uno o más productos no existen.");
  }

  for (const prod of productRows) {
    const qty = productQtyMap.get(prod.id) ?? 0;
    if (!prod.isActive || prod.usageType !== "retail") {
      throw new Error(`El producto "${prod.name}" no está habilitado para venta.`);
    }
    if (prod.stock < qty) {
      throw new Error(
        `Stock insuficiente para "${prod.name}" (disponible: ${prod.stock}).`
      );
    }
  }

  const servicesSubtotal = round2(
    serviceRows.reduce((sum, s) => sum + Number(s.price), 0)
  );
  const productsSubtotal = round2(
    productRows.reduce(
      (sum, p) => sum + Number(p.salePrice) * (productQtyMap.get(p.id) ?? 0),
      0
    )
  );
  const subtotal = round2(servicesSubtotal + productsSubtotal);

  // Resolver cliente y validar promociones en BD (Zero Trust)
  let clientDto: PosClientDto | null = null;
  if (input.clientId) {
    const [u] = await db
      .select({
        id: users.id,
        fullName: users.fullName,
        username: users.username,
        whatsapp: users.whatsapp,
        qrCodeToken: users.qrCodeToken,
        birthDate: users.birthDate,
        loyaltyStamps: users.loyaltyStamps,
        totalVisits: users.totalVisits,
        noShowCount: users.noShowCount,
      })
      .from(users)
      .where(and(eq(users.id, input.clientId), eq(users.isActive, true)))
      .limit(1);

    if (!u) throw new Error("El cliente seleccionado no existe o está inactivo.");
    const enriched = await enrichPosClients([u]);
    clientDto = enriched[0] ?? null;
  }

  const [promo] = await db
    .select()
    .from(promoSettings)
    .where(eq(promoSettings.key, "default"))
    .limit(1);

  let discountAmount = 0;
  let discountReason: string | null = null;
  let redeemedTier: PosUnlockedTier | null = null;
  let redeemedBirthday = false;

  if (input.promoChoice !== "none") {
    if (!clientDto) {
      throw new Error(
        "Escanea o selecciona un cliente registrado para aplicar promociones."
      );
    }

    if (input.promoChoice === "loyalty_tier") {
      const tier = clientDto.unlockedTiers.find(
        (t) => t.id === input.loyaltyTierId
      );
      if (!tier) {
        throw new Error(
          "El cliente aún no alcanza los sellos requeridos para ese premio."
        );
      }
      redeemedTier = tier;
      const val = Number(tier.rewardValue);
      if (tier.rewardType === "percentage_discount") {
        discountAmount = round2(servicesSubtotal * (val / 100));
      } else if (tier.rewardType === "fixed_discount") {
        discountAmount = round2(Math.min(servicesSubtotal, val));
      } else if (tier.rewardType === "free_service") {
        const minServicePrice =
          serviceRows.length > 0
            ? Math.min(...serviceRows.map((s) => Number(s.price)))
            : 0;
        discountAmount = round2(minServicePrice * (val / 100));
      } else if (tier.rewardType === "free_product") {
        discountAmount = round2(Math.min(productsSubtotal, val));
      }
      discountReason = `Cuponera: ${tier.name}`;
    } else if (input.promoChoice === "birthday") {
      if (!clientDto.birthdayEligible) {
        throw new Error(
          "El cliente no tiene beneficio de cumpleaños disponible este mes."
        );
      }
      redeemedBirthday = true;
      discountAmount = round2(
        servicesSubtotal * (clientDto.birthdayDiscountPercent / 100)
      );
      discountReason = `Mes de cumpleaños (${clientDto.birthdayDiscountPercent}% OFF)`;
    } else if (input.promoChoice === "referral_first_visit") {
      if (!clientDto.referralPending) {
        throw new Error(
          "Este cliente no tiene un bono pendiente de primera visita por referido."
        );
      }
      discountAmount = round2(
        Math.min(subtotal, Number(clientDto.referralRewardValue))
      );
      discountReason = `Bono primera visita por referido (S/ ${clientDto.referralRewardValue})`;
    }
  }

  const total = round2(Math.max(0, subtotal - discountAmount));
  const netServices = Math.max(
    0,
    servicesSubtotal - Math.min(servicesSubtotal, discountAmount)
  );

  let barberCommissionAmount = 0;
  if (barber.commissionType === "fixed" && serviceRows.length > 0) {
    barberCommissionAmount = round2(Number(barber.serviceCommissionValue));
  } else if (barber.commissionType === "percentage") {
    const srvComm =
      netServices * (Number(barber.serviceCommissionValue) / 100);
    const prodComm =
      productsSubtotal * (Number(barber.productCommissionRate) / 100);
    barberCommissionAmount = round2(srvComm + prodComm);
  }

  const [createdOrder] = await db
    .insert(orders)
    .values({
      branchId: input.branchId,
      appointmentId: input.appointmentId,
      clientId: clientDto?.id ?? null,
      barberProfileId: barber.id,
      createdByUserId: ctx.userId,
      subtotal: subtotal.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      discountReason,
      total: total.toFixed(2),
      paymentMethod: input.paymentMethod,
      barberCommissionAmount: barberCommissionAmount.toFixed(2),
      status: "completed",
    })
    .returning({ id: orders.id });

  const itemValues = [
    ...serviceRows.map((s) => ({
      orderId: createdOrder.id,
      itemType: "service",
      serviceId: s.id,
      productId: null,
      description: s.name,
      quantity: 1,
      unitCostSnapshot: "0.00",
      unitPriceSnapshot: s.price,
      lineTotal: s.price,
    })),
    ...productRows.map((p) => {
      const qty = productQtyMap.get(p.id) ?? 1;
      const lineTotal = round2(Number(p.salePrice) * qty).toFixed(2);
      return {
        orderId: createdOrder.id,
        itemType: "product",
        serviceId: null,
        productId: p.id,
        description: p.name,
        quantity: qty,
        unitCostSnapshot: p.costPrice,
        unitPriceSnapshot: p.salePrice,
        lineTotal,
      };
    }),
  ];

  await db.insert(orderItems).values(itemValues);

  if (input.appointmentId) {
    await db
      .update(appointments)
      .set({ status: "completed" })
      .where(
        and(
          eq(appointments.id, input.appointmentId),
          eq(appointments.branchId, input.branchId)
        )
      );
  }

  // Descontar inventario y registrar Kardex de venta
  for (const prod of productRows) {
    const qty = productQtyMap.get(prod.id) ?? 0;
    await db
      .update(branchInventory)
      .set({
        quantity: sql`${branchInventory.quantity} - ${qty}`,
      })
      .where(
        and(
          eq(branchInventory.branchId, input.branchId),
          eq(branchInventory.productId, prod.id)
        )
      );

    await db.insert(inventoryMovements).values({
      branchId: input.branchId,
      productId: prod.id,
      type: "sale",
      quantityDelta: -qty,
      unitCostSnapshot: prod.costPrice,
      performedByUserId: ctx.userId,
      notes: `Venta en caja (ticket ${createdOrder.id.slice(0, 8)})`,
    });
  }

  let stampsEarned = 0;
  let newClientStamps = clientDto?.loyaltyStamps ?? 0;
  let referralRewarded = false;

  if (clientDto) {
    stampsEarned = serviceRows.reduce((sum, s) => sum + s.stampsAwarded, 0);
    const cycleMax = promo?.stampsCycleMax ?? 9;
    newClientStamps = clientDto.loyaltyStamps + stampsEarned;

    if (redeemedTier && redeemedTier.stampsRequired >= cycleMax) {
      newClientStamps = Math.max(0, newClientStamps - cycleMax);
    }

    await db
      .update(users)
      .set({
        loyaltyStamps: newClientStamps,
        totalVisits: sql`${users.totalVisits} + 1`,
      })
      .where(eq(users.id, clientDto.id));

    if (stampsEarned > 0) {
      await db.insert(loyaltyLedger).values({
        clientId: clientDto.id,
        branchId: input.branchId,
        orderId: createdOrder.id,
        type: "stamp_earned",
        stampsDelta: stampsEarned,
        scannedByUserId: ctx.userId,
        notes: `Caja QR (+${stampsEarned} ${stampsEarned === 1 ? "sello" : "sellos"})`,
      });
    }

    if (redeemedTier) {
      await db.insert(loyaltyLedger).values({
        clientId: clientDto.id,
        branchId: input.branchId,
        orderId: createdOrder.id,
        loyaltyTierId: redeemedTier.id,
        type: "reward_redeemed",
        stampsDelta: 0,
        scannedByUserId: ctx.userId,
        notes: `Canje: ${redeemedTier.name}`,
      });
    }

    if (redeemedBirthday) {
      await db.insert(loyaltyLedger).values({
        clientId: clientDto.id,
        branchId: input.branchId,
        orderId: createdOrder.id,
        type: "birthday_redeemed",
        stampsDelta: 0,
        scannedByUserId: ctx.userId,
        notes: `Descuento mes de cumpleaños (${clientDto.birthdayDiscountPercent}% OFF)`,
      });
    }

    // Liberar bono de referido al completar primera visita pagada
    const [pendingRef] = await db
      .select({
        id: referrals.id,
        referrerId: referrals.referrerId,
      })
      .from(referrals)
      .where(
        and(
          eq(referrals.referredUserId, clientDto.id),
          eq(referrals.status, "pending_first_visit")
        )
      )
      .limit(1);

    if (pendingRef) {
      await db
        .update(referrals)
        .set({
          status: "rewarded",
          qualifyingOrderId: createdOrder.id,
          rewardedAt: new Date(),
        })
        .where(eq(referrals.id, pendingRef.id));

      await db
        .update(users)
        .set({
          loyaltyStamps: sql`${users.loyaltyStamps} + 1`,
        })
        .where(eq(users.id, pendingRef.referrerId));

      await db.insert(loyaltyLedger).values({
        clientId: pendingRef.referrerId,
        branchId: input.branchId,
        orderId: createdOrder.id,
        type: "referral_bonus",
        stampsDelta: 1,
        scannedByUserId: ctx.userId,
        notes: `Bono por primera visita de ${clientDto.fullName}`,
      });
      referralRewarded = true;
    }
  }

  return {
    orderId: createdOrder.id,
    total: total.toFixed(2),
    stampsEarned,
    newClientStamps,
    referralRewarded,
  };
}
