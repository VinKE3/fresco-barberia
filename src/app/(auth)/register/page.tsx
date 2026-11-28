import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RegisterForm } from "@/features/auth/components/register-form";
import { getActiveBranchesForAuth } from "@/features/auth/services/auth.service";

export const dynamic = "force-dynamic";

type RegisterPageProps = {
  searchParams: Promise<{ ref?: string }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const [branches, params] = await Promise.all([
    getActiveBranchesForAuth(),
    searchParams,
  ]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="mb-4 w-full max-w-lg">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Volver al inicio
        </Link>
      </div>
      <RegisterForm
        branches={branches}
        defaultReferralCode={params.ref ?? ""}
      />
    </main>
  );
}
