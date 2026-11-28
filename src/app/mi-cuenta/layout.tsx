import { redirect } from "next/navigation";
import { requireSession } from "@/lib/security/session";
import { getClientShellUser } from "@/features/client-portal/services/client-portal.service";
import { ClientShell } from "@/features/client-portal/components/client-shell";

export const dynamic = "force-dynamic";

export default async function ClientPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  const user = await getClientShellUser(session.userId);

  if (!user) {
    redirect("/login");
  }

  return (
    <ClientShell
      userName={user.fullName}
      userRole={user.role}
      stamps={user.loyaltyStamps}
    >
      {children}
    </ClientShell>
  );
}
