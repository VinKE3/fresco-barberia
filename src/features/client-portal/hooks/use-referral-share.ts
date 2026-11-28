"use client";

import { toast } from "sonner";

export function useReferralShare(referralCode: string) {
  function getInviteUrl() {
    if (typeof window === "undefined") {
      return `/register?ref=${encodeURIComponent(referralCode)}`;
    }
    return `${window.location.origin}/register?ref=${encodeURIComponent(referralCode)}`;
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(referralCode);
      toast.success("Código de referido copiado.");
    } catch {
      toast.error("No se pudo copiar el código.");
    }
  }

  async function copyInviteLink() {
    try {
      await navigator.clipboard.writeText(getInviteUrl());
      toast.success("Enlace de invitación copiado.");
    } catch {
      toast.error("No se pudo copiar el enlace.");
    }
  }

  function getWhatsappShareHref(rewardValue: string) {
    const inviteUrl = getInviteUrl();
    const message = `¡Ven a cortarte a Fresco Barbería (VES o VMT)! Regístrate con mi código ${referralCode} y llévate S/ ${rewardValue} de descuento en tu primera visita: ${inviteUrl}`;
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }

  return {
    copyCode,
    copyInviteLink,
    getWhatsappShareHref,
  };
}
