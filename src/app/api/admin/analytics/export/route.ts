import type { NextRequest } from "next/server";
import { exportAnalyticsCsvHandler } from "@/features/analytics/api/get";

export async function GET(request: NextRequest) {
  return exportAnalyticsCsvHandler(request);
}
