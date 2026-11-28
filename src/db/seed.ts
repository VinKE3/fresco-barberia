import "./load-env";
import { eq } from "drizzle-orm";
import { closeDb, db } from "./index";
import {
  appointments,
  barberProfiles,
  barberSchedules,
  branches,
  branchExpenses,
  branchInventory,
  branchScheduleOverrides,
  branchSchedules,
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
} from "./schema";
import { hashPassword } from "@/lib/security/password";

function formatDateYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function atLimaTime(base: Date, hour: number, minute: number): Date {
  const ymd = formatDateYmd(base);
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return new Date(`${ymd}T${hh}:${mm}:00-05:00`);
}

async function resetAllData() {
  await db.delete(cashRegisterClosures);
  await db.delete(branchExpenses);
  await db.delete(loyaltyLedger);
  await db.delete(referrals);
  await db.delete(orderItems);
  await db.delete(orders);
  await db.delete(appointments);
  await db.delete(inventoryMovements);
  await db.delete(branchInventory);
  await db.delete(products);
  await db.delete(services);
  await db.delete(barberSchedules);
  await db.delete(barberProfiles);
  await db.delete(users);
  await db.delete(branchScheduleOverrides);
  await db.delete(branchSchedules);
  await db.delete(branches);
  await db.delete(loyaltyTiers);
  await db.delete(promoSettings);
}

