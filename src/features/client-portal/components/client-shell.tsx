"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  CalendarPlus,
  Gift,
  LayoutDashboard,
  LogOut,
  QrCode,
} from "lucide-react";
import { FrescoLogo } from "@/components/shared/fresco-logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions/auth.actions";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/security/crypto";

type ClientShellProps = {
  userName: string;
  userRole: UserRole;
  stamps: number;
  children: React.ReactNode;
};

const NAV_ITEMS = [
  { href: "/mi-cuenta", label: "Mi QR", icon: QrCode },
  { href: "/mi-cuenta/reservar", label: "Reservar", icon: CalendarPlus },
  { href: "/mi-cuenta/turnos", label: "Turnos", icon: CalendarClock },
  { href: "/mi-cuenta/referidos", label: "Referidos", icon: Gift },
] as const;

export function ClientShell({
  userName,
  userRole,
  stamps,
  children,
}: ClientShellProps) {
  const pathname = usePathname();
  const isStaff = userRole !== "client";

  return (
    <div className="min-h-screen bg-background pb-28 md:pb-12">
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/mi-cuenta" className="shrink-0">
            <FrescoLogo size="sm" showWordmark />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/mi-cuenta"
                  ? pathname === "/mi-cuenta"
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
              <p className="text-[11px] font-medium tabular-nums text-brand-deep">
                {stamps} sellos acumulados
              </p>
            </div>

            {isStaff && (
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "sm" }),
                  "rounded-full font-semibold"
                )}
              >
                <LayoutDashboard className="size-3.5" />
                <span className="hidden sm:inline">Panel Sede</span>
              </Link>
            )}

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

      <main className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6">
        {children}
      </main>

      {/* Barra flotante inferior móvil inspirada en la captura de Fresco Barbería */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center justify-around rounded-full border border-border bg-card px-2 py-2 shadow-lg md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/mi-cuenta"
              ? pathname === "/mi-cuenta"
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
