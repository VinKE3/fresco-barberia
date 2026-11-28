"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { closeCashRegisterAction } from "@/features/analytics/actions/finance.actions";
import {
  checkoutOrderAction,
  lookupClientAction,
} from "../actions/pos.actions";
import type { PosClientDto } from "../services/pos.service";

export type PosServiceItem = {
  id: string;
  name: string;
  price: string;
  durationMinutes: number;
  stampsAwarded: number;
};

export type PosProductItem = {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  salePrice: string;
  stock: number;
};

export type PosBarberItem = {
  id: string;
  displayName: string;
  commissionType: "none" | "percentage" | "fixed";
  serviceCommissionValue: string;
  productCommissionRate: string;
};

export type PosInitialAppointment = {
  appointmentId: string;
  barberProfileId: string;
  serviceId: string;
  walkInName: string | null;
  client: PosClientDto | null;
};

export type PaymentMethod = "cash" | "yape" | "plin" | "card" | "mixed";
export type PromoChoice =
  | "none"
  | "loyalty_tier"
  | "birthday"
  | "referral_first_visit";

export function usePosTerminal(params: {
  selectedBranchId: string;
  barbers: PosBarberItem[];
  services: PosServiceItem[];
  products: PosProductItem[];
  initialAppointment: PosInitialAppointment | null;
}) {
  const router = useRouter();
  const [isLookingUp, startLookup] = useTransition();
  const [isCheckingOut, startCheckout] = useTransition();

  const [appointmentId, setAppointmentId] = useState<string | null>(
    params.initialAppointment?.appointmentId ?? null
  );
  const [walkInLabel, setWalkInLabel] = useState<string | null>(
    params.initialAppointment?.walkInName ?? null
  );
  const [barberProfileId, setBarberProfileId] = useState(
    params.initialAppointment?.barberProfileId ?? params.barbers[0]?.id ?? ""
  );
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(
    params.initialAppointment?.serviceId
      ? [params.initialAppointment.serviceId]
      : []
  );
  const [productQuantities, setProductQuantities] = useState<
    Record<string, number>
  >({});

  const [searchQuery, setSearchQuery] = useState("");
  const [searchMatches, setSearchMatches] = useState<PosClientDto[]>([]);
  const [selectedClient, setSelectedClient] = useState<PosClientDto | null>(
    params.initialAppointment?.client ?? null
  );

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("yape");
  const [promoChoice, setPromoChoice] = useState<PromoChoice>("none");
  const [selectedTierId, setSelectedTierId] = useState<string | null>(null);

  const [closureOpen, setClosureOpen] = useState(false);
  const [countedCash, setCountedCash] = useState("0.00");
  const [closureNotes, setClosureNotes] = useState("");
  const [isClosingRegister, startClosingRegister] = useTransition();

  function switchBranch(nextBranchId: string) {
    router.push(`/dashboard/caja?branchId=${nextBranchId}`);
  }

  function toggleService(serviceId: string) {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  }

  function changeProductQty(productId: string, delta: number, maxStock: number) {
    setProductQuantities((prev) => {
      const current = prev[productId] ?? 0;
      const next = Math.max(0, Math.min(maxStock, current + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  }

  function selectClient(client: PosClientDto | null) {
    setSelectedClient(client);
    setSearchMatches([]);
    setPromoChoice("none");
    setSelectedTierId(null);
  }

  function runClientLookup(queryOverride?: string) {
    const query = (queryOverride ?? searchQuery).trim();
    if (query.length < 2) {
      toast.error("Ingresa un QR, WhatsApp o nombre de cliente.");
      return;
    }

    startLookup(async () => {
      const res = await lookupClientAction({ query });
      if (!res.success || !res.data) {
        toast.error(res.error ?? "No se pudo buscar el cliente.");
        return;
      }

      if (res.data.length === 0) {
        toast.error("No se encontró ningún cliente con ese dato.");
        setSearchMatches([]);
        return;
      }

      if (res.data.length === 1) {
        selectClient(res.data[0]);
        toast.success(`Cliente identificado: ${res.data[0].fullName}`);
      } else {
        setSearchMatches(res.data);
      }
    });
  }

  const totals = useMemo(() => {
    const selectedServices = params.services.filter((s) =>
      selectedServiceIds.includes(s.id)
    );
    const servicesSubtotal = selectedServices.reduce(
      (sum, s) => sum + Number(s.price),
      0
    );
    const stampsToEarn = selectedServices.reduce(
      (sum, s) => sum + s.stampsAwarded,
      0
    );

    const selectedProducts = Object.entries(productQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([productId, quantity]) => ({
        product: params.products.find((p) => p.id === productId),
        quantity,
      }))
      .filter(
        (item): item is { product: PosProductItem; quantity: number } =>
          Boolean(item.product)
      );

    const productsSubtotal = selectedProducts.reduce(
      (sum, item) => sum + Number(item.product.salePrice) * item.quantity,
      0
    );
    const subtotal = servicesSubtotal + productsSubtotal;

    let discount = 0;
    if (selectedClient && promoChoice !== "none") {
      if (promoChoice === "loyalty_tier" && selectedTierId) {
        const tier = selectedClient.unlockedTiers.find(
          (t) => t.id === selectedTierId
        );
        if (tier) {
          const val = Number(tier.rewardValue);
          if (tier.rewardType === "percentage_discount") {
            discount = servicesSubtotal * (val / 100);
          } else if (tier.rewardType === "fixed_discount") {
            discount = Math.min(servicesSubtotal, val);
          } else if (tier.rewardType === "free_service") {
            const minSrv =
              selectedServices.length > 0
                ? Math.min(...selectedServices.map((s) => Number(s.price)))
                : 0;
            discount = minSrv * (val / 100);
          } else if (tier.rewardType === "free_product") {
            discount = Math.min(productsSubtotal, val);
          }
        }
      } else if (
        promoChoice === "birthday" &&
        selectedClient.birthdayEligible
      ) {
        discount =
          servicesSubtotal * (selectedClient.birthdayDiscountPercent / 100);
      } else if (
        promoChoice === "referral_first_visit" &&
        selectedClient.referralPending
      ) {
        discount = Math.min(
          subtotal,
          Number(selectedClient.referralRewardValue)
        );
      }
    }

    const total = Math.max(0, subtotal - discount);

    return {
      servicesSubtotal: Math.round(servicesSubtotal * 100) / 100,
      productsSubtotal: Math.round(productsSubtotal * 100) / 100,
      subtotal: Math.round(subtotal * 100) / 100,
      discount: Math.round(discount * 100) / 100,
      total: Math.round(total * 100) / 100,
      stampsToEarn,
    };
  }, [
    params.services,
    params.products,
    selectedServiceIds,
    productQuantities,
    selectedClient,
    promoChoice,
    selectedTierId,
  ]);

  function submitCheckout() {
    if (!barberProfileId) {
      toast.error("Selecciona el barbero que atendió.");
      return;
    }

    const productItems = Object.entries(productQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([productId, quantity]) => ({ productId, quantity }));

    if (selectedServiceIds.length === 0 && productItems.length === 0) {
      toast.error("Selecciona al menos un servicio o producto.");
      return;
    }

    startCheckout(async () => {
      const res = await checkoutOrderAction({
        branchId: params.selectedBranchId,
        appointmentId,
        clientId: selectedClient?.id ?? null,
        barberProfileId,
        serviceIds: selectedServiceIds,
        products: productItems,
        paymentMethod,
        promoChoice,
        loyaltyTierId: promoChoice === "loyalty_tier" ? selectedTierId : null,
      });

      if (!res.success || !res.data) {
        toast.error(res.error ?? "No se pudo registrar el cobro.");
        return;
      }

      const stampNote =
        res.data.stampsEarned > 0
          ? ` (+${res.data.stampsEarned} sellos sumados)`
          : "";
      const refNote = res.data.referralRewarded
        ? " · ¡Bono de referido liberado!"
        : "";
      toast.success(
        `Cobro registrado por S/ ${res.data.total}${stampNote}${refNote}`
      );

      setAppointmentId(null);
      setWalkInLabel(null);
      setSelectedServiceIds([]);
      setProductQuantities({});
      selectClient(null);
      setSearchQuery("");

      if (params.initialAppointment) {
        router.push(`/dashboard/caja?branchId=${params.selectedBranchId}`);
      } else {
        router.refresh();
      }
    });
  }

  function openClosureModal(defaultExpectedCash: number) {
    setCountedCash(defaultExpectedCash.toFixed(2));
    setClosureNotes("");
    setClosureOpen(true);
  }

  function submitClosure(closureDate: string) {
    startClosingRegister(async () => {
      const res = await closeCashRegisterAction({
        branchId: params.selectedBranchId,
        closureDate,
        countedCash,
        notes: closureNotes,
      });

      if (!res.success || !res.data) {
        toast.error(res.error ?? "No se pudo registrar el arqueo.");
        return;
      }

      const diff = Number(res.data.difference);
      const diffMsg =
        diff === 0
          ? "Caja cuadrada sin diferencias."
          : diff > 0
            ? `Sobrante de S/ ${diff.toFixed(2)}.`
            : `Faltante de S/ ${Math.abs(diff).toFixed(2)}.`;
      toast.success(`Arqueo registrado. ${diffMsg}`);
      setClosureOpen(false);
      router.refresh();
    });
  }

  return {
    isLookingUp,
    isCheckingOut,
    isClosingRegister,
    appointmentId,
    walkInLabel,
    barberProfileId,
    selectedServiceIds,
    productQuantities,
    searchQuery,
    searchMatches,
    selectedClient,
    paymentMethod,
    promoChoice,
    selectedTierId,
    closureOpen,
    countedCash,
    closureNotes,
    totals,
    setBarberProfileId,
    setSearchQuery,
    setPaymentMethod,
    setPromoChoice,
    setSelectedTierId,
    setClosureOpen,
    setCountedCash,
    setClosureNotes,
    switchBranch,
    toggleService,
    changeProductQty,
    selectClient,
    runClientLookup,
    submitCheckout,
    openClosureModal,
    submitClosure,
  };
}
