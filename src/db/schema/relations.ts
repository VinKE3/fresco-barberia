import { relations } from "drizzle-orm";
import {
  branches,
  branchScheduleOverrides,
  branchSchedules,
} from "./branches";
import {
  branchInventory,
  inventoryMovements,
  products,
} from "./inventory";
import {
  branchExpenses,
  cashRegisterClosures,
} from "./finance";
import {
  loyaltyLedger,
  loyaltyTiers,
  referrals,
} from "./loyalty";
import { orderItems, orders } from "./orders";
import { appointments, services } from "./services";
import { barberProfiles, barberSchedules, users } from "./users";

export const branchesRelations = relations(branches, ({ many }) => ({
  schedules: many(branchSchedules),
  overrides: many(branchScheduleOverrides),
  users: many(users),
  barberProfiles: many(barberProfiles),
  barberSchedules: many(barberSchedules),
  appointments: many(appointments),
  inventory: many(branchInventory),
  inventoryMovements: many(inventoryMovements, { relationName: "branchMovements" }),
  incomingTransfers: many(inventoryMovements, { relationName: "relatedBranchMovements" }),
  orders: many(orders),
  loyaltyLedger: many(loyaltyLedger),
  expenses: many(branchExpenses),
  cashClosures: many(cashRegisterClosures),
}));

export const branchSchedulesRelations = relations(branchSchedules, ({ one }) => ({
  branch: one(branches, {
    fields: [branchSchedules.branchId],
    references: [branches.id],
  }),
}));

export const branchScheduleOverridesRelations = relations(
  branchScheduleOverrides,
  ({ one }) => ({
    branch: one(branches, {
      fields: [branchScheduleOverrides.branchId],
      references: [branches.id],
    }),
  })
);

export const usersRelations = relations(users, ({ one, many }) => ({
  branch: one(branches, {
    fields: [users.branchId],
    references: [branches.id],
  }),
  referredBy: one(users, {
    fields: [users.referredByUserId],
    references: [users.id],
    relationName: "userReferrals",
  }),
  referredUsers: many(users, { relationName: "userReferrals" }),
  barberProfile: one(barberProfiles, {
    fields: [users.id],
    references: [barberProfiles.userId],
  }),
  appointments: many(appointments),
  clientOrders: many(orders, { relationName: "clientOrders" }),
  createdOrders: many(orders, { relationName: "createdOrders" }),
  inventoryMovements: many(inventoryMovements),
  loyaltyEvents: many(loyaltyLedger, { relationName: "clientLoyalty" }),
  scannedLoyaltyEvents: many(loyaltyLedger, { relationName: "scannedLoyalty" }),
  referralsMade: many(referrals, { relationName: "referrer" }),
  referralReceived: one(referrals, {
    fields: [users.id],
    references: [referrals.referredUserId],
    relationName: "referred",
  }),
}));

export const barberProfilesRelations = relations(
  barberProfiles,
  ({ one, many }) => ({
    user: one(users, {
      fields: [barberProfiles.userId],
      references: [users.id],
    }),
    primaryBranch: one(branches, {
      fields: [barberProfiles.primaryBranchId],
      references: [branches.id],
    }),
    schedules: many(barberSchedules),
    appointments: many(appointments),
    orders: many(orders),
  })
);

export const barberSchedulesRelations = relations(barberSchedules, ({ one }) => ({
  barberProfile: one(barberProfiles, {
    fields: [barberSchedules.barberProfileId],
    references: [barberProfiles.id],
  }),
  branch: one(branches, {
    fields: [barberSchedules.branchId],
    references: [branches.id],
  }),
}));

export const servicesRelations = relations(services, ({ many }) => ({
  appointments: many(appointments),
  orderItems: many(orderItems),
}));

export const appointmentsRelations = relations(appointments, ({ one, many }) => ({
  branch: one(branches, {
    fields: [appointments.branchId],
    references: [branches.id],
  }),
  barberProfile: one(barberProfiles, {
    fields: [appointments.barberProfileId],
    references: [barberProfiles.id],
  }),
  client: one(users, {
    fields: [appointments.clientId],
    references: [users.id],
  }),
  service: one(services, {
    fields: [appointments.serviceId],
    references: [services.id],
  }),
  orders: many(orders),
}));

