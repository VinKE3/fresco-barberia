"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createProductAction,
  recordMovementAction,
  transferStockAction,
  updateProductAction,
} from "../actions/inventory.actions";

export type InventoryProductRow = {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  category: string;
  usageType: "retail" | "internal_use";
  unit: string;
  costPrice: string;
  salePrice: string;
  isActive: boolean;
  quantity: number;
  minStock: number;
};

type ProductFormState = {
  mode: "create" | "edit";
  productId?: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  usageType: "retail" | "internal_use";
  unit: string;
  costPrice: string;
  salePrice: string;
  minStock: number;
  isActive: boolean;
};

type MovementFormState = {
  productId: string;
  productName: string;
  type: "purchase" | "internal_consumption" | "adjustment";
  quantity: number;
  unitCost: string;
  notes: string;
};

type TransferFormState = {
  productId: string;
  productName: string;
  toBranchId: string;
  quantity: number;
  notes: string;
};

export function useInventoryManager(params: {
  selectedBranchId: string;
  allBranches: Array<{ id: string; district: string }>;
  products: InventoryProductRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [usageFilter, setUsageFilter] = useState<
    "all" | "retail" | "internal_use"
  >("all");
  const [searchTerm, setSearchTerm] = useState("");

  const [productForm, setProductForm] = useState<ProductFormState | null>(null);
  const [movementForm, setMovementForm] = useState<MovementFormState | null>(
    null
  );
  const [transferForm, setTransferForm] = useState<TransferFormState | null>(
    null
  );

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return params.products.filter((p) => {
      if (usageFilter !== "all" && p.usageType !== usageFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.brand?.toLowerCase().includes(q) ?? false) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [params.products, usageFilter, searchTerm]);

  function switchBranch(nextBranchId: string) {
    router.push(`/dashboard/inventario?branchId=${nextBranchId}`);
  }

  function openCreateProduct() {
    setProductForm({
      mode: "create",
      sku: "",
      name: "",
      brand: "",
      category: "Styling",
      usageType: "retail",
      unit: "unidad",
      costPrice: "15.00",
      salePrice: "30.00",
      minStock: 3,
      isActive: true,
    });
  }

  function openEditProduct(p: InventoryProductRow) {
    setProductForm({
      mode: "edit",
      productId: p.id,
      sku: p.sku,
      name: p.name,
      brand: p.brand ?? "",
      category: p.category,
      usageType: p.usageType,
      unit: p.unit,
      costPrice: p.costPrice,
      salePrice: p.salePrice,
      minStock: p.minStock,
      isActive: p.isActive,
    });
  }

  function submitProductForm() {
    if (!productForm) return;

    startTransition(async () => {
      if (productForm.mode === "create") {
        const res = await createProductAction({
          sku: productForm.sku,
          name: productForm.name,
          brand: productForm.brand,
          category: productForm.category,
          usageType: productForm.usageType,
          unit: productForm.unit,
          costPrice: productForm.costPrice,
          salePrice:
            productForm.usageType === "internal_use"
              ? "0.00"
              : productForm.salePrice,
          minStock: productForm.minStock,
        });
        if (!res.success) {
          toast.error(res.error ?? "No se pudo crear el producto.");
          return;
        }
        toast.success("Producto registrado en todas las sedes.");
      } else if (productForm.productId) {
        const res = await updateProductAction({
          productId: productForm.productId,
          branchId: params.selectedBranchId,
          sku: productForm.sku,
          name: productForm.name,
          brand: productForm.brand,
          category: productForm.category,
          usageType: productForm.usageType,
          unit: productForm.unit,
          costPrice: productForm.costPrice,
          salePrice:
            productForm.usageType === "internal_use"
              ? "0.00"
              : productForm.salePrice,
          minStock: productForm.minStock,
          isActive: productForm.isActive,
        });
        if (!res.success) {
          toast.error(res.error ?? "No se pudo actualizar el producto.");
          return;
        }
        toast.success("Producto actualizado.");
      }

      setProductForm(null);
      router.refresh();
    });
  }

  function openMovementModal(
    p: InventoryProductRow,
    type: "purchase" | "internal_consumption" | "adjustment"
  ) {
    setMovementForm({
      productId: p.id,
      productName: p.name,
      type,
      quantity: 1,
      unitCost: p.costPrice,
      notes: "",
    });
  }

  function submitMovementForm() {
    if (!movementForm) return;

    startTransition(async () => {
      const res = await recordMovementAction({
        branchId: params.selectedBranchId,
        productId: movementForm.productId,
        type: movementForm.type,
        quantity: movementForm.quantity,
        unitCost: movementForm.unitCost,
        notes: movementForm.notes,
      });

      if (!res.success) {
        toast.error(res.error ?? "No se pudo registrar el movimiento.");
        return;
      }

      toast.success("Movimiento guardado en Kardex.");
      setMovementForm(null);
      router.refresh();
    });
  }

  function openTransferModal(p: InventoryProductRow) {
    const otherBranch = params.allBranches.find(
      (b) => b.id !== params.selectedBranchId
    );
    if (!otherBranch) {
      toast.error("Necesitas al menos 2 sedes activas para transferir stock.");
      return;
    }
    setTransferForm({
      productId: p.id,
      productName: p.name,
      toBranchId: otherBranch.id,
      quantity: 1,
      notes: "",
    });
  }

  function submitTransferForm() {
    if (!transferForm) return;

    startTransition(async () => {
      const res = await transferStockAction({
        fromBranchId: params.selectedBranchId,
        toBranchId: transferForm.toBranchId,
        productId: transferForm.productId,
        quantity: transferForm.quantity,
        notes: transferForm.notes,
      });

      if (!res.success) {
        toast.error(res.error ?? "No se pudo realizar la transferencia.");
        return;
      }

      toast.success("Stock transferido entre sedes correctamente.");
      setTransferForm(null);
      router.refresh();
    });
  }

  return {
    isPending,
    usageFilter,
    searchTerm,
    filteredProducts,
    productForm,
    movementForm,
    transferForm,
    setUsageFilter,
    setSearchTerm,
    setProductForm,
    setMovementForm,
    setTransferForm,
    switchBranch,
    openCreateProduct,
    openEditProduct,
    submitProductForm,
    openMovementModal,
    submitMovementForm,
    openTransferModal,
    submitTransferForm,
  };
}
