import {
  boolean,
  index,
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
import { appointmentSourceEnum, appointmentStatusEnum } from "./enums";
import { barberProfiles, users } from "./users";

export const services = pgTable("services", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  description: text("description"),
  category: varchar("category", { length: 60 }).default("corte").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  stampsAwarded: integer("stamps_awarded").default(1).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  ...auditColumns,
});

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    barberProfileId: uuid("barber_profile_id")
      .notNull()
      .references(() => barberProfiles.id, { onDelete: "restrict" }),
    clientId: uuid("client_id").references(() => users.id, {
      onDelete: "set null",
    }),
    walkInName: varchar("walk_in_name", { length: 120 }),
    walkInPhone: varchar("walk_in_phone", { length: 24 }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    scheduledStart: timestamp("scheduled_start", {
      withTimezone: true,
    }).notNull(),
    scheduledEnd: timestamp("scheduled_end", { withTimezone: true }).notNull(),
    status: appointmentStatusEnum("status").default("confirmed").notNull(),
    source: appointmentSourceEnum("source").default("web").notNull(),
    notes: text("notes"),
    cancelledReason: varchar("cancelled_reason", { length: 240 }),
    ...auditColumns,
  },
  (table) => [
    index("appointments_branch_start_idx").on(
      table.branchId,
      table.scheduledStart
    ),
    index("appointments_barber_start_idx").on(
      table.barberProfileId,
      table.scheduledStart
    ),
  ]
);
