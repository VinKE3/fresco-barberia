"use client";

import { CheckCircle2, Clock, Copy, Gift, MessageCircle, Share2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useReferralShare } from "../hooks/use-referral-share";

type ReferralRow = {
  id: string;
  status: string;
  createdAt: Date;
  rewardedAt: Date | null;
  referredName: string;
  referredUsername: string;
  referredVisits: number;
};

type ReferralsPanelProps = {
  referralCode: string;
  rewardValue: string;
  referrals: ReferralRow[];
};

export function ReferralsPanel({
  referralCode,
  rewardValue,
  referrals,
}: ReferralsPanelProps) {
  const { copyCode, copyInviteLink, getWhatsappShareHref } =
    useReferralShare(referralCode);

  const rewardedCount = referrals.filter((r) => r.status === "rewarded").length;
  const pendingCount = referrals.filter(
    (r) => r.status === "pending_first_visit"
  ).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-7">
          <CardContent className="space-y-5 p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge
                  variant="secondary"
                  className="rounded-full px-3 py-1 text-xs font-bold text-brand-deep"
                >
                  Programa de Referidos
                </Badge>
                <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-foreground">
                  Invita amigos y ganan S/{" "}
                  <span className="tabular-nums">{rewardValue}</span>
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Comparte tu código. Cuando tu amigo se registre y complete su{" "}
                  <span className="font-semibold text-foreground">
                    primera visita pagada
                  </span>{" "}
                  en VES o VMT, ambos reciben premio.
                </p>
              </div>
              <div className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-brand-deep sm:flex">
                <Gift className="size-6" />
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-primary/50 bg-secondary/40 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">
                  Tu código personal
                </p>
                <p className="text-2xl font-extrabold tracking-wider tabular-nums text-brand-deep">
                  {referralCode}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={copyCode}
                  className="rounded-full font-semibold"
                >
                  <Copy className="size-3.5" />
                  Copiar código
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={copyInviteLink}
                  className="rounded-full font-semibold"
                >
                  <Share2 className="size-3.5" />
                  Copiar link
                </Button>
              </div>
            </div>

            <a
              href={getWhatsappShareHref(rewardValue)}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 w-full rounded-full text-sm font-bold"
              )}
            >
              <MessageCircle className="size-4" />
              Compartir invitación por WhatsApp
            </a>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0 lg:col-span-5">
          <CardContent className="flex h-full flex-col justify-between space-y-4 p-6">
            <div>
              <h3 className="text-base font-extrabold text-foreground">
                Resumen de tus invitaciones
              </h3>
              <p className="text-xs text-muted-foreground">
                Validación automática al escanear su QR en caja.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-border bg-background p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Premiados
                </p>
                <p className="mt-1 text-3xl font-extrabold tabular-nums text-success">
                  {rewardedCount}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Pendientes 1.ª visita
                </p>
                <p className="mt-1 text-3xl font-extrabold tabular-nums text-brand-deep">
                  {pendingCount}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-muted/60 p-3.5 text-xs text-muted-foreground">
              Para evitar cuentas duplicadas, el bono se libera cuando el
              referido realiza su primer servicio presencial.
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border border-border bg-card shadow-xs ring-0">
        <CardContent className="p-5 sm:p-6">
          <h3 className="mb-3 text-base font-extrabold text-foreground">
            Amigos invitados
          </h3>

          {referrals.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Todavía no has invitado amigos. Comparte tu código por WhatsApp.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Amigo</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Visitas</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referrals.map((row) => {
                  const isRewarded = row.status === "rewarded";
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="font-bold text-foreground">
                        {row.referredName}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        @{row.referredUsername}
                      </TableCell>
                      <TableCell className="font-semibold tabular-nums">
                        {row.referredVisits}
                      </TableCell>
                      <TableCell>
                        {isRewarded ? (
                          <Badge className="rounded-full bg-success/15 text-success">
                            <CheckCircle2 className="mr-1 size-3" />
                            Premiado
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="rounded-full text-brand-deep"
                          >
                            <Clock className="mr-1 size-3" />
                            Pendiente 1.ª visita
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
