import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "owner",
  "manager",
  "barber",
  "client",
]);

export const commissionTypeEnum = pgEnum("commission_type", [
  "none",
  "percentage",
  "fixed",
]);

export const appointmentStatusEnum = pgEnum("appointment_status", [
  "pending",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "no_show",
]);

export const appointmentSourceEnum = pgEnum("appointment_source", [
  "web",
  "walk_in",
  "phone_whatsapp",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "cash",
  "yape",
  "plin",
  "card",
  "mixed",
]);

export const orderStatusEnum = pgEnum("order_status", ["completed", "voided"]);

export const productUsageTypeEnum = pgEnum("product_usage_type", [
  "retail",
  "internal_use",
]);

export const inventoryMovementTypeEnum = pgEnum("inventory_movement_type", [
  "purchase",
  "sale",
  "internal_consumption",
  "adjustment",
  "transfer_in",
  "transfer_out",
]);

export const loyaltyRewardTypeEnum = pgEnum("loyalty_reward_type", [
  "percentage_discount",
  "fixed_discount",
  "free_service",
  "free_product",
]);

export const loyaltyLedgerTypeEnum = pgEnum("loyalty_ledger_type", [
  "stamp_earned",
  "reward_redeemed",
  "referral_bonus",
  "birthday_redeemed",
  "manual_adjustment",
]);

export const referralStatusEnum = pgEnum("referral_status", [
  "pending_first_visit",
  "rewarded",
  "cancelled",
]);

export const expenseCategoryEnum = pgEnum("expense_category", [
  "rent",
  "utilities",
  "internet",
  "marketing",
  "maintenance",
  "salary",
  "other",
]);
