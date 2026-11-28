import { randomBytes } from "node:crypto";
import { and, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { barberProfiles, branches, referrals, users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import type { SessionPayload } from "@/lib/security/crypto";
import type { RegisterClientInput } from "../schemas/auth.schemas";

export function normalizePeruWhatsapp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const local9 = digits.startsWith("51") && digits.length === 11
    ? digits.slice(2)
    : digits;
  return `+51${local9}`;
}

function generateQrToken(): string {
  return `FRESCO-QR-${randomBytes(12).toString("hex").toUpperCase()}`;
}

function buildReferralCandidate(username: string): string {
  const clean = username
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 8);
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `${clean || "FRESCO"}-${suffix}`;
}

export async function getActiveBranchesForAuth() {
  return db
    .select({
      id: branches.id,
      name: branches.name,
      district: branches.district,
      slug: branches.slug,
      address: branches.address,
    })
    .from(branches)
    .where(eq(branches.isActive, true))
    .orderBy(branches.name);
}

export async function authenticateUser(
  identifier: string,
  password: string
): Promise<Omit<SessionPayload, "exp">> {
  const normalized = identifier.trim().toLowerCase();

  const [user] = await db
    .select({
      id: users.id,
      role: users.role,
      branchId: users.branchId,
      passwordHash: users.passwordHash,
      isActive: users.isActive,
    })
    .from(users)
    .where(
      or(
        sql`lower(${users.email}) = ${normalized}`,
        sql`lower(${users.username}) = ${normalized}`
      )
    )
    .limit(1);

  if (!user || !user.isActive) {
    throw new Error("Credenciales inválidas. Verifica tu usuario o correo.");
  }

  const validPassword = await verifyPassword(password, user.passwordHash);
  if (!validPassword) {
    throw new Error("Credenciales inválidas. Verifica tu contraseña.");
  }

  const [barber] = await db
    .select({ id: barberProfiles.id })
    .from(barberProfiles)
    .where(eq(barberProfiles.userId, user.id))
    .limit(1);

  return {
    userId: user.id,
    role: user.role,
    branchId: user.branchId,
    isBarber: Boolean(barber),
  };
}

export async function registerClient(
  input: RegisterClientInput
): Promise<Omit<SessionPayload, "exp">> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedUsername = input.username.trim().toLowerCase();
  const normalizedWhatsapp = normalizePeruWhatsapp(input.whatsapp);
  const cleanReferralCode = input.referralCode.trim().toUpperCase();

  const [branch] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(and(eq(branches.id, input.branchId), eq(branches.isActive, true)))
    .limit(1);

  if (!branch) {
    throw new Error("La sede seleccionada no está disponible.");
  }

  const existingUsers = await db
    .select({
      email: users.email,
      username: users.username,
      whatsapp: users.whatsapp,
    })
    .from(users)
    .where(
      or(
        sql`lower(${users.email}) = ${normalizedEmail}`,
        sql`lower(${users.username}) = ${normalizedUsername}`,
        eq(users.whatsapp, normalizedWhatsapp)
      )
    )
    .limit(3);

  for (const existing of existingUsers) {
    if (existing.email.toLowerCase() === normalizedEmail) {
      throw new Error("Ya existe una cuenta registrada con ese correo.");
    }
    if (existing.username.toLowerCase() === normalizedUsername) {
      throw new Error("Ese nombre de usuario ya está en uso.");
    }
    if (existing.whatsapp === normalizedWhatsapp) {
      throw new Error("Ese número de WhatsApp ya está registrado.");
    }
  }

  let referrerId: string | null = null;
  if (cleanReferralCode) {
    const [referrer] = await db
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          sql`upper(${users.referralCode}) = ${cleanReferralCode}`,
          eq(users.isActive, true)
        )
      )
      .limit(1);

    if (!referrer) {
      throw new Error("El código de referido ingresado no es válido.");
    }
    referrerId = referrer.id;
  }

  const passwordHash = await hashPassword(input.password);
  const qrCodeToken = generateQrToken();
  let personalReferralCode = buildReferralCandidate(normalizedUsername);

  // Evitar colisión remota de código de referido
  const [dupRef] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.referralCode, personalReferralCode))
    .limit(1);
  if (dupRef) {
    personalReferralCode = buildReferralCandidate(
      `${normalizedUsername}${randomBytes(1).toString("hex")}`
    );
  }

  const [created] = await db
    .insert(users)
    .values({
      fullName: input.fullName.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      whatsapp: normalizedWhatsapp,
      passwordHash,
      role: "client",
      branchId: branch.id,
      birthDate: input.birthDate,
      qrCodeToken,
      referralCode: personalReferralCode,
      referredByUserId: referrerId,
    })
    .returning({
      id: users.id,
      role: users.role,
      branchId: users.branchId,
    });

  if (referrerId) {
    await db.insert(referrals).values({
      referrerId,
      referredUserId: created.id,
      status: "pending_first_visit",
    });
  }

  return {
    userId: created.id,
    role: created.role,
    branchId: created.branchId,
    isBarber: false,
  };
}
