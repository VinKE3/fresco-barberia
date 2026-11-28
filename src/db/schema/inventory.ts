import {
  boolean,
  integer,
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
import { inventoryMovementTypeEnum, productUsageTypeEnum } from "./enums";
import { users } from "./users";

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  sku: varchar("sku", { length: 48 }).notNull().unique(),
  name: varchar("name", { length: 140 }).notNull(),
  brand: varchar("brand", { length: 80 }),
  category: varchar("category", { length: 80 }).notNull(),
  usageType: productUsageTypeEnum("usage_type").notNull(),
  unit: varchar("unit", { length: 30 }).default("unidad").notNull(),
  costPrice: numeric("cost_price", { precision: 10, scale: 2 }).notNull(),
  salePrice: numeric("sale_price", { precision: 10, scale: 2 })
    .default("0")
    .notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  ...auditColumns,
});

export const branchInventory = pgTable(
  "branch_inventory",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    quantity: integer("quantity").default(0).notNull(),
    minStock: integer("min_stock").default(3).notNull(),
    ...auditColumns,
  },
  (table) => [
    uniqueIndex("branch_inventory_branch_product_uidx").on(
      table.branchId,
      table.productId
    ),
  ]
);

export const inventoryMovements = pgTable("inventory_movements", {
  id: uuid("id").defaultRandom().primaryKey(),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id, { onDelete: "restrict" }),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "restrict" }),
  type: inventoryMovementTypeEnum("type").notNull(),
  quantityDelta: integer("quantity_delta").notNull(),
  unitCostSnapshot: numeric("unit_cost_snapshot", {
    precision: 10,
    scale: 2,
  }).notNull(),
  relatedBranchId: uuid("related_branch_id").references(() => branches.id, {
    onDelete: "set null",
  }),
  performedByUserId: uuid("performed_by_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