async function seed() {
  const shouldReset = process.argv.includes("--reset");

  if (shouldReset) {
    console.log("🧹 Reiniciando base de datos...");
    await resetAllData();
  } else {
    const existingBranches = await db.select({ id: branches.id }).from(branches).limit(1);
    if (existingBranches.length > 0) {
      console.log(
        "ℹ️ La base de datos ya tiene datos iniciales. Usa `npm run db:seed -- --reset` para reiniciar."
      );
      return;
    }
  }

  console.log("🌱 Sembrando datos iniciales de Fresco Barbería (VES y VMT)...");

  // 1. Sedes
  const [vesBranch, vmtBranch] = await db
    .insert(branches)
    .values([
      {
        name: "Fresco Barbería - Villa El Salvador",
        slug: "ves",
        address: "Av. César Vallejo Sector 2 Grupo 14 Mz. B Lt. 8",
        district: "Villa El Salvador",
        phone: "+51987654101",
      },
      {
        name: "Fresco Barbería - Villa María del Triunfo",
        slug: "vmt",
        address: "Av. Pachacútec Cdra. 24 (frente al paradero Hogar)",
        district: "Villa María del Triunfo",
        phone: "+51987654102",
      },
    ])
    .returning();

  // 2. Horarios semanales (0=Dom ... 6=Sáb)
  const weeklyRows = [vesBranch.id, vmtBranch.id].flatMap((branchId) =>
    [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
      branchId,
      dayOfWeek,
      isOpen: true,
      openTime: dayOfWeek === 0 ? "10:00:00" : "09:00:00",
      closeTime: dayOfWeek === 0 ? "19:00:00" : "21:00:00",
      breakStart: "13:30:00",
      breakEnd: "14:30:00",
    }))
  );
  await db.insert(branchSchedules).values(weeklyRows);

  // 3. Excepciones por feriados
  await db.insert(branchScheduleOverrides).values([
    {
      branchId: vesBranch.id,
      date: "2026-12-25",
      isOpen: true,
      openTime: "09:00:00",
      closeTime: "13:00:00",
      reason: "Navidad - Atención hasta mediodía",
    },
    {
      branchId: vmtBranch.id,
      date: "2026-12-25",
      isOpen: false,
      openTime: null,
      closeTime: null,
      reason: "Navidad - Sede cerrada",
    },
    {
      branchId: vesBranch.id,
      date: "2027-01-01",
      isOpen: false,
      openTime: null,
      closeTime: null,
      reason: "Año Nuevo - Cerrado",
    },
    {
      branchId: vmtBranch.id,
      date: "2027-01-01",
      isOpen: false,
      openTime: null,
      closeTime: null,
      reason: "Año Nuevo - Cerrado",
    },
  ]);

  // 4. Staff (Dueño-barbero, Cuñado encargado-barbero, Barbero adicional)
  const staffPasswordHash = await hashPassword("Fresco2026!");
  const clientPasswordHash = await hashPassword("Cliente2026!");

  const [diegoUser, mateoUser, brayanUser] = await db
    .insert(users)
    .values([
      {
        username: "diego",
        fullName: "Diego Quispe (Dueño)",
        email: "diego@frescobarberia.pe",
        whatsapp: "+51999111001",
        passwordHash: staffPasswordHash,
        role: "owner",
        branchId: vesBranch.id,
        birthDate: "1992-05-14",
        qrCodeToken: "QR-FRESCO-STAFF-DIEGO-01",
        referralCode: "DIEGO-VES",
      },
      {
        username: "mateo",
        fullName: "Mateo Huamán (Cuñado / Encargado VMT)",
        email: "mateo@frescobarberia.pe",
        whatsapp: "+51999111002",
        passwordHash: staffPasswordHash,
        role: "manager",
        branchId: vmtBranch.id,
        birthDate: "1995-08-21",
        qrCodeToken: "QR-FRESCO-STAFF-MATEO-02",
        referralCode: "MATEO-VMT",
      },
      {
        username: "brayan",
        fullName: "Brayan Paredes",
        email: "brayan@frescobarberia.pe",
        whatsapp: "+51999111003",
        passwordHash: staffPasswordHash,
        role: "barber",
        branchId: vesBranch.id,
        birthDate: "1998-03-10",
        qrCodeToken: "QR-FRESCO-STAFF-BRAYAN-03",
        referralCode: "BRAYAN-VES",
      },
    ])
    .returning();

  const [diegoBarber, mateoBarber, brayanBarber] = await db
    .insert(barberProfiles)
    .values([
      {
        userId: diegoUser.id,
        primaryBranchId: vesBranch.id,
        displayName: "Diego",
        specialty: "Degradados, navaja y ondulado",
        commissionType: "none",
        serviceCommissionValue: "0.00",
        productCommissionRate: "0.00",
      },
      {
        userId: mateoUser.id,
        primaryBranchId: vmtBranch.id,
        displayName: "Mateo",
        specialty: "Fade urbano, barba y diseño",
        commissionType: "percentage",
        serviceCommissionValue: "40.00",
        productCommissionRate: "10.00",
      },
      {
        userId: brayanUser.id,
        primaryBranchId: vesBranch.id,
        displayName: "Brayan",
        specialty: "Taper fade, freestyle y ondulado",
        commissionType: "percentage",
        serviceCommissionValue: "40.00",
        productCommissionRate: "10.00",
      },
    ])
    .returning();

  const barberScheduleRows = [
    { profileId: diegoBarber.id, branchId: vesBranch.id },
    { profileId: mateoBarber.id, branchId: vmtBranch.id },
    { profileId: brayanBarber.id, branchId: vesBranch.id },
  ].flatMap(({ profileId, branchId }) =>
    [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
      barberProfileId: profileId,
      branchId,
      dayOfWeek,
      isWorking: dayOfWeek !== 1, // descansan lunes por turno o trabajan todos menos lunes
      startTime: dayOfWeek === 0 ? "10:00:00" : "09:00:00",
      endTime: dayOfWeek === 0 ? "19:00:00" : "21:00:00",
    }))
  );
  // Diego también atiende los lunes para cubrir apertura
  for (const row of barberScheduleRows) {
    if (row.barberProfileId === diegoBarber.id && row.dayOfWeek === 1) {
      row.isWorking = true;
    }
  }
  await db.insert(barberSchedules).values(barberScheduleRows);

  // 5. Clientes (incluye 2 cumpleañeros en el mes actual)
  const now = new Date();
  const currentMonth = String(now.getMonth() + 1).padStart(2, "0");

  const [cCarlos, cRenzo, cLuis, cSebas, cJair, cFranco] = await db
    .insert(users)
    .values([
      {
        username: "carlos_ves",
        fullName: "Carlos Mendoza",
        email: "carlos.mendoza@gmail.com",
        whatsapp: "+51988201001",
        passwordHash: clientPasswordHash,
        role: "client",
        branchId: vesBranch.id,
        birthDate: `1997-${currentMonth}-12`, // cumpleañero del mes
        qrCodeToken: "QR-FRESCO-CLI-CARLOS-101",
        referralCode: "CARLOS26",
        loyaltyStamps: 3,
        totalVisits: 3,
      },
      {
        username: "renzo_vmt",
        fullName: "Renzo Ccahuana",
        email: "renzo.ccahuana@gmail.com",
        whatsapp: "+51988201002",
        passwordHash: clientPasswordHash,
        role: "client",
        branchId: vmtBranch.id,
        birthDate: `1999-${currentMonth}-24`, // cumpleañero del mes
        qrCodeToken: "QR-FRESCO-CLI-RENZO-102",
        referralCode: "RENZO26",
        loyaltyStamps: 6,
        totalVisits: 6,
      },
      {
        username: "luis_fade",
        fullName: "Luis Ángel Rojas",
        email: "luis.rojas@gmail.com",
        whatsapp: "+51988201003",
        passwordHash: clientPasswordHash,
        role: "client",
        branchId: vesBranch.id,
        birthDate: "1994-02-18",
        qrCodeToken: "QR-FRESCO-CLI-LUIS-103",
        referralCode: "LUIS26",
        loyaltyStamps: 8,
        totalVisits: 8,
      },
      {
        username: "sebas_vmt",
        fullName: "Sebastián Torres",
        email: "sebas.torres@gmail.com",
        whatsapp: "+51988201004",
        passwordHash: clientPasswordHash,
        role: "client",
        branchId: vmtBranch.id,
        birthDate: "2001-07-09",
        qrCodeToken: "QR-FRESCO-CLI-SEBAS-104",
        referralCode: "SEBAS26",
        loyaltyStamps: 5,
        totalVisits: 5,
      },
      {
        username: "jair_ves",
        fullName: "Jair Condori",
        email: "jair.condori@gmail.com",
        whatsapp: "+51988201005",
        passwordHash: clientPasswordHash,
        role: "client",
        branchId: vesBranch.id,
        birthDate: "2000-09-30",
        qrCodeToken: "QR-FRESCO-CLI-JAIR-105",
        referralCode: "JAIR26",
        loyaltyStamps: 2,
        totalVisits: 2,
      },
      {
        username: "franco_new",
        fullName: "Franco Salazar",
        email: "franco.salazar@gmail.com",
        whatsapp: "+51988201006",
        passwordHash: clientPasswordHash,
        role: "client",
        branchId: vmtBranch.id,
        birthDate: "2003-04-05",
        qrCodeToken: "QR-FRESCO-CLI-FRANCO-106",
        referralCode: "FRANCO26",
        loyaltyStamps: 0,
        totalVisits: 0,
      },
    ])
    .returning();

  // Enlazar referidos: Jair fue referido por Carlos (ya premiado); Franco por Renzo (pendiente 1ra visita)
  await db
    .update(users)
    .set({ referredByUserId: cCarlos.id })
    .where(eqId(cJair.id));
  await db
    .update(users)
    .set({ referredByUserId: cRenzo.id })
    .where(eqId(cFranco.id));

  // 6. Servicios
  const [srvClasico, srvFade, srvCorteBarba, srvBarba, srvOndulado, srvHidratacion] =
    await db
      .insert(services)
      .values([
        {
          name: "Corte Clásico",
          slug: "corte-clasico",
          description: "Corte tradicional a tijera o máquina + lavado rápido.",
          category: "corte",
          price: "25.00",
          durationMinutes: 30,
          stampsAwarded: 1,
        },
        {
          name: "Fade / Degradado",
          slug: "fade-degradado",
          description: "Low, mid o high fade con acabado a navaja y styling.",
          category: "corte",
          price: "30.00",
          durationMinutes: 40,
          stampsAwarded: 1,
        },
        {
          name: "Corte + Barba",
          slug: "corte-barba",
          description: "Degradado o clásico + perfilado de barba con toalla tibia.",
          category: "combo",
          price: "45.00",
          durationMinutes: 60,
          stampsAwarded: 1,
        },
        {
          name: "Barba y Cejas",
          slug: "barba-cejas",
          description: "Perfilado completo con navaja y bálsamo hidratante.",
          category: "barba",
          price: "20.00",
          durationMinutes: 25,
          stampsAwarded: 1,
        },
        {
          name: "Ondulado Permanente",
          slug: "ondulado-permanente",
          description: "Rizado/ondulado profesional con tratamiento protector.",
          category: "tratamiento",
          price: "95.00",
          durationMinutes: 110,
          stampsAwarded: 2,
        },
        {
          name: "Hidratación Capilar",
          slug: "hidratacion-capilar",
          description: "Limpieza profunda + mascarilla nutritiva para cabello tratado.",
          category: "tratamiento",
          price: "70.00",
          durationMinutes: 75,
          stampsAwarded: 1,
        },
      ])
      .returning();

  // 7. Productos (4 Venta directa vs 4 Consumo interno)
  const [
    prodPolvo,
    prodCera,
    prodAceite,
    prodPomada,
    prodGelInterno,
    prodShampooInterno,
    prodOndulador,
    prodCuelloTalco,
  ] = await db
    .insert(products)
    .values([
      {
        sku: "RET-POLVO-01",
        name: "Polvo Texturizador Mate 20g",
        brand: "Uppercut",
        category: "Styling",
        usageType: "retail",
        unit: "frasco",
        costPrice: "18.00",
        salePrice: "35.00",
      },
      {
        sku: "RET-CERA-02",
        name: "Cera Mate Fijación Fuerte 100g",
        brand: "Nish Man",
        category: "Styling",
        usageType: "retail",
        unit: "pote",
        costPrice: "20.00",
        salePrice: "38.00",
      },
      {
        sku: "RET-ACEITE-03",
        name: "Aceite Nutritivo para Barba 30ml",
        brand: "Reuzel",
        category: "Barba",
        usageType: "retail",
        unit: "gotero",
        costPrice: "22.00",
        salePrice: "42.00",
      },
      {
        sku: "RET-POMADA-04",
        name: "Pomada Base Agua Brillo Medio 115g",
        brand: "Suavecito",
        category: "Styling",
        usageType: "retail",
        unit: "pote",
        costPrice: "24.00",
        salePrice: "45.00",
      },
      {
        sku: "INT-GEL-01",
        name: "Gel Fijador Profesional 1L (Uso Salón)",
        brand: "Barber Line",
        category: "Insumo Salón",
        usageType: "internal_use",
        unit: "litro",
        costPrice: "16.00",
        salePrice: "0.00",
      },
      {
        sku: "INT-SHAMP-02",
        name: "Shampoo Post-Ondulado 1L (Uso Salón)",
        brand: "Keratin Pro",
        category: "Ondulados",
        usageType: "internal_use",
        unit: "litro",
        costPrice: "28.00",
        salePrice: "0.00",
      },
      {
        sku: "INT-ONDUL-03",
        name: "Kit Líquido Ondulador + Neutralizante",
        brand: "WaveLab",
        category: "Ondulados",
        usageType: "internal_use",
        unit: "kit",
        costPrice: "34.00",
        salePrice: "0.00",
      },
      {
        sku: "INT-DESC-04",
        name: "Pack Cuellos Desechables + Talco Barber",
        brand: "Fresco Supply",
        category: "Descartables",
        usageType: "internal_use",
        unit: "pack",
        costPrice: "14.00",
        salePrice: "0.00",
      },
    ])
    .returning();

  // 8. Stock por sede (incluye 2 productos en alerta <= minStock)
  await db.insert(branchInventory).values([
    { branchId: vesBranch.id, productId: prodPolvo.id, quantity: 12, minStock: 4 },
    { branchId: vmtBranch.id, productId: prodPolvo.id, quantity: 2, minStock: 4 }, // stock bajo
    { branchId: vesBranch.id, productId: prodCera.id, quantity: 9, minStock: 3 },
    { branchId: vmtBranch.id, productId: prodCera.id, quantity: 7, minStock: 3 },
    { branchId: vesBranch.id, productId: prodAceite.id, quantity: 5, minStock: 2 },
    { branchId: vmtBranch.id, productId: prodAceite.id, quantity: 4, minStock: 2 },
    { branchId: vesBranch.id, productId: prodPomada.id, quantity: 8, minStock: 3 },
    { branchId: vmtBranch.id, productId: prodPomada.id, quantity: 6, minStock: 3 },
    { branchId: vesBranch.id, productId: prodGelInterno.id, quantity: 5, minStock: 2 },
    { branchId: vmtBranch.id, productId: prodGelInterno.id, quantity: 4, minStock: 2 },
    { branchId: vesBranch.id, productId: prodShampooInterno.id, quantity: 1, minStock: 2 }, // stock bajo
    { branchId: vmtBranch.id, productId: prodShampooInterno.id, quantity: 3, minStock: 2 },
    { branchId: vesBranch.id, productId: prodOndulador.id, quantity: 6, minStock: 2 },
    { branchId: vmtBranch.id, productId: prodOndulador.id, quantity: 5, minStock: 2 },
    { branchId: vesBranch.id, productId: prodCuelloTalco.id, quantity: 10, minStock: 3 },
    { branchId: vmtBranch.id, productId: prodCuelloTalco.id, quantity: 8, minStock: 3 },
  ]);

  // 9. Movimientos de Kardex (compras, consumo interno y transferencia VES -> VMT)
  await db.insert(inventoryMovements).values([
    {
      branchId: vesBranch.id,
      productId: prodPolvo.id,
      type: "purchase",
      quantityDelta: 15,
      unitCostSnapshot: "18.00",
      performedByUserId: diegoUser.id,
      notes: "Compra mayorista inicial para VES",
    },
    {
      branchId: vesBranch.id,
      productId: prodPolvo.id,
      type: "transfer_out",
      quantityDelta: -3,
      unitCostSnapshot: "18.00",
      relatedBranchId: vmtBranch.id,
      performedByUserId: diegoUser.id,
      notes: "Envío de stock de respaldo hacia sede VMT",
    },
    {
      branchId: vmtBranch.id,
      productId: prodPolvo.id,
      type: "transfer_in",
      quantityDelta: 3,
      unitCostSnapshot: "18.00",
      relatedBranchId: vesBranch.id,
      performedByUserId: mateoUser.id,
      notes: "Recepción desde sede VES",
    },
    {
      branchId: vesBranch.id,
      productId: prodShampooInterno.id,
      type: "internal_consumption",
      quantityDelta: -2,
      unitCostSnapshot: "28.00",
      performedByUserId: brayanUser.id,
      notes: "Uso en estaciones de lavado para ondulados",
    },
    {
      branchId: vmtBranch.id,
      productId: prodGelInterno.id,
      type: "internal_consumption",
      quantityDelta: -1,
      unitCostSnapshot: "16.00",
      performedByUserId: mateoUser.id,
      notes: "Reposición estación 1 y 2 VMT",
    },
  ]);

  // 10. Reglas de Fidelización y Cuponera
  await db.insert(promoSettings).values({
    key: "default",
    birthdayDiscountPercent: 15,
    birthdayMaxUsesPerYear: 1,
    referralRewardType: "fixed_discount",
    referralRewardValue: "10.00",
    allowStackingPromos: false,
    stampsCycleMax: 9,
  });

  const [tier3, tier6] = await db
    .insert(loyaltyTiers)
    .values([
      {
        name: "10% OFF en tu 3er sello",
        stampsRequired: 3,
        rewardType: "percentage_discount",
        rewardValue: "10.00",
        description: "10% de descuento en cualquier corte o servicio.",
      },
      {
        name: "25% OFF o Lavado Premium (6 sellos)",
        stampsRequired: 6,
        rewardType: "percentage_discount",
        rewardValue: "25.00",
        description: "25% de descuento en tu servicio favorito.",
      },
      {
        name: "Corte Clásico Gratis (9 sellos)",
        stampsRequired: 9,
        rewardType: "free_service",
        rewardValue: "100.00",
        description: "Un Corte Clásico gratis al completar la cuponera.",
      },
    ])
    .returning();

  // 11. Turnos (hoy y mañana en VES y VMT)
  const today = new Date();
  const tomorrow = addDays(today, 1);

  const [apptCompletedVes, apptCompletedVmt] = await db
    .insert(appointments)
    .values([
      {
        branchId: vesBranch.id,
        barberProfileId: diegoBarber.id,
        clientId: cCarlos.id,
        serviceId: srvFade.id,
        scheduledStart: atLimaTime(today, 10, 0),
        scheduledEnd: atLimaTime(today, 10, 40),
        status: "completed",
        source: "web",
        notes: "Mid fade con navaja",
      },
      {
        branchId: vmtBranch.id,
        barberProfileId: mateoBarber.id,
        clientId: cRenzo.id,
        serviceId: srvOndulado.id,
        scheduledStart: atLimaTime(today, 11, 0),
        scheduledEnd: atLimaTime(today, 12, 50),
        status: "completed",
        source: "web",
        notes: "Ondulado natural + shampoo post",
      },
      {
        branchId: vesBranch.id,
        barberProfileId: brayanBarber.id,
        clientId: cLuis.id,
        serviceId: srvCorteBarba.id,
        scheduledStart: atLimaTime(today, 17, 0),
        scheduledEnd: atLimaTime(today, 18, 0),
        status: "confirmed",
        source: "web",
      },
      {
        branchId: vmtBranch.id,
        barberProfileId: mateoBarber.id,
        clientId: null,
        walkInName: "Kevin Paredes (Al paso)",
        walkInPhone: "+51977333444",
        serviceId: srvClasico.id,
        scheduledStart: atLimaTime(today, 16, 0),
        scheduledEnd: atLimaTime(today, 16, 30),
        status: "confirmed",
        source: "walk_in",
        notes: "Cliente llegó directo a recepción VMT",
      },
      {
        branchId: vesBranch.id,
        barberProfileId: diegoBarber.id,
        clientId: cJair.id,
        serviceId: srvHidratacion.id,
        scheduledStart: atLimaTime(tomorrow, 15, 0),
        scheduledEnd: atLimaTime(tomorrow, 16, 15),
        status: "pending",
        source: "web",
      },
      {
        branchId: vmtBranch.id,
        barberProfileId: mateoBarber.id,
        clientId: cFranco.id,
        serviceId: srvFade.id,
        scheduledStart: atLimaTime(tomorrow, 11, 30),
        scheduledEnd: atLimaTime(tomorrow, 12, 10),
        status: "confirmed",
        source: "web",
        notes: "Primera visita con código de referido de Renzo",
      },
    ])
    .returning();

  // 12. Órdenes / Tickets de cobro (Yape, Plin, Efectivo, Tarjeta)
  const yesterday = addDays(today, -1);

  const [orderVes1, orderVmt1, orderVes2, orderVmt2] = await db
    .insert(orders)
    .values([
      {
        branchId: vesBranch.id,
        appointmentId: apptCompletedVes.id,
        clientId: cCarlos.id,
        barberProfileId: diegoBarber.id,
        createdByUserId: diegoUser.id,
        subtotal: "65.00",
        discountAmount: "3.00",
        discountReason: "Cuponera 3 sellos (10% OFF en servicio)",
        total: "62.00",
        paymentMethod: "yape",
        barberCommissionAmount: "0.00",
        paidAt: atLimaTime(today, 10, 45),
      },
      {
        branchId: vmtBranch.id,
        appointmentId: apptCompletedVmt.id,
        clientId: cRenzo.id,
        barberProfileId: mateoBarber.id,
        createdByUserId: mateoUser.id,
        subtotal: "133.00",
        discountAmount: "23.75",
        discountReason: "Cuponera 6 sellos (25% OFF en servicio)",
        total: "109.25",
        paymentMethod: "plin",
        barberCommissionAmount: "32.30",
        paidAt: atLimaTime(today, 12, 55),
      },
      {
        branchId: vesBranch.id,
        clientId: cJair.id,
        barberProfileId: brayanBarber.id,
        createdByUserId: diegoUser.id,
        subtotal: "45.00",
        discountAmount: "10.00",
        discountReason: "Bono primera visita por referido",
        total: "35.00",
        paymentMethod: "cash",
        barberCommissionAmount: "14.00",
        paidAt: atLimaTime(yesterday, 18, 20),
      },
      {
        branchId: vmtBranch.id,
        clientId: cSebas.id,
        barberProfileId: mateoBarber.id,
        createdByUserId: mateoUser.id,
        subtotal: "62.00",
        discountAmount: "0.00",
        total: "62.00",
        paymentMethod: "card",
        barberCommissionAmount: "12.20",
        paidAt: atLimaTime(yesterday, 19, 10),
      },
    ])
    .returning();

  await db.insert(orderItems).values([
    {
      orderId: orderVes1.id,
      itemType: "service",
      serviceId: srvFade.id,
      description: "Fade / Degradado",
      quantity: 1,
      unitCostSnapshot: "0.00",
      unitPriceSnapshot: "30.00",
      lineTotal: "30.00",
    },
    {
      orderId: orderVes1.id,
      itemType: "product",
      productId: prodPolvo.id,
      description: "Polvo Texturizador Mate 20g",
      quantity: 1,
      unitCostSnapshot: "18.00",
      unitPriceSnapshot: "35.00",
      lineTotal: "35.00",
    },
    {
      orderId: orderVmt1.id,
      itemType: "service",
      serviceId: srvOndulado.id,
      description: "Ondulado Permanente",
      quantity: 1,
      unitCostSnapshot: "0.00",
      unitPriceSnapshot: "95.00",
      lineTotal: "95.00",
    },
    {
      orderId: orderVmt1.id,
      itemType: "product",
      productId: prodCera.id,
      description: "Cera Mate Fijación Fuerte 100g",
      quantity: 1,
      unitCostSnapshot: "20.00",
      unitPriceSnapshot: "38.00",
      lineTotal: "38.00",
    },
    {
      orderId: orderVes2.id,
      itemType: "service",
      serviceId: srvCorteBarba.id,
      description: "Corte + Barba",
      quantity: 1,
      unitCostSnapshot: "0.00",
      unitPriceSnapshot: "45.00",
      lineTotal: "45.00",
    },
    {
      orderId: orderVmt2.id,
      itemType: "service",
      serviceId: srvBarba.id,
      description: "Barba y Cejas",
      quantity: 1,
      unitCostSnapshot: "0.00",
      unitPriceSnapshot: "20.00",
      lineTotal: "20.00",
    },
    {
      orderId: orderVmt2.id,
      itemType: "product",
      productId: prodAceite.id,
      description: "Aceite Nutritivo para Barba 30ml",
      quantity: 1,
      unitCostSnapshot: "22.00",
      unitPriceSnapshot: "42.00",
      lineTotal: "42.00",
    },
  ]);

  // 13. Historial de fidelización (QR scans) y Referidos
  await db.insert(loyaltyLedger).values([
    {
      clientId: cCarlos.id,
      branchId: vesBranch.id,
      orderId: orderVes1.id,
      type: "stamp_earned",
      stampsDelta: 1,
      scannedByUserId: diegoUser.id,
      notes: "Escaneo QR tras Fade en VES",
    },
    {
      clientId: cCarlos.id,
      branchId: vesBranch.id,
      orderId: orderVes1.id,
      loyaltyTierId: tier3.id,
      type: "reward_redeemed",
      stampsDelta: 0,
      scannedByUserId: diegoUser.id,
      notes: "Canje automático nivel 3 sellos (10% OFF)",
    },
    {
      clientId: cRenzo.id,
      branchId: vmtBranch.id,
      orderId: orderVmt1.id,
      type: "stamp_earned",
      stampsDelta: 2,
      scannedByUserId: mateoUser.id,
      notes: "Escaneo QR tras Ondulado Permanente en VMT",
    },
    {
      clientId: cRenzo.id,
      branchId: vmtBranch.id,
      orderId: orderVmt1.id,
      loyaltyTierId: tier6.id,
      type: "reward_redeemed",
      stampsDelta: 0,
      scannedByUserId: mateoUser.id,
      notes: "Canje nivel 6 sellos (25% OFF)",
    },
    {
      clientId: cCarlos.id,
      branchId: vesBranch.id,
      orderId: orderVes2.id,
      type: "referral_bonus",
      stampsDelta: 1,
      scannedByUserId: diegoUser.id,
      notes: "Bono por primera visita de su referido Jair Condori",
    },
  ]);

  await db.insert(referrals).values([
    {
      referrerId: cCarlos.id,
      referredUserId: cJair.id,
      status: "rewarded",
      qualifyingOrderId: orderVes2.id,
      rewardedAt: atLimaTime(yesterday, 18, 25),
    },
    {
      referrerId: cRenzo.id,
      referredUserId: cFranco.id,
      status: "pending_first_visit",
    },
  ]);

  // 14. Gastos operativos por sede y arqueo de caja de ayer
  const todayYmd = formatDateYmd(today);
  const yesterdayYmd = formatDateYmd(yesterday);

  await db.insert(branchExpenses).values([
    {
      branchId: vesBranch.id,
      category: "rent",
      description: "Alquiler mensual local Villa El Salvador (prorrateo)",
      amount: "1200.00",
      expenseDate: todayYmd,
      recordedByUserId: diegoUser.id,
    },
    {
      branchId: vesBranch.id,
      category: "utilities",
      description: "Recibo de luz e internet fibra VES",
      amount: "210.00",
      expenseDate: yesterdayYmd,
      recordedByUserId: diegoUser.id,
    },
    {
      branchId: vmtBranch.id,
      category: "rent",
      description: "Alquiler local Villa María del Triunfo",
      amount: "1050.00",
      expenseDate: todayYmd,
      recordedByUserId: mateoUser.id,
    },
    {
      branchId: vmtBranch.id,
      category: "marketing",
      description: "Pauta TikTok / Instagram Ads zona Sur",
      amount: "150.00",
      expenseDate: yesterdayYmd,
      recordedByUserId: diegoUser.id,
    },
  ]);

  await db.insert(cashRegisterClosures).values([
    {
      branchId: vesBranch.id,
      closureDate: yesterdayYmd,
      expectedCash: "35.00",
      countedCash: "35.00",
      difference: "0.00",
      digitalTotal: "0.00",
      notes: "Cierre cuadrado sin observaciones",
      closedByUserId: diegoUser.id,
    },
  ]);

  console.log(
    "✅ Seed completado: 2 sedes, 3 barberos/staff, 6 clientes, 6 servicios, 8 productos, 6 turnos, 4 tickets, gastos y reglas de fidelización."
  );
}

function eqId(id: string) {
  return eq(users.id, id);
}

seed()
  .catch((err) => {
    console.error("❌ Error ejecutando seed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
