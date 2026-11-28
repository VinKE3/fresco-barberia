"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  loginSchema,
  registerClientSchema,
  type LoginInput,
  type RegisterClientInput,
} from "../schemas/auth.schemas";
import { loginAction, registerAction } from "../actions/auth.actions";

export function useLoginForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
    },
  });

  function fillDemoCredentials(identifier: string, password: string) {
    form.setValue("identifier", identifier, { shouldValidate: true });
    form.setValue("password", password, { shouldValidate: true });
  }

  function onSubmit(values: LoginInput) {
    startTransition(async () => {
      const res = await loginAction(values);
      if (!res.success || !res.data) {
        toast.error(res.error ?? "No se pudo iniciar sesión.");
        return;
      }
      toast.success("¡Bienvenido a Fresco Barbería!");
      router.push(res.data.redirectTo);
      router.refresh();
    });
  }

  return {
    form,
    isPending,
    fillDemoCredentials,
    handleSubmit: form.handleSubmit(onSubmit),
  };
}

export function useRegisterForm(
  defaultBranchId: string,
  defaultReferralCode = ""
) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const form = useForm<RegisterClientInput>({
    resolver: zodResolver(registerClientSchema),
    defaultValues: {
      fullName: "",
      username: "",
      email: "",
      whatsapp: "",
      birthDate: "",
      branchId: defaultBranchId,
      referralCode: defaultReferralCode,
      password: "",
    },
  });

  function onSubmit(values: RegisterClientInput) {
    startTransition(async () => {
      const res = await registerAction(values);
      if (!res.success || !res.data) {
        toast.error(res.error ?? "No se pudo crear tu cuenta.");
        return;
      }
      toast.success("¡Cuenta creada! Tu QR de cuponera ya está listo.");
      router.push(res.data.redirectTo);
      router.refresh();
    });
  }

  return {
    form,
    isPending,
    handleSubmit: form.handleSubmit(onSubmit),
  };
}
