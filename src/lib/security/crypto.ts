export type UserRole = "owner" | "manager" | "barber" | "client";

export type SessionPayload = {
  userId: string;
  role: UserRole;
  branchId?: string | null;
  isBarber?: boolean;
  exp?: number;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(base64Url: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(base64Url)) return null;
  try {
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
    return null;
  }
  const buffer = new ArrayBuffer(hex.length / 2);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

export async function signPayload(
  payload: string,
  secret = process.env.AUTH_SECRET
): Promise<string> {
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET inválido: debe tener al menos 32 caracteres.");
  }
  const key = await getHmacKey(secret);
  const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const encodedPayload = bytesToBase64Url(encoder.encode(payload));
  return `${encodedPayload}.${bufferToHex(signatureBuffer)}`;
}

export async function verifySignedPayload<T = string>(
  signedValue: string,
  secret = process.env.AUTH_SECRET
): Promise<{ valid: boolean; data?: T }> {
  if (!secret || secret.length < 32) {
    return { valid: false };
  }

  const parts = signedValue.split(".");
  if (parts.length !== 2) return { valid: false };

  const [encodedPayload, signatureHex] = parts;
  const payloadBytes = base64UrlToBytes(encodedPayload);
  const signatureBytes = hexToBytes(signatureHex);
  if (!payloadBytes || !signatureBytes) return { valid: false };

  try {
    const rawPayload = decoder.decode(payloadBytes);
    const key = await getHmacKey(secret);
    // crypto.subtle.verify realiza comparación en tiempo constante (previene Timing Attacks)
    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes,
      encoder.encode(rawPayload)
    );

    if (!isValid) return { valid: false };

    try {
      return { valid: true, data: JSON.parse(rawPayload) as T };
    } catch {
      return { valid: true, data: rawPayload as unknown as T };
    }
  } catch {
    return { valid: false };
  }
}

export async function verifySessionToken(
  token: string,
  secret = process.env.AUTH_SECRET
): Promise<{ valid: boolean; data?: SessionPayload }> {
  const verified = await verifySignedPayload<SessionPayload>(token, secret);
  if (!verified.valid || !verified.data || typeof verified.data !== "object") {
    return { valid: false };
  }

  const { userId, role, exp } = verified.data;
  if (!userId || !role) {
    return { valid: false };
  }

  if (typeof exp === "number" && exp <= Math.floor(Date.now() / 1000)) {
    return { valid: false };
  }

  return { valid: true, data: verified.data };
}
