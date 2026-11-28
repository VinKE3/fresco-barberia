import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  branches,
  branchInventory,
  inventoryMovements,
  products,
  users,
} from "@/db/schema";
import {
  assertCanOperateBranch,
  resolveAllowedBranches,
} from "@/features/operations/services/agenda.service";
import type { SessionPayload } from "@/lib/security/crypto";
import type {
  CreateProductInput,
  RecordMovementInput,
  TransferStockInput,
  UpdateProductInput,
} from "../schemas/inventory.schemas";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export async function getInventoryDashboardData(
  ctx: SessionPayload,
  branchIdParam?: string
) {
  const { allowedBranches, allActive, selectedBranchId } =
    await resolveAllowedBranches(ctx, branchIdParam);

  const [productRows, movementRows] = await Promise.all([
    selectedBranchId
      ? db
          .select({
            id: products.id,
            sku: products.sku,
            name: products.name,
            brand: products.brand,
            category: products.category,
            usageType: products.usageType,
            unit: products.unit,
            costPrice: products.costPrice,
            salePrice: products.salePrice,
            isActive: products.isActive,
            quantity: sql<number>`coalesce(${branchInventory.quantity}, 0)`,
            minStock: sql<number>`coalesce(${branchInventory.minStock}, 3)`,
          })
          .from(products)
          .leftJoin(
            branchInventory,
            and(
              eq(branchInventory.productId, products.id),
              eq(branchInventory.branchId, selectedBranchId)
            )
          )
          .orderBy(asc(products.usageType), asc(products.name))
      : Promise.resolve([]),
    selectedBranchId
      ? db
          .select({
            id: inventoryMovements.id,
            type: inventoryMovements.type,
            quantityDelta: inventoryMovements.quantityDelta,
            unitCostSnapshot: inventoryMovements.unitCostSnapshot,
            relatedBranchId: inventoryMovements.relatedBranchId,
            notes: inventoryMovements.notes,
            createdAt: inventoryMovements.createdAt,
            productName: products.name,
            productUsageType: products.usageType,
            performedByName: users.fullName,
          })
          .from(inventoryMovements)
          .innerJoin(products, eq(inventoryMovements.productId, products.id))
          .innerJoin(
            users,
            eq(inventoryMovements.performedByUserId, users.id)
          )
          .where(eq(inventoryMovements.branchId, selectedBranchId))
          .orderBy(desc(inventoryMovements.createdAt))
          .limit(20)
      : Promise.resolve([]),
  ]);

  const branchDistrictMap = new Map(
    allActive.map((b) => [b.id, b.district])
  );

  let retailValue = 0;
  let internalValue = 0;
  let lowStockCount = 0;

  for (const row of productRows) {
    if (!row.isActive) continue;
    const costValue = Number(row.costPrice) * row.quantity;
    if (row.usageType === "retail") retailValue += costValue;
    else internalValue += costValue;

    if (row.quantity <= row.minStock) {
      lowStockCount += 1;
    }
  }

  return {
    branches: allowedBranches,
    allBranches: allActive,
    selectedBranchId,
    products: productRows,
    movements: movementRows.map((m) => ({
      ...m,
      relatedBranchDistrict: m.relatedBranchId
        ? branchDistrictMap.get(m.relatedBranchId) ?? null
        : null,
    })),
    metrics: {
      retailValue: round2(retailValue),
      internalValue: round2(internalValue),
      lowStockCount,
      totalProducts: productRows.length,
    },
  };
}

export async function createProduct(input: CreateProductInput) {
  const normalizedSku = input.sku.trim().toUpperCase();
  const [dupSku] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.sku, normalizedSku))
    .limit(1);

  if (dupSku) {
    throw new Error(`Ya existe un producto con el SKU "${normalizedSku}".`);
  }

  const effectiveSalePrice =
    input.usageType === "internal_use" ? "0.00" : Number(input.salePrice).toFixed(2);

  const [created] = await db
    .insert(products)
    .values({
      sku: normalizedSku,
      name: input.name.trim(),
      brand: input.brand.trim() || null,
      category: input.category.trim(),
      usageType: input.usageType,
      unit: input.unit.trim(),
      costPrice: Number(input.costPrice).toFixed(2),
      salePrice: effectiveSalePrice,
      isActive: true,
    })
    .returning({ id: products.id });

  const activeBranches = await db
    .select({ id: branches.id })
    .from(branches)
    .where(eq(branches.isActive, true));

  if (activeBranches.length > 0) {
    await db.insert(branchInventory).values(
      activeBranches.map((b) => ({
        branchId: b.id,
        productId: created.id,
        quantity: 0,
        minStock: input.minStock,
      }))
    );
  }

  return created;
}

export async function updateProduct(
  ctx: SessionPayload,
  input: UpdateProductInput
) {
  assertCanOperateBranch(ctx, input.branchId);

  const normalizedSku = input.sku.trim().toUpperCase();
  const [dupSku] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.sku, normalizedSku), ne(products.id, input.productId)))
    .limit(1);

  if (dupSku) {
    throw new Error(`El SKU "${normalizedSku}" ya está asignado a otro producto.`);
  }

  const effectiveSalePrice =
    input.usageType === "internal_use" ? "0.00" : Number(input.salePrice).toFixed(2);

  await db
    .update(products)
    .set({
      sku: normalizedSku,
      name: input.name.trim(),
      brand: input.brand.trim() || null,
      category: input.category.trim(),
      usageType: input.usageType,
      unit: input.unit.trim(),
      costPrice: Number(input.costPrice).toFixed(2),
      salePrice: effectiveSalePrice,
      isActive: input.isActive,
    })
    .where(eq(products.id, input.productId));

  await db
    .insert(branchInventory)
    .values({
      branchId: input.branchId,
      productId: input.productId,
      quantity: 0,
      minStock: input.minStock,
    })
    .onConflictDoUpdate({
      target: [branchInventory.branchId, branchInventory.productId],
      set: {
        minStock: input.minStock,
      },
    });

  return { productId: input.productId };
}

