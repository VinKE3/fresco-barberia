import {
  boolean,
  date,
  pgTable,
  smallint,
  time,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./_helpers";

export const branches = pgTable("branches", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 60 }).notNull().unique(),
  address: varchar("address", { length: 255 }).notNull(),
  district: varchar("district", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  timezone: varchar("timezone", { length: 64 }).default("America/Lima").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  ...auditColumns,
});

export const branchSchedules = pgTable(
  "branch_schedules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    dayOfWeek: smallint("day_of_week").notNull(),
    isOpen: boolean("is_open").default(true).notNull(),
    openTime: time("open_time").notNull(),
    closeTime: time("close_time").notNull(),
    breakStart: time("break_start"),
    breakEnd: time("break_end"),
  },
  (table) => [
    uniqueIndex("branch_schedules_branch_day_uidx").on(
      table.branchId,
      table.dayOfWeek
    ),
  ]
);

export const branchScheduleOverrides = pgTable(
  "branch_schedule_overrides",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    isOpen: boolean("is_open").default(false).notNull(),
    openTime: time("open_time"),
    closeTime: time("close_time"),
    reason: varchar("reason", { length: 180 }).notNull(),
    ...auditColumns,
  },
  (table) => [
    uniqueIndex("branch_schedule_overrides_branch_date_uidx").on(
      table.branchId,
      table.date
    ),
  ]
);
