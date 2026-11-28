import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/security/session";
import { getExecutiveAnalytics } from "../services/analytics.service";

function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportAnalyticsCsvHandler(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "owner" && session.role !== "manager")) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const rangeParam = request.nextUrl.searchParams.get("range") ?? "30d";
  const data = await getExecutiveAnalytics(session, rangeParam);

  const lines: string[] = [
    ["REPORTE FINANCIERO FRESCO BARBERIA", `Periodo: ${data.range}`, `Generado: ${data.todayYmd}`]
      .map(csvEscape)
      .join(","),
    "",
    [
      "Sede",
      "Tickets",
      "Ticket Promedio (S/)",
      "Servicios (S/)",
      "Venta Productos (S/)",
      "Utilidad Productos (S/)",
      "Insumos Uso Interno (S/)",
      "Comisiones (S/)",
      "Gastos Operativos (S/)",
      "Utilidad Neta Real (S/)",
      "Total Cobrado (S/)",
    ]
      .map(csvEscape)
      .join(","),
    ...data.branchComparison.map((b) =>
      [
        b.district,
        b.ordersCount,
        b.ticketAverage.toFixed(2),
        b.servicesRevenue.toFixed(2),
        b.productsRevenue.toFixed(2),
        b.productsProfit.toFixed(2),
        b.internalSupplyCost.toFixed(2),
        b.commissions.toFixed(2),
        b.expenses.toFixed(2),
        b.netProfit.toFixed(2),
        b.revenue.toFixed(2),
      ]
        .map(csvEscape)
        .join(",")
    ),
    "",
    ["Barbero", "Sede", "Atenciones", "Ticket Promedio (S/)", "Generado (S/)", "Comisión (S/)"]
      .map(csvEscape)
      .join(","),
    ...data.barberStats.map((barber) =>
      [
        barber.displayName,
        barber.branchDistrict,
        barber.ticketsCount,
        barber.ticketAverage.toFixed(2),
        barber.generatedRevenue.toFixed(2),
        barber.commissionAmount.toFixed(2),
      ]
        .map(csvEscape)
        .join(",")
    ),
  ];

  const bom = "\uFEFF";
  const csvBody = bom + lines.join("\r\n");

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="fresco-barberia-reporte-${data.range}-${data.todayYmd}.csv"`,
    },
  });
}
