"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  LogOut,
  QrCode,
} from "lucide-react";
import { FrescoLogo } from "@/components/shared/fresco-logo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions/auth.actions";
import type { UserRole } from "@/lib/security/crypto";
import { cn } from "@/lib/utils";

type StaffShellProps = {
  userName: string;
  userRole: UserRole;
  children: React.ReactNode;
};

const STAFF_NAV = [
  { href: "/dashboard", label: "Resumen", icon: LayoutDashboard },
  { href: "/dashboard/sedes", label: "Sedes y Horarios", icon: Building2 },
] as const;

const ROLE_LABEL: Record<UserRole, string> = {
  owner: "Dueño",
  manager: "Encargado",
  barber: "Barbero",
  client: "Cliente",
};

export function StaffShell({ userName, userRole, children }: StaffShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background pb-28 md:pb-12">
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="shrink-0">
            <FrescoLogo size="sm" showWordmark />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {STAFF_NAV.map((item) => {
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                    active
                      ? "bg-secondary text-brand-deep"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4",
                      active ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-foreground">{userName}</p>
              <Badge
                variant="secondary"
                className="mt-0.5 h-4 rounded-full px-2 text-[10px] font-bold text-brand-deep"
              >
                {ROLE_LABEL[userRole]}
              </Badge>
            </div>

            <Link
              href="/mi-cuenta"
              className={cn(
                buttonVariants({ variant: "secondary", size: "sm" }),
                "rounded-full font-semibold"
              )}
            >
              <QrCode className="size-3.5" />
              <span className="hidden sm:inline">Vista Cliente</span>
            </Link>

            <form action={logoutAction} className="hidden md:block">
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <LogOut className="size-4" />
                Salir
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6">
        {children}
      </main>

      <nav
        aria-label="Navegación móvil staff"
        className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center justify-around rounded-full border border-border bg-card px-2 py-2 shadow-lg md:hidden"
      >
        {STAFF_NAV.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1 text-[11px] font-semibold transition-colors",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="size-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <Link
          href="/mi-cuenta"
          className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1 text-[11px] font-semibold text-muted-foreground"
        >
          <QrCode className="size-5" />
          <span>Mi QR</span>
        </Link>

        <form action={logoutAction}>
          <button
            type="submit"
            className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1 text-[11px] font-semibold text-destructive"
          >
            <LogOut className="size-5" />
            <span>Salir</span>
          </button>
        </form>
      </nav>
    </div>
  );
}
