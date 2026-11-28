import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { availabilityQuerySchema } from "../schemas/appointment.schemas";
import { getAvailableSlots } from "../services/availability.service";

export async function getAvailabilityHandler(request: NextRequest) {
  try {
    const search = request.nextUrl.searchParams;
    const parsed = availabilityQuerySchema.parse({
      branchId: search.get("branchId"),
      barberProfileId: search.get("barberProfileId"),
      serviceId: search.get("serviceId"),
      date: search.get("date"),
    });

    const availability = await getAvailableSlots(parsed);
    return NextResponse.json({ success: true, data: availability });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: "Parámetros de disponibilidad inválidos.",
          details: z.flattenError(err),
        },
        { status: 400 }
      );
    }

    const message =
      err instanceof Error
        ? err.message
        : "No se pudo consultar la disponibilidad.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 }
    );
  }
}
