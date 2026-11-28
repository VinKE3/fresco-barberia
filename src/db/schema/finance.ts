import {
  date,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./_helpers";
import { branches } from "./branches";
import { expenseCategoryEnum } from "./enums";
import { users } from "./users";

export const branchExpenses = pgTable(
  "branch_expenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    category: expenseCategoryEnum("category").notNull(),
    description: varchar("description", { length: 180 }).notNull(),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    expenseDate: date("expense_date").notNull(),
    recordedByUserId: uuid("recorded_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    ...auditColumns,
  },
  (table) => [
    index("branch_expenses_branch_date_idx").on(
      table.branchId,
      table.expenseDate
    ),
  ]
);

export const cashRegisterClosures = pgTable(
  "cash_register_closures",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    closureDate: date("closure_date").notNull(),
    expectedCash: numeric("expected_cash", {
      precision: 10,
      scale: 2,
    }).notNull(),
    countedCash: numeric("counted_cash", {
      precision: 10,
      scale: 2,
    }).notNull(),
    difference: numeric("difference", { precision: 10, scale: 2 }).notNull(),
    digitalTotal: numeric("digital_total", { precision: 10, scale: 2 })
      .default("0")
      .notNull(),
    notes: text("notes"),
    closedByUserId: uuid("closed_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    closedAt: timestamp("closed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("cash_closures_branch_date_uidx").on(
      table.branchId,
      table.closureDate
    ),
  ]
);
