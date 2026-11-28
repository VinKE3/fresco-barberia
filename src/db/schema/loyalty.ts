import {
  boolean,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./_helpers";
import { branches } from "./branches";
import {
  loyaltyLedgerTypeEnum,
  loyaltyRewardTypeEnum,
  referralStatusEnum,
} from "./enums";
import { orders } from "./orders";
import { users } from "./users";

export const loyaltyTiers = pgTable("loyalty_tiers", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  stampsRequired: integer("stamps_required").notNull().unique(),
  rewardType: loyaltyRewardTypeEnum("reward_type").notNull(),
  rewardValue: numeric("reward_value", { precision: 10, scale: 2 })
    .default("0")
    .notNull(),
  description: text("description").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  ...auditColumns,
});

export const promoSettings = pgTable("promo_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: varchar("key", { length: 40 }).default("default").notNull().unique(),
  birthdayDiscountPercent: integer("birthday_discount_percent")
    .default(15)
    .notNull(),
  birthdayMaxUsesPerYear: integer("birthday_max_uses_per_year")
    .default(1)
    .notNull(),
  referralRewardType: loyaltyRewardTypeEnum("referral_reward_type")
    .default("fixed_discount")
    .notNull(),
  referralRewardValue: numeric("referral_reward_value", {
    precision: 10,
    scale: 2,
  })
    .default("10.00")
    .notNull(),
  allowStackingPromos: boolean("allow_stacking_promos")
    .default(false)
    .notNull(),
  stampsCycleMax: integer("stamps_cycle_max").default(9).notNull(),
  ...auditColumns,
});

export const loyaltyLedger = pgTable("loyalty_ledger", {
  id: uuid("id").defaultRandom().primaryKey(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id, { onDelete: "restrict" }),
  orderId: uuid("order_id").references(() => orders.id, {
    onDelete: "set null",
  }),
  loyaltyTierId: uuid("loyalty_tier_id").references(() => loyaltyTiers.id, {
    onDelete: "set null",
  }),
  type: loyaltyLedgerTypeEnum("type").notNull(),
  stampsDelta: integer("stamps_delta").default(0).notNull(),
  scannedByUserId: uuid("scanned_by_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const referrals = pgTable("referrals", {
  id: uuid("id").defaultRandom().primaryKey(),
  referrerId: uuid("referrer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  referredUserId: uuid("referred_user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  status: referralStatusEnum("status")
    .default("pending_first_visit")
    .notNull(),
  qualifyingOrderId: uuid("qualifying_order_id").references(() => orders.id, {
    onDelete: "set null",
  }),
  rewardedAt: timestamp("rewarded_at", { withTimezone: true }),
  ...auditColumns,
});
