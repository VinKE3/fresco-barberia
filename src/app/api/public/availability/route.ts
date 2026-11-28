import type { NextRequest } from "next/server";
import { getAvailabilityHandler } from "@/features/appointments/api/get";

export async function GET(request: NextRequest) {
  return getAvailabilityHandler(request);
}