export async function recordInventoryMovement(
  ctx: SessionPayload,
  input: RecordMovementInput
) {
  assertCanOperateBranch(ctx, input.branchId);

  const [product] = await db
    .select({ id: products.id, costPrice: products.costPrice, name: products.name })
    .from(products)
    .where(eq(products.id, input.productId))
    .limit(1);

  if (!product) {
    throw new Error("El producto no existe.");
  }

  const [inv] = await db
    .select({ id: branchInventory.id, quantity: branchInventory.quantity })
    .from(branchInventory)
    .where(
      and(
        eq(branchInventory.branchId, input.branchId),
        eq(branchInventory.productId, input.productId)
      )
    )
    .limit(1);

  const currentQty = inv?.quantity ?? 0;
  let delta = input.quantity;
  if (input.type === "purchase") delta = Math.abs(input.quantity);
  if (input.type === "internal_consumption") delta = -Math.abs(input.quantity);

  const nextQty = currentQty + delta;
  if (nextQty < 0) {
    throw new Error(
      `Stock insuficiente para "${product.name}" (actual: ${currentQty}).`
    );
  }

  await db
    .insert(branchInventory)
    .values({
      branchId: input.branchId,
      productId: input.productId,
      quantity: nextQty,
      minStock: 3,
    })
    .onConflictDoUpdate({
      target: [branchInventory.branchId, branchInventory.productId],
      set: {
        quantity: nextQty,
      },
    });

  const costSnapshot =
    Number(input.unitCost) > 0
      ? Number(input.unitCost).toFixed(2)
      : product.costPrice;

  if (input.type === "purchase" && Number(input.unitCost) > 0) {
    await db
      .update(products)
      .set({ costPrice: costSnapshot })
      .where(eq(products.id, input.productId));
  }

  await db.insert(inventoryMovements).values({
    branchId: input.branchId,
    productId: input.productId,
    type: input.type,
    quantityDelta: delta,
    unitCostSnapshot: costSnapshot,
    performedByUserId: ctx.userId,
    notes: input.notes.trim() || null,
  });

  return { productId: input.productId, nextQty };
}

export async function transferInventoryBetweenBranches(
  ctx: SessionPayload,
  input: TransferStockInput
) {
  assertCanOperateBranch(ctx, input.fromBranchId);

  const [[product], [destBranch], [originInv]] = await Promise.all([
    db
      .select({ id: products.id, name: products.name, costPrice: products.costPrice })
      .from(products)
      .where(eq(products.id, input.productId))
      .limit(1),
    db
      .select({ id: branches.id, district: branches.district })
      .from(branches)
      .where(and(eq(branches.id, input.toBranchId), eq(branches.isActive, true)))
      .limit(1),
    db
      .select({ id: branchInventory.id, quantity: branchInventory.quantity })
      .from(branchInventory)
      .where(
        and(
          eq(branchInventory.branchId, input.fromBranchId),
          eq(branchInventory.productId, input.productId)
        )
      )
      .limit(1),
  ]);

  if (!product) throw new Error("El producto no existe.");
  if (!destBranch) throw new Error("La sede destino no está disponible.");

  const originQty = originInv?.quantity ?? 0;
  if (originQty < input.quantity) {
    throw new Error(
      `Stock insuficiente en origen para transferir (disponible: ${originQty}).`
    );
  }

  const nextOriginQty = originQty - input.quantity;
  await db
    .update(branchInventory)
    .set({ quantity: nextOriginQty })
    .where(
      and(
        eq(branchInventory.branchId, input.fromBranchId),
        eq(branchInventory.productId, input.productId)
      )
    );

  await db
    .insert(branchInventory)
    .values({
      branchId: input.toBranchId,
      productId: input.productId,
      quantity: input.quantity,
      minStock: 3,
    })
    .onConflictDoUpdate({
      target: [branchInventory.branchId, branchInventory.productId],
      set: {
        quantity: sql`${branchInventory.quantity} + ${input.quantity}`,
      },
    });

  const noteText =
    input.notes.trim() || `Transferencia hacia ${destBranch.district}`;

  await db.insert(inventoryMovements).values([
    {
      branchId: input.fromBranchId,
      productId: input.productId,
      type: "transfer_out",
      quantityDelta: -input.quantity,
      unitCostSnapshot: product.costPrice,
      relatedBranchId: input.toBranchId,
      performedByUserId: ctx.userId,
      notes: noteText,
    },
    {
      branchId: input.toBranchId,
      productId: input.productId,
      type: "transfer_in",
      quantityDelta: input.quantity,
      unitCostSnapshot: product.costPrice,
      relatedBranchId: input.fromBranchId,
      performedByUserId: ctx.userId,
      notes: noteText,
    },
  ]);

  return { productId: input.productId, transferred: input.quantity };
}
