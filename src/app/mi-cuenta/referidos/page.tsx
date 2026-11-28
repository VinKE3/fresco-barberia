import { ReferralsPanel } from "@/features/client-portal/components/referrals-panel";
import { getClientReferrals } from "@/features/client-portal/services/client-portal.service";
import { requireSession } from "@/lib/security/session";

export const dynamic = "force-dynamic";

export default async function ReferidosPage() {
  const session = await requireSession();
  const data = await getClientReferrals(session.userId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Invita y gana premios
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Comparte tu código con amigos en VES o VMT y obtén beneficios en su
          primera visita.
        </p>
      </div>

      <ReferralsPanel
        referralCode={data.referralCode}
        rewardValue={data.rewardValue}
        referrals={data.referrals}
      />
    </div>
  );
}