export const productsRelations = relations(products, ({ many }) => ({
  branchInventory: many(branchInventory),
  movements: many(inventoryMovements),
  orderItems: many(orderItems),
}));

export const branchInventoryRelations = relations(branchInventory, ({ one }) => ({
  branch: one(branches, {
    fields: [branchInventory.branchId],
    references: [branches.id],
  }),
  product: one(products, {
    fields: [branchInventory.productId],
    references: [products.id],
  }),
}));

export const inventoryMovementsRelations = relations(
  inventoryMovements,
  ({ one }) => ({
    branch: one(branches, {
      fields: [inventoryMovements.branchId],
      references: [branches.id],
      relationName: "branchMovements",
    }),
    relatedBranch: one(branches, {
      fields: [inventoryMovements.relatedBranchId],
      references: [branches.id],
      relationName: "relatedBranchMovements",
    }),
    product: one(products, {
      fields: [inventoryMovements.productId],
      references: [products.id],
    }),
    performedBy: one(users, {
      fields: [inventoryMovements.performedByUserId],
      references: [users.id],
    }),
  })
);

export const ordersRelations = relations(orders, ({ one, many }) => ({
  branch: one(branches, {
    fields: [orders.branchId],
    references: [branches.id],
  }),
  appointment: one(appointments, {
    fields: [orders.appointmentId],
    references: [appointments.id],
  }),
  client: one(users, {
    fields: [orders.clientId],
    references: [users.id],
    relationName: "clientOrders",
  }),
  barberProfile: one(barberProfiles, {
    fields: [orders.barberProfileId],
    references: [barberProfiles.id],
  }),
  createdBy: one(users, {
    fields: [orders.createdByUserId],
    references: [users.id],
    relationName: "createdOrders",
  }),
  items: many(orderItems),
  loyaltyEvents: many(loyaltyLedger),
  qualifyingReferrals: many(referrals),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  service: one(services, {
    fields: [orderItems.serviceId],
    references: [services.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const loyaltyTiersRelations = relations(loyaltyTiers, ({ many }) => ({
  ledgerEvents: many(loyaltyLedger),
}));

export const loyaltyLedgerRelations = relations(loyaltyLedger, ({ one }) => ({
  client: one(users, {
    fields: [loyaltyLedger.clientId],
    references: [users.id],
    relationName: "clientLoyalty",
  }),
  branch: one(branches, {
    fields: [loyaltyLedger.branchId],
    references: [branches.id],
  }),
  order: one(orders, {
    fields: [loyaltyLedger.orderId],
    references: [orders.id],
  }),
  loyaltyTier: one(loyaltyTiers, {
    fields: [loyaltyLedger.loyaltyTierId],
    references: [loyaltyTiers.id],
  }),
  scannedBy: one(users, {
    fields: [loyaltyLedger.scannedByUserId],
    references: [users.id],
    relationName: "scannedLoyalty",
  }),
}));

export const referralsRelations = relations(referrals, ({ one }) => ({
  referrer: one(users, {
    fields: [referrals.referrerId],
    references: [users.id],
    relationName: "referrer",
  }),
  referredUser: one(users, {
    fields: [referrals.referredUserId],
    references: [users.id],
    relationName: "referred",
  }),
  qualifyingOrder: one(orders, {
    fields: [referrals.qualifyingOrderId],
    references: [orders.id],
  }),
}));

export const branchExpensesRelations = relations(branchExpenses, ({ one }) => ({
  branch: one(branches, {
    fields: [branchExpenses.branchId],
    references: [branches.id],
  }),
  recordedBy: one(users, {
    fields: [branchExpenses.recordedByUserId],
    references: [users.id],
  }),
}));

export const cashRegisterClosuresRelations = relations(
  cashRegisterClosures,
  ({ one }) => ({
    branch: one(branches, {
      fields: [cashRegisterClosures.branchId],
      references: [branches.id],
    }),
    closedBy: one(users, {
      fields: [cashRegisterClosures.closedByUserId],
      references: [users.id],
    }),
  })
);
