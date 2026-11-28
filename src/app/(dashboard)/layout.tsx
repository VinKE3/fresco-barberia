import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { StaffShell } from "@/features/dashboard/components/staff-shell";
import { requireSession } from "@/lib/security/session";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession(["owner", "manager", "barber"]);
  if (session.role === "client") {
    redirect("/mi-cuenta");
  }

  const [staff] = await db
    .select({
      fullName: users.fullName,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!staff) {
    redirect("/login");
  }

  return (
    <StaffShell userName={staff.fullName} userRole={staff.role}>
      {children}
    </StaffShell>
  );
}
