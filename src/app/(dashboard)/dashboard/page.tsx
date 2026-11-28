import { redirect } from "next/navigation";
import { ExecutiveDashboard } from "@/features/analytics/components/executive-dashboard";
import { getExecutiveAnalytics } from "@/features/analytics/services/analytics.service";
import { requireSession } from "@/lib/security/session";

export const dynamic = "force-dynamic";

type DashboardPageProps = {
  searchParams: Promise<{ range?: string }>;
};

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const session = await requireSession(["owner", "manager", "barber"]);
  if (session.role === "client") {
    redirect("/mi-cuenta");
  }

  const params = await searchParams;
  const analytics = await getExecutiveAnalytics(session, params.range);

  return <ExecutiveDashboard {...analytics} />;
}
