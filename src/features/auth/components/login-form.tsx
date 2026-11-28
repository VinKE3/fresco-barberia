"use client";

import Link from "next/link";
import { ArrowRight, KeyRound, Sparkles, UserCheck } from "lucide-react";
import { FrescoLogo } from "@/components/shared/fresco-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useLoginForm } from "../hooks/use-auth-forms";

const DEMO_ACCOUNTS = [
  {
    label: "Cliente (Carlos · Cumpleaños + 3 sellos)",
    identifier: "carlos.mendoza@gmail.com",
    password: "Cliente2026!",
  },
  {
    label: "Dueño & Barbero VES (Diego)",
    identifier: "diego@frescobarberia.pe",
    password: "Fresco2026!",
  },
  {
    label: "Encargado & Barbero VMT (Mateo)",
    identifier: "mateo@frescobarberia.pe",
    password: "Fresco2026!",
  },
] as const;

export function LoginForm() {
  const { form, isPending, fillDemoCredentials, handleSubmit } = useLoginForm();

  return (
    <div className="w-full max-w-md space-y-5">
      <Card className="rounded-3xl border border-border bg-card shadow-sm ring-0">
        <CardContent className="p-6 sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <FrescoLogo size="lg" />
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
              Ingresa a Fresco Barbería
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Reserva tu turno, muestra tu QR y acumula premios.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="identifier">
                  Correo o nombre de usuario
                </FieldLabel>
                <Input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="ej. carlos_ves o tu@correo.com"
                  className="h-11 rounded-xl"
                  {...form.register("identifier")}
                />
                <FieldError
                  errors={[form.formState.errors.identifier]}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="password">Contraseña</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-11 rounded-xl"
                  {...form.register("password")}
                />
                <FieldError errors={[form.formState.errors.password]} />
              </Field>
            </FieldGroup>

            <Button
              type="submit"
              disabled={isPending}
              className="h-11 w-full rounded-full text-sm font-bold"
            >
              {isPending ? "Ingresando..." : "Ingresar"}
              <ArrowRight className="size-4" />
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            ¿Primera vez en Fresco?{" "}
            <Link
              href="/register"
              className="font-semibold text-brand-deep underline-offset-4 hover:underline"
            >
              Crea tu cuponera QR gratis
            </Link>
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-border bg-card/85 shadow-none ring-0">
        <CardContent className="p-4">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-deep">
            <Sparkles className="size-3.5" />
            Accesos rápidos de demostración
          </div>
          <div className="flex flex-col gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.identifier}
                type="button"
                onClick={() =>
                  fillDemoCredentials(acc.identifier, acc.password)
                }
                className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-left text-xs transition-colors hover:border-primary/60 hover:bg-secondary/60"
              >
                <span className="flex items-center gap-2 font-semibold text-foreground">
                  <UserCheck className="size-3.5 text-primary" />
                  {acc.label}
                </span>
                <KeyRound className="size-3.5 text-muted-foreground" />
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
