"use client";

import Link from "next/link";
import { Gift, MapPin, Sparkles, UserPlus } from "lucide-react";
import { FrescoLogo } from "@/components/shared/fresco-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useRegisterForm } from "../hooks/use-auth-forms";

type BranchOption = {
  id: string;
  name: string;
  district: string;
  slug: string;
  address: string;
};

type RegisterFormProps = {
  branches: BranchOption[];
  defaultReferralCode?: string;
};

export function RegisterForm({
  branches,
  defaultReferralCode = "",
}: RegisterFormProps) {
  const defaultBranchId = branches[0]?.id ?? "";
  const { form, isPending, handleSubmit } = useRegisterForm(
    defaultBranchId,
    defaultReferralCode
  );
  const selectedBranchId = form.watch("branchId");

  return (
    <Card className="w-full max-w-lg rounded-3xl border border-border bg-card shadow-sm ring-0">
      <CardContent className="p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <FrescoLogo size="lg" />
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
            Crea tu cuponera QR
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Acumula sellos por cada corte, reserva online y disfruta tu mes de
            cumpleaños.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="fullName">Nombre completo</FieldLabel>
                <Input
                  id="fullName"
                  placeholder="ej. Mateo Salazar"
                  className="h-11 rounded-xl"
                  {...form.register("fullName")}
                />
                <FieldError errors={[form.formState.errors.fullName]} />
              </Field>

              <Field>
                <FieldLabel htmlFor="username">Nombre de usuario</FieldLabel>
                <Input
                  id="username"
                  placeholder="ej. mateo_ves"
                  className="h-11 rounded-xl"
                  {...form.register("username")}
                />
                <FieldError errors={[form.formState.errors.username]} />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="email">Correo electrónico</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  className="h-11 rounded-xl"
                  {...form.register("email")}
                />
                <FieldError errors={[form.formState.errors.email]} />
              </Field>

              <Field>
                <FieldLabel htmlFor="whatsapp">WhatsApp</FieldLabel>
                <div className="flex items-center overflow-hidden rounded-xl border border-input bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                  <span className="border-r border-border bg-muted/60 px-3 py-2.5 text-sm font-semibold tabular-nums text-brand-deep">
                    +51
                  </span>
                  <Input
                    id="whatsapp"
                    type="tel"
                    placeholder="987654321"
                    className="h-11 border-0 tabular-nums shadow-none focus-visible:ring-0"
                    {...form.register("whatsapp")}
                  />
                </div>
                <FieldError errors={[form.formState.errors.whatsapp]} />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="birthDate">Fecha de cumpleaños</FieldLabel>
                <Input
                  id="birthDate"
                  type="date"
                  className="h-11 rounded-xl tabular-nums"
                  {...form.register("birthDate")}
                />
                <FieldDescription className="flex items-center gap-1.5 text-xs text-brand-deep">
                  <Sparkles className="size-3.5 shrink-0" />
                  Descuento especial todo el mes de tu cumple.
                </FieldDescription>
                <FieldError errors={[form.formState.errors.birthDate]} />
              </Field>

              <Field>
                <FieldLabel htmlFor="referralCode">
                  Código de referido (opcional)
                </FieldLabel>
                <div className="relative">
                  <Gift className="pointer-events-none absolute left-3 top-3.5 size-4 text-primary" />
                  <Input
                    id="referralCode"
                    placeholder="ej. CARLOS26"
                    className="h-11 rounded-xl pl-9 uppercase"
                    {...form.register("referralCode")}
                  />
                </div>
                <FieldError errors={[form.formState.errors.referralCode]} />
              </Field>
            </div>

            <Field>
              <FieldLabel>Sede preferida</FieldLabel>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {branches.map((branch) => {
                  const active = selectedBranchId === branch.id;
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() =>
                        form.setValue("branchId", branch.id, {
                          shouldValidate: true,
                        })
                      }
                      className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all ${
                        active
                          ? "border-primary bg-secondary/70 ring-2 ring-primary/20"
                          : "border-border bg-background hover:border-primary/40"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                        <MapPin className="size-3.5 text-primary" />
                        {branch.district}
                      </span>
                      <span className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                        {branch.address}
                      </span>
                    </button>
                  );
                })}
              </div>
              <FieldError errors={[form.formState.errors.branchId]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="password">Contraseña</FieldLabel>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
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
            {isPending ? "Creando tu cuenta..." : "Crear cuenta y generar QR"}
            <UserPlus className="size-4" />
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          ¿Ya tienes cuponera?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand-deep underline-offset-4 hover:underline"
          >
            Inicia sesión aquí
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
