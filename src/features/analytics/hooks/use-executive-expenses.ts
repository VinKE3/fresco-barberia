"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createExpenseAction,
  deleteExpenseAction,
} from "../actions/finance.actions";

export type ExpenseCategory =
  | "rent"
  | "utilities"
  | "internet"
  | "marketing"
  | "maintenance"
  | "salary"
  | "other";

export function useExecutiveExpenses(params: {
  defaultBranchId: string;
  todayYmd: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [modalOpen, setModalOpen] = useState(false);

  const [branchId, setBranchId] = useState(params.defaultBranchId);
  const [category, setCategory] = useState<ExpenseCategory>("rent");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(params.todayYmd);

  function openModal() {
    setBranchId(params.defaultBranchId);
    setCategory("rent");
    setDescription("");
    setAmount("");
    setExpenseDate(params.todayYmd);
    setModalOpen(true);
  }

  function submitExpense() {
    startTransition(async () => {
      const res = await createExpenseAction({
        branchId,
        category,
        description,
        amount,
        expenseDate,
      });

      if (!res.success) {
        toast.error(res.error ?? "No se pudo registrar el gasto.");
        return;
      }

      toast.success("Gasto registrado en la sede.");
      setModalOpen(false);
      router.refresh();
    });
  }

  function removeExpense(expenseId: string) {
    startTransition(async () => {
      const res = await deleteExpenseAction({ expenseId });
      if (!res.success) {
        toast.error(res.error ?? "No se pudo eliminar el gasto.");
        return;
      }
      toast.success("Gasto eliminado.");
      router.refresh();
    });
  }

  return {
    isPending,
    modalOpen,
    branchId,
    category,
    description,
    amount,
    expenseDate,
    setModalOpen,
    setBranchId,
    setCategory,
    setDescription,
    setAmount,
    setExpenseDate,
    openModal,
    submitExpense,
    removeExpense,
  };
}
