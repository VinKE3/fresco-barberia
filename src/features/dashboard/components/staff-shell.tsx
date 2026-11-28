"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  QrCode,
  ScanLine,
  SlidersHorizontal,
} from "lucide-react";
import { FrescoLogo } from "@/components/shared/fresco-logo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { logoutAction } from "@/features/auth/actions/auth.actions";
import type { UserRole } from "@/lib/security/crypto";
import { cn } from "@/lib/utils";

type StaffShellProps = {
  userName: string;
  userRole: UserRole;
  children: React.ReactNode;
};

type NavItem = {
  href: string;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
  roles?: UserRole[];
};

const OPERATION_NAV: NavItem[] = [
  {
    href: "/dashboard",
    label: "Resumen",
    mobileLabel: "Resumen",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/agenda",
    label: "Agenda & Walk-in",
    mobileLabel: "Agenda",
    icon: CalendarDays,
  },
  {
    href: "/dashboard/caja",
    label: "Caja & Escáner QR",
    mobileLabel: "Caja QR",
    icon: ScanLine,
  },
  {
    href: "/dashboard/inventario",
    label: "Inventario",
    mobileLabel: "Stock",
    icon: Package,
  },
];

const ADMIN_NAV: NavItem[] = [
  {
    href: "/dashboard/sedes",
    label: "Sedes y Feriados",
    mobileLabel: "Sedes",
    icon: Building2,
  },
  {
    href: "/dashboard/configuracion",
    label: "Gestión y Premios",
    mobileLabel: "Gestión",
    icon: SlidersHorizontal,
    roles: ["owner", "manager"],
  },
];

const ROLE_LABEL: Record<UserRole, string> = {
  owner: "Dueño",
  manager: "Encargado",
  barber: "Barbero",
  client: "Cliente",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname.startsWith(href);
}

type SidebarBodyProps = {
  pathname: string;
  userName: string;
  userRole: UserRole;
  onNavigate?: () => void;
};

function SidebarBody({
  pathname,
  userName,
  userRole,
  onNavigate,
}: SidebarBodyProps) {
  const visibleAdminItems = ADMIN_NAV.filter(
    (item) => !item.roles || item.roles.includes(userRole)
  );

  const renderGroup = (title: string, items: NavItem[]) => (
    <div className="space-y-1.5">
      <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      <div className="space-y-1">
        {items.map((item) => {
          const active = isRouteActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm whitespace-nowrap transition-colors",
                active
                  ? "bg-sidebar-accent font-bold text-sidebar-accent-foreground"
                  : "font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "size-4 shrink-0",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-sidebar-border px-5 py-5">
        <Link href="/dashboard" onClick={onNavigate} className="block">
          <FrescoLogo size="sm" showWordmark />
        </Link>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3.5 py-5">
        {renderGroup("Operación diaria", OPERATION_NAV)}
        {renderGroup("Administración", visibleAdminItems)}
      </div>

      <div className="mt-auto space-y-3 border-t border-sidebar-border p-4">
        <Link
          href="/mi-cuenta"
          onClick={onNavigate}
          className={cn(
            buttonVariants({ variant: "secondary", size: "sm" }),
            "h-9 w-full justify-start gap-2 rounded-xl font-semibold"
          )}
        >
          <QrCode className="size-4 text-primary" />
          Vista Cliente (QR)
        </Link>

        <div className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-deep text-xs font-extrabold text-brand-deep-foreground">
            {getInitials(userName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-foreground">
              {userName}
            </p>
            <Badge
              variant="secondary"
              className="mt-0.5 h-4 rounded-full px-2 text-[10px] font-bold text-brand-deep"
            >
              {ROLE_LABEL[userRole]}
            </Badge>
          </div>
        </div>

        <form action={logoutAction}>
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            className="h-9 w-full justify-start gap-2 rounded-xl font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="size-4" />
            Cerrar sesión
          </Button>
        </form>
      </div>
    </div>
  );
}

export function StaffShell({ userName, userRole, children }: StaffShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar fijo en escritorio */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-sidebar-border lg:bg-sidebar">
        <SidebarBody
          pathname={pathname}
          userName={userName}
          userRole={userRole}
        />
      </aside>

      {/* Header compacto solo en móvil / tablet */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <Link href="/dashboard" className="shrink-0">
          <FrescoLogo size="sm" showWordmark />
        </Link>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Abrir menú"
          className="rounded-xl"
        >
          <Menu className="size-5" />
        </Button>
      </header>

      {/* Drawer lateral móvil */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Menú Fresco Barbería</SheetTitle>
          </SheetHeader>
          <SidebarBody
            pathname={pathname}
            userName={userName}
            userRole={userRole}
            onNavigate={() => setMobileMenuOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Contenido principal */}
      <div className="pb-24 lg:pb-10 lg:pl-64">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {/* Barra inferior móvil con los 4 accesos diarios */}
      <nav
        aria-label="Navegación móvil staff"
        className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-sm items-center justify-around rounded-full border border-border bg-card px-2 py-2 shadow-lg lg:hidden"
      >
        {OPERATION_NAV.map((item) => {
          const active = isRouteActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1 text-[10px] font-semibold transition-colors",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="size-5" />
              <span>{item.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
