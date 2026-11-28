import Image from "next/image";
import Link from "next/link";
import { Cake, Check, Copy, Gift, Scissors, Sparkles } from "lucide-react";
import { FrescoLogo } from "@/components/shared/fresco-logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type LoyaltyTierItem = {
  id: string;
  name: string;
  stampsRequired: number;
  description: string;
};

type LoyaltyQrCardProps = {
  fullName: string;
  qrDataUrl: string;
  qrCodeToken: string;
  loyaltyStamps: number;
  stampsCycleMax: number;
  tiers: LoyaltyTierItem[];
  isBirthdayMonth: boolean;
  birthdayBenefitAvailable: boolean;
  birthdayDiscountPercent: number;
};

export function LoyaltyQrCard({
  fullName,
  qrDataUrl,
  qrCodeToken,
  loyaltyStamps,
  stampsCycleMax,
  tiers,
  isBirthdayMonth,
  birthdayBenefitAvailable,
  birthdayDiscountPercent,
}: LoyaltyQrCardProps) {
  const totalSlots = Math.max(stampsCycleMax, 9);
  const currentCycleStamps = Math.min(loyaltyStamps, totalSlots);
  const nextTier = tiers.find((t) => t.stampsRequired > loyaltyStamps);
  const unlockedTier = [...tiers]
    .reverse()
    .find((t) => loyaltyStamps >= t.stampsRequired);

  return (
    <Card className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm ring-0">
      <CardContent className="flex flex-col items-center p-6 text-center sm:p-8">
        <FrescoLogo size="lg" />

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground sm:text-[28px]">
          Acumula puntos y gana premios
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Hola, <span className="font-bold text-foreground">{fullName}</span>
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-xs">
          <Sparkles className="size-4" />
          Escanéame al finalizar tu servicio
        </div>

        {/* Marco del QR fiel a la tarjeta original */}
        <div className="mt-6 rounded-3xl border border-border bg-card p-4 shadow-xs">
          <Image
            src={qrDataUrl}
            alt="Código QR personal de cuponera Fresco Barbería"
            width={220}
            height={220}
            unoptimized
            className="size-52 rounded-xl sm:size-56"
          />
        </div>

        <p className="mt-3 text-xs font-semibold tracking-wide tabular-nums text-muted-foreground">
          Código: {qrCodeToken}
        </p>

        {/* Banner de mes de cumpleaños */}
        {isBirthdayMonth && (
          <div className="mt-5 flex w-full items-center gap-3 rounded-2xl border border-primary/30 bg-secondary/70 p-3.5 text-left">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Cake className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-foreground">
                ¡Feliz mes de cumpleaños!
              </p>
              <p className="text-xs text-brand-deep">
                {birthdayBenefitAvailable
                  ? `Tienes ${birthdayDiscountPercent}% OFF especial en un servicio durante todo este mes.`
                  : "Ya utilizaste tu beneficio de cumpleaños este año."}
              </p>
            </div>
          </div>
        )}

        {/* Cuponera visual de sellos */}
        <div className="mt-6 w-full rounded-2xl border border-border bg-background/70 p-4 text-left">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-foreground">
              Tu cuponera actual
            </span>
            <Badge
              variant="secondary"
              className="rounded-full px-3 py-1 text-xs font-bold tabular-nums text-brand-deep"
            >
              {currentCycleStamps} / {totalSlots} sellos
            </Badge>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-9">
            {Array.from({ length: totalSlots }, (_, idx) => {
              const stampNumber = idx + 1;
              const filled = stampNumber <= currentCycleStamps;
              const tierMatch = tiers.find(
                (t) => t.stampsRequired === stampNumber
              );
              return (
                <div
                  key={stampNumber}
                  className={cn(
                    "flex h-11 flex-col items-center justify-center rounded-xl border text-xs font-bold tabular-nums transition-colors",
                    filled
                      ? "border-primary bg-primary text-primary-foreground"
                      : tierMatch
                        ? "border-dashed border-brand-deep/50 bg-secondary/60 text-brand-deep"
                        : "border-border bg-card text-muted-foreground"
                  )}
                  title={tierMatch ? tierMatch.name : `Sello ${stampNumber}`}
                >
                  {filled ? (
                    <Check className="size-4 stroke-[2.5]" />
                  ) : tierMatch ? (
                    <Gift className="size-3.5" />
                  ) : (
                    <span>{stampNumber}</span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            {unlockedTier ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-success">
                <Gift className="size-3.5" />
                Premio desbloqueado: {unlockedTier.name}
              </span>
            ) : (
              <span className="text-muted-foreground">
                Cada corte o tratamiento suma sellos al escanear tu QR.
              </span>
            )}

            {nextTier && (
              <span className="font-semibold tabular-nums text-brand-deep">
                Faltan {nextTier.stampsRequired - loyaltyStamps} para:{" "}
                {nextTier.name}
              </span>
            )}
          </div>
        </div>

        {/* Lista de premios configurados */}
        <div className="mt-4 grid w-full gap-2 text-left sm:grid-cols-3">
          {tiers.map((tier) => {
            const reached = loyaltyStamps >= tier.stampsRequired;
            return (
              <div
                key={tier.id}
                className={cn(
                  "rounded-2xl border p-3 transition-colors",
                  reached
                    ? "border-primary/50 bg-secondary/70"
                    : "border-border bg-background/50"
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold tabular-nums text-brand-deep">
                    {tier.stampsRequired} sellos
                  </span>
                  {reached && (
                    <Badge className="h-5 rounded-full bg-success px-2 text-[10px] text-success-foreground">
                      Listo
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-xs font-bold text-foreground">
                  {tier.name}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
          <Link
            href="/mi-cuenta/reservar"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-11 flex-1 rounded-full text-sm font-bold"
            )}
          >
            <Scissors className="size-4" />
            Reservar próximo corte
          </Link>
          <Link
            href="/mi-cuenta/referidos"
            className={cn(
              buttonVariants({ variant: "secondary", size: "lg" }),
              "h-11 flex-1 rounded-full text-sm font-bold"
            )}
          >
            <Copy className="size-4" />
            Invitar amigos y ganar
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
