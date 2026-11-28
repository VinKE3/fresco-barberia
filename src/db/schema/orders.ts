import {
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./_helpers";
import { branches } from "./branches";
import { orderStatusEnum, paymentMethodEnum } from "./enums";
import { products } from "./inventory";
import { appointments, services } from "./services";
import { barberProfiles, users } from "./users";

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    appointmentId: uuid("appointment_id").references(() => appointments.id, {
      onDelete: "set null",
    }),
    clientId: uuid("client_id").references(() => users.id, {
      onDelete: "set null",
    }),
    barberProfileId: uuid("barber_profile_id").references(
      () => barberProfiles.id,
      { onDelete: "set null" }
    ),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
    discountAmount: numeric("discount_amount", { precision: 10, scale: 2 })
      .default("0")
      .notNull(),
    discountReason: varchar("discount_reason", { length: 120 }),
    total: numeric("total", { precision: 10, scale: 2 }).notNull(),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    barberCommissionAmount: numeric("barber_commission_amount", {
      precision: 10,
      scale: 2,
    })
      .default("0")
      .notNull(),
    status: orderStatusEnum("status").default("completed").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }).defaultNow().notNull(),
    ...auditColumns,
  },
  (table) => [index("orders_branch_paid_idx").on(table.branchId, table.paidAt)]
);

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  itemType: varchar("item_type", { length: 20 }).notNull(),
  serviceId: uuid("service_id").references(() => services.id, {
    onDelete: "set null",
  }),
  productId: uuid("product_id").references(() => products.id, {
    onDelete: "set null",
  }),
  description: varchar("description", { length: 160 }).notNull(),
  quantity: integer("quantity").default(1).notNull(),
  unitCostSnapshot: numeric("unit_cost_snapshot", { precision: 10, scale: 2 })
    .default("0")
    .notNull(),
  unitPriceSnapshot: numeric("unit_price_snapshot", {
    precision: 10,
    scale: 2,
  }).notNull(),
  lineTotal: numeric("line_total", { precision: 10, scale: 2 }).notNull(),
});
