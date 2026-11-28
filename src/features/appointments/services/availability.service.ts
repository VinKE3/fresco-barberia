import { and, eq, gt, inArray, lt } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  barberProfiles,
  barberSchedules,
  branches,
  branchScheduleOverrides,
  branchSchedules,
  services,
} from "@/db/schema";
import type {
  AvailabilityQueryInput,
  CreateClientAppointmentInput,
} from "../schemas/appointment.schemas";

export type AvailabilityResult = {
  isOpen: boolean;
  isOverride: boolean;
  notice: string | null;
  openTime: string | null;
  closeTime: string | null;
  serviceDurationMinutes: number;
  slots: string[];
};

function timeToMinutes(timeValue: string): number {
  const [hh, mm] = timeValue.split(":").map(Number);
  return hh * 60 + mm;
}

function minutesToTime(minutes: number): string {
  const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mm = String(minutes % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function getLimaTodayInfo(): { dateYmd: string; minutesOfDay: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "00";

  const hour = Number(get("hour")) % 24;
  const minute = Number(get("minute"));

  return {
    dateYmd: `${get("year")}-${get("month")}-${get("day")}`,
    minutesOfDay: hour * 60 + minute,
  };
}

export async function getAvailableSlots(
  input: AvailabilityQueryInput
): Promise<AvailabilityResult> {
  const [branch] = await db
    .select({ id: branches.id, isActive: branches.isActive })
    .from(branches)
    .where(and(eq(branches.id, input.branchId), eq(branches.isActive, true)))
    .limit(1);

  if (!branch) {
    throw new Error("La sede seleccionada no existe o está inactiva.");
  }

  const [barber] = await db
    .select({
      id: barberProfiles.id,
      isAcceptingBookings: barberProfiles.isAcceptingBookings,
    })
    .from(barberProfiles)
    .where(eq(barberProfiles.id, input.barberProfileId))
    .limit(1);

  if (!barber || !barber.isAcceptingBookings) {
    throw new Error("El barbero no está aceptando reservas en este momento.");
  }

  const [service] = await db
    .select({
      id: services.id,
      durationMinutes: services.durationMinutes,
      isActive: services.isActive,
    })
    .from(services)
    .where(and(eq(services.id, input.serviceId), eq(services.isActive, true)))
    .limit(1);

  if (!service) {
    throw new Error("El servicio seleccionado no está disponible.");
  }

  const limaNow = getLimaTodayInfo();
  if (input.date < limaNow.dateYmd) {
    return {
      isOpen: false,
      isOverride: false,
      notice: "No puedes reservar en una fecha pasada.",
      openTime: null,
      closeTime: null,
      serviceDurationMinutes: service.durationMinutes,
      slots: [],
    };
  }

  const dayOfWeek = new Date(`${input.date}T12:00:00-05:00`).getDay();

  const [override] = await db
    .select()
    .from(branchScheduleOverrides)
    .where(
      and(
        eq(branchScheduleOverrides.branchId, input.branchId),
        eq(branchScheduleOverrides.date, input.date)
      )
    )
    .limit(1);

  if (override && !override.isOpen) {
    return {
      isOpen: false,
      isOverride: true,
      notice: override.reason,
      openTime: null,
      closeTime: null,
      serviceDurationMinutes: service.durationMinutes,
      slots: [],
    };
  }

  const [branchSchedule] = await db
    .select()
    .from(branchSchedules)
    .where(
      and(
        eq(branchSchedules.branchId, input.branchId),
        eq(branchSchedules.dayOfWeek, dayOfWeek)
      )
    )
    .limit(1);

  if (!override && (!branchSchedule || !branchSchedule.isOpen)) {
    return {
      isOpen: false,
      isOverride: false,
      notice: "La sede no atiende este día de la semana.",
      openTime: null,
      closeTime: null,
      serviceDurationMinutes: service.durationMinutes,
      slots: [],
    };
  }

  const [barberSchedule] = await db
    .select()
    .from(barberSchedules)
    .where(
      and(
        eq(barberSchedules.barberProfileId, input.barberProfileId),
        eq(barberSchedules.dayOfWeek, dayOfWeek)
      )
    )
    .limit(1);

  if (
    !override &&
    (!barberSchedule ||
      !barberSchedule.isWorking ||
      barberSchedule.branchId !== input.branchId)
  ) {
    return {
      isOpen: false,
      isOverride: false,
      notice: "El barbero seleccionado no atiende este día en esta sede.",
      openTime: null,
      closeTime: null,
      serviceDurationMinutes: service.durationMinutes,
      slots: [],
    };
  }

  const effectiveOpenStr =
    override && override.openTime
      ? override.openTime
      : branchSchedule?.openTime ?? "09:00:00";
  const effectiveCloseStr =
    override && override.closeTime
      ? override.closeTime
      : branchSchedule?.closeTime ?? "21:00:00";

  let windowStart = timeToMinutes(effectiveOpenStr);
  let windowEnd = timeToMinutes(effectiveCloseStr);

  if (!override && barberSchedule) {
    windowStart = Math.max(windowStart, timeToMinutes(barberSchedule.startTime));
    windowEnd = Math.min(windowEnd, timeToMinutes(barberSchedule.endTime));
  }

  const breakStart =
    !override && branchSchedule?.breakStart
      ? timeToMinutes(branchSchedule.breakStart)
      : null;
  const breakEnd =
    !override && branchSchedule?.breakEnd
      ? timeToMinutes(branchSchedule.breakEnd)
      : null;

  const dayStart = new Date(`${input.date}T00:00:00-05:00`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  const existingBookings = await db
    .select({
      scheduledStart: appointments.scheduledStart,
      scheduledEnd: appointments.scheduledEnd,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.barberProfileId, input.barberProfileId),
        inArray(appointments.status, ["pending", "confirmed", "in_progress"]),
        lt(appointments.scheduledStart, dayEnd),
        gt(appointments.scheduledEnd, dayStart)
      )
    );

  const busyRanges = existingBookings.map((b) => ({
    startMin: Math.round(
      (b.scheduledStart.getTime() - dayStart.getTime()) / 60_000
    ),
    endMin: Math.round(
      (b.scheduledEnd.getTime() - dayStart.getTime()) / 60_000
    ),
  }));

  const slots: string[] = [];
  const duration = service.durationMinutes;

  for (
    let slotStart = windowStart;
    slotStart + duration <= windowEnd;
    slotStart += 30
  ) {
    const slotEnd = slotStart + duration;

    if (input.date === limaNow.dateYmd && slotStart < limaNow.minutesOfDay + 15) {
      continue;
    }

    if (
      breakStart !== null &&
      breakEnd !== null &&
      slotStart < breakEnd &&
      slotEnd > breakStart
    ) {
      continue;
    }

    const overlapsBooking = busyRanges.some(
      (range) => slotStart < range.endMin && slotEnd > range.startMin
    );
    if (overlapsBooking) continue;

    slots.push(minutesToTime(slotStart));
  }

  return {
    isOpen: true,
    isOverride: Boolean(override),
    notice: override ? override.reason : null,
    openTime: minutesToTime(windowStart),
    closeTime: minutesToTime(windowEnd),
    serviceDurationMinutes: duration,
    slots,
  };
}

export async function createClientAppointment(
  clientId: string,
  input: CreateClientAppointmentInput
) {
  const availability = await getAvailableSlots({
    branchId: input.branchId,
    barberProfileId: input.barberProfileId,
    serviceId: input.serviceId,
    date: input.date,
  });

  if (!availability.isOpen || !availability.slots.includes(input.startTime)) {
    throw new Error(
      availability.notice ??
        "El horario elegido ya no está disponible. Elige otro bloque."
    );
  }

  const scheduledStart = new Date(`${input.date}T${input.startTime}:00-05:00`);
  const scheduledEnd = new Date(
    scheduledStart.getTime() + availability.serviceDurationMinutes * 60_000
  );

  const [created] = await db
    .insert(appointments)
    .values({
      branchId: input.branchId,
      barberProfileId: input.barberProfileId,
      clientId,
      serviceId: input.serviceId,
      scheduledStart,
      scheduledEnd,
      status: "confirmed",
      source: "web",
      notes: input.notes || null,
    })
    .returning({ id: appointments.id });

  const [[branch], [barber], [service]] = await Promise.all([
    db
      .select({
        name: branches.name,
        district: branches.district,
        phone: branches.phone,
      })
      .from(branches)
      .where(eq(branches.id, input.branchId))
      .limit(1),
    db
      .select({ displayName: barberProfiles.displayName })
      .from(barberProfiles)
      .where(eq(barberProfiles.id, input.barberProfileId))
      .limit(1),
    db
      .select({ name: services.name, price: services.price })
      .from(services)
      .where(eq(services.id, input.serviceId))
      .limit(1),
  ]);

  return {
    appointmentId: created.id,
    branchName: branch?.name ?? "Fresco Barbería",
    branchDistrict: branch?.district ?? "",
    branchPhone: branch?.phone ?? "+51987654101",
    barberName: barber?.displayName ?? "Barbero",
    serviceName: service?.name ?? "Servicio",
    price: service?.price ?? "0.00",
    date: input.date,
    startTime: input.startTime,
  };
}

export async function cancelClientAppointment(
  clientId: string,
  appointmentId: string,
  reason: string
) {
  const [existing] = await db
    .select({ id: appointments.id, status: appointments.status })
    .from(appointments)
    .where(
      and(
        eq(appointments.id, appointmentId),
        eq(appointments.clientId, clientId)
      )
    )
    .limit(1);

  if (!existing) {
    throw new Error("No se encontró el turno o no pertenece a tu cuenta.");
  }

  if (existing.status !== "pending" && existing.status !== "confirmed") {
    throw new Error("Solo puedes cancelar turnos pendientes o confirmados.");
  }

  await db
    .update(appointments)
    .set({
      status: "cancelled",
      cancelledReason: reason,
    })
    .where(
      and(
        eq(appointments.id, appointmentId),
        eq(appointments.clientId, clientId)
      )
    );

  return { appointmentId };
}
