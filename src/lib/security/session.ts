import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  signPayload,
  verifySessionToken,
  type SessionPayload,
  type UserRole,
} from "./crypto";

export const SESSION_COOKIE_NAME = "session_token";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 días

export async function createSessionCookie(
  payload: Omit<SessionPayload, "exp">
): Promise<void> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const fullPayload: SessionPayload = { ...payload, exp };
  const token = await signPayload(JSON.stringify(fullPayload));

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified.valid || !verified.data) {
    return null;
  }

  return verified.data;
}

export async function requireSession(
  allowedRoles?: UserRole[]
): Promise<SessionPayload> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  if (
    allowedRoles &&
    session.role !== "owner" &&
    !allowedRoles.includes(session.role)
  ) {
    redirect(session.role === "client" ? "/mi-cuenta" : "/dashboard");
  }

  return session;
}
