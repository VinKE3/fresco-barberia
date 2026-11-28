import { and, asc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  barberProfiles,
  branches,
  services,
  users,
} from "@/db/schema";
import { getLimaTodayInfo } from "@/features/appointments/services/availability.service";
import type { SessionPayload } from "@/lib/security/crypto";
import type {
  CreateWalkInInput,
  UpdateAppointmentStatusInput,
} from "../schemas/agenda.schemas";

export async function resolveAllowedBranches(
  ctx: SessionPayload,
  requestedBranchId?: string
) {
  const allActive = await db
    .select({
      id: branches.id,
      name: branches.name,
      district: branches.district,
      slug: branches.slug,
    })
    .from(branches)
    .where(eq(branches.isActive, true))
    .orderBy(asc(branches.name));

  const allowedBranches =
    ctx.role === "owner" || !ctx.branchId
      ? allActive
      : allActive.filter((b) => b.id === ctx.branchId);

  const selectedBranchId =
    requestedBranchId && allowedBranches.some((b) => b.id === requestedBranchId)
      ? requestedBranchId
      : allowedBranches[0]?.id ?? "";

  return { allowedBranches, allActive, selectedBranchId };
}

export function assertCanOperateBranch(ctx: SessionPayload, branchId: string) {
  if (ctx.role === "owner") return;
  if (ctx.branchId && ctx.branchId === branchId) return;
  throw new Error("No tienes permisos para operar en esta sede.");
}

export async function getDailyAgendaData(
  ctx: SessionPayload,
  branchIdParam?: string,
  dateParam?: string
) {
  const limaNow = getLimaTodayInfo();
  const selectedDate =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
      ? dateParam
      : limaNow.dateYmd;

  const { allowedBranches, selectedBranchId } = await resolveAllowedBranches(
    ctx,
    branchIdParam
  );

  const dayStart = new Date(`${selectedDate}T00:00:00-05:00`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  const [branchBarbers, activeServices, dayAppointments] = await Promise.all([
    selectedBranchId
      ? db
          .select({
            id: barberProfiles.id,
            displayName: barberProfiles.displayName,
            specialty: barberProfiles.specialty,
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
      })
      .from(services)
      .where(eq(services.isActive, true))
      .orderBy(asc(services.price)),
    selectedBranchId
      ? db
          .select({
            id: appointments.id,
            scheduledStart: appointments.scheduledStart,
            scheduledEnd: appointments.scheduledEnd,
            status: appointments.status,
            source: appointments.source,
            notes: appointments.notes,
            walkInName: appointments.walkInName,
            walkInPhone: appointments.walkInPhone,
            clientId: appointments.clientId,
            clientName: users.fullName,
            clientWhatsapp: users.whatsapp,
            clientStamps: users.loyaltyStamps,
            clientNoShows: users.noShowCount,
            barberId: barberProfiles.id,
            barberName: barberProfiles.displayName,
            serviceName: services.name,
            servicePrice: services.price,
            serviceDuration: services.durationMinutes,
          })
          .from(appointments)
          .leftJoin(users, eq(appointments.clientId, users.id))
          .innerJoin(
            barberProfiles,
            eq(appointments.barberProfileId, barberProfiles.id)
          )
          .innerJoin(services, eq(appointments.serviceId, services.id))
          .where(
            and(
              eq(appointments.branchId, selectedBranchId),
              gte(appointments.scheduledStart, dayStart),
              lt(appointments.scheduledStart, dayEnd)
            )
          )
          .orderBy(asc(appointments.scheduledStart))
      : Promise.resolve([]),
  ]);

  return {
    branches: allowedBranches,
    selectedBranchId,
    selectedDate,
    todayYmd: limaNow.dateYmd,
    currentTimeHm: `${String(Math.floor(limaNow.minutesOfDay / 60)).padStart(2, "0")}:${String(limaNow.minutesOfDay % 60).padStart(2, "0")}`,
    barbers: branchBarbers,
    services: activeServices,
    appointments: dayAppointments,
  };
}

export async function createWalkInAppointment(
  ctx: SessionPayload,
  input: CreateWalkInInput
) {
  assertCanOperateBranch(ctx, input.branchId);

  const [[service], [barber]] = await Promise.all([
    db
      .select({
        id: services.id,
        durationMinutes: services.durationMinutes,
      })
      .from(services)
      .where(and(eq(services.id, input.serviceId), eq(services.isActive, true)))
      .limit(1),
    db
      .select({ id: barberProfiles.id })
      .from(barberProfiles)
      .where(eq(barberProfiles.id, input.barberProfileId))
      .limit(1),
  ]);

  if (!service) throw new Error("El servicio elegido no existe.");
  if (!barber) throw new Error("El barbero elegido no existe.");

  const scheduledStart = new Date(`${input.date}T${input.startTime}:00-05:00`);
  const scheduledEnd = new Date(
    scheduledStart.getTime() + service.durationMinutes * 60_000
  );

  const [created] = await db
    .insert(appointments)
    .values({
      branchId: input.branchId,
      barberProfileId: input.barberProfileId,
      clientId: null,
      walkInName: input.walkInName.trim(),
      walkInPhone: input.walkInPhone.trim() || null,
      serviceId: input.serviceId,
      scheduledStart,
      scheduledEnd,
      status: input.startImmediately ? "in_progress" : "confirmed",
      source: "walk_in",
      notes: input.notes.trim() || null,
    })
    .returning({ id: appointments.id });

  return created;
}

export async function updateStaffAppointmentStatus(
  ctx: SessionPayload,
  input: UpdateAppointmentStatusInput
) {
  const [appt] = await db
    .select({
      id: appointments.id,
      branchId: appointments.branchId,
      clientId: appointments.clientId,
      status: appointments.status,
    })
    .from(appointments)
    .where(eq(appointments.id, input.appointmentId))
    .limit(1);

  if (!appt) {
    throw new Error("No se encontró el turno.");
  }

  assertCanOperateBranch(ctx, appt.branchId);

  await db
    .update(appointments)
    .set({
      status: input.status,
      cancelledReason:
        input.status === "cancelled"
          ? input.reason || "Cancelado por recepción"
          : null,
    })
    .where(eq(appointments.id, input.appointmentId));

  if (
    input.status === "no_show" &&
    appt.status !== "no_show" &&
    appt.clientId
  ) {
    await db
      .update(users)
      .set({
        noShowCount: sql`${users.noShowCount} + 1`,
      })
      .where(eq(users.id, appt.clientId));
  }

  return { appointmentId: appt.id, status: input.status };
}
