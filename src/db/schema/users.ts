import {
  type AnyPgColumn,
  boolean,
  date,
  integer,
  numeric,
  pgTable,
  smallint,
  text,
  time,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./_helpers";
import { branches } from "./branches";
import { commissionTypeEnum, userRoleEnum } from "./enums";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  username: varchar("username", { length: 60 }).notNull().unique(),
  fullName: varchar("full_name", { length: 140 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  whatsapp: varchar("whatsapp", { length: 24 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").default("client").notNull(),
  branchId: uuid("branch_id").references(() => branches.id, {
    onDelete: "set null",
  }),
  birthDate: date("birth_date"),
  qrCodeToken: varchar("qr_code_token", { length: 64 }).notNull().unique(),
  referralCode: varchar("referral_code", { length: 24 }).notNull().unique(),
  referredByUserId: uuid("referred_by_user_id").references(
    (): AnyPgColumn => users.id,
    { onDelete: "set null" }
  ),
  loyaltyStamps: integer("loyalty_stamps").default(0).notNull(),
  totalVisits: integer("total_visits").default(0).notNull(),
  noShowCount: integer("no_show_count").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  ...auditColumns,
});

export const barberProfiles = pgTable("barber_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  primaryBranchId: uuid("primary_branch_id")
    .notNull()
    .references(() => branches.id, { onDelete: "restrict" }),
  displayName: varchar("display_name", { length: 100 }).notNull(),
  specialty: varchar("specialty", { length: 140 }),
  commissionType: commissionTypeEnum("commission_type")
    .default("none")
    .notNull(),
  serviceCommissionValue: numeric("service_commission_value", {
    precision: 10,
    scale: 2,
  })
    .default("0")
    .notNull(),
  productCommissionRate: numeric("product_commission_rate", {
    precision: 5,
    scale: 2,
  })
    .default("0")
    .notNull(),
  isAcceptingBookings: boolean("is_accepting_bookings").default(true).notNull(),
  ...auditColumns,
});

export const barberSchedules = pgTable(
  "barber_schedules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    barberProfileId: uuid("barber_profile_id")
      .notNull()
      .references(() => barberProfiles.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    dayOfWeek: smallint("day_of_week").notNull(),
    isWorking: boolean("is_working").default(true).notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
  },
  (table) => [
    uniqueIndex("barber_schedules_barber_day_uidx").on(
      table.barberProfileId,
      table.dayOfWeek
    ),
  ]
);
