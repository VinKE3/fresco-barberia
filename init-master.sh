#!/usr/bin/env bash

set -euo pipefail

PROJECT_NAME="${1:-.}"

if [ "$PROJECT_NAME" = "." ] && [ -f "package.json" ]; then
  echo "❌ Error: Ya existe un package.json en la carpeta actual."
  exit 1
fi

echo "🚀 [1/9] Creando proyecto base Next.js (App Router, TS, Tailwind v4)..."
if [ "$PROJECT_NAME" = "." ]; then
  APP_NAME="$(basename "$PWD" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9._-]/-/g')"
  TMP_DIR="$(mktemp -d)"
  trap 'rm -rf "$TMP_DIR"' EXIT

  npx create-next-app@latest "$TMP_DIR/$APP_NAME" \
    --typescript \
    --tailwind \
    --eslint \
    --app \
    --src-dir \
    --import-alias "@/*" \
    --use-npm \
    --yes \
    --disable-git \
    --skip-install

  (
    shopt -s dotglob nullglob
    mv "$TMP_DIR/$APP_NAME"/* ./
  )
  rm -rf "$TMP_DIR"
  trap - EXIT
  npm install
else
  npx create-next-app@latest "$PROJECT_NAME" \
    --typescript \
    --tailwind \
    --eslint \
    --app \
    --src-dir \
    --import-alias "@/*" \
    --use-npm \
    --yes \
    --disable-git

  cd "$PROJECT_NAME"
fi

echo "📦 [2/9] Instalando dependencias de backend, base de datos y validación..."
npm install drizzle-orm postgres zod react-hook-form @hookform/resolvers lucide-react clsx tailwind-merge sonner
npm install -D drizzle-kit dotenv tsx

echo "🎨 [3/9] Inicializando shadcn/ui (Tailwind v4) e instalando componentes..."
npx shadcn@latest init -d -y
npx shadcn@latest add button input label field card table badge sheet dropdown-menu command dialog sonner -y -o

echo "📁 [4/9] Creando arquitectura modular y carpetas de seguridad..."
mkdir -p src/app/\(auth\)
mkdir -p src/app/\(dashboard\)
mkdir -p src/app/api
mkdir -p src/components/shared
mkdir -p src/features/_example/{api,actions,components,hooks,schemas,services}
mkdir -p src/db/schema
mkdir -p src/db/migrations
mkdir -p src/lib/security

printf 'export {};\n' > src/db/schema/index.ts
for method in get post patch delete; do
  printf 'export {};\n' > "src/features/_example/api/${method}.ts"
done

echo "⚙️ [5/9] Inyectando utilidades base y validación de entorno CI/CD safe..."

# 1. Validación de entorno compatible con builds sin secretos (SKIP_ENV_VALIDATION)
cat << 'EOF' > src/env.ts
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url("DATABASE_URL debe ser una URL válida de PostgreSQL"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET debe tener al menos 32 caracteres"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
});

function validateEnv() {
  if (process.env.SKIP_ENV_VALIDATION === "true") {
    return process.env as unknown as z.infer<typeof envSchema>;
  }
  return envSchema.parse(process.env);
}

export const env = validateEnv();
EOF

# 2. Wrapper para Server Actions seguros
cat << 'EOF' > src/lib/safe-action.ts
import { unstable_rethrow } from "next/navigation";

export type ActionResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
  details?: unknown;
};

export async function safeAction<T>(
  action: () => Promise<T>
): Promise<ActionResponse<T>> {
  try {
    const data = await action();
    return { success: true, data };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message =
      err instanceof Error ? err.message : "Error inesperado al procesar la solicitud.";
    console.error("[Safe Action Error]:", err);
    return { success: false, error: message };
  }
}
EOF

# 3. Columnas de auditoría para tablas de Drizzle
cat << 'EOF' > src/db/schema/_helpers.ts
import { timestamp } from "drizzle-orm/pg-core";

export const auditColumns = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
};
EOF

# 4. Conexión Drizzle con singleton en desarrollo (listo para Supabase Pooler con prepare: false)
cat << 'EOF' > src/db/index.ts
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { env } from "@/env";

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.postgresClient ?? postgres(env.DATABASE_URL, { prepare: false });

if (env.NODE_ENV !== "production") {
  globalForDb.postgresClient = client;
}

export const db = drizzle(client, { schema });
EOF

# 5. Configuración de Drizzle Kit
cat << 'EOF' > drizzle.config.ts
import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
EOF

# 6. Scripts de base de datos en package.json
node -e '
const fs = require("fs");
const pkg = JSON.parse(fs.readFileSync("./package.json", "utf8"));
pkg.scripts = pkg.scripts || {};
pkg.scripts["db:push"] = "drizzle-kit push";
pkg.scripts["db:generate"] = "drizzle-kit generate";
pkg.scripts["db:migrate"] = "drizzle-kit migrate";
pkg.scripts["db:studio"] = "drizzle-kit studio";
fs.writeFileSync("./package.json", JSON.stringify(pkg, null, 2) + "\n");
'

cat << 'EOF' > .env.example
DATABASE_URL="postgresql://usuario:password@localhost:5432/nombre_db"
AUTH_SECRET="cambiar_por_un_secreto_aleatorio_de_minimo_32_caracteres"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
# SKIP_ENV_VALIDATION="true"
EOF

GENERATED_SECRET="$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
cat << EOF > .env.local
DATABASE_URL="postgresql://usuario:password@localhost:5432/nombre_db"
AUTH_SECRET="${GENERATED_SECRET}"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
# SKIP_ENV_VALIDATION="true"
EOF

if [ -f ".gitignore" ] && grep -qE '^\.env\*?$' .gitignore && ! grep -qFx '!.env.example' .gitignore; then
  printf '\n!.env.example\n' >> .gitignore
fi

echo "🛡️ [6/9] Inyectando seguridad Zero Trust (Web Crypto Edge, Anti-Spoofing, RBAC)..."

# 1. Cabeceras HTTP de seguridad
cat << 'EOF' > next.config.ts
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
EOF

# 2. Criptografía HMAC con Web Crypto API (100% compatible con Edge Proxy y Node.js)
cat << 'EOF' > src/lib/security/crypto.ts
export type UserRole = "user" | "admin" | "moderator";

export type SessionPayload = {
  userId: string;
  role: UserRole;
  tenantId?: string;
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
EOF

# 3. Extractor de IP endurecido contra IP Spoofing
cat << 'EOF' > src/lib/security/get-client-ip.ts
import { headers } from "next/headers";

export async function getClientIp(): Promise<string> {
  const headerStore = await headers();

  // 1. Cloudflare (inyectado en el borde, no falsificable por cliente)
  const cfIp = headerStore.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  // 2. Vercel Edge
  const vercelIp = headerStore.get("x-vercel-forwarded-for");
  if (vercelIp) return vercelIp.split(",")[0].trim();

  // 3. Proxy inverso confiable (Nginx / Traefik)
  const realIp = headerStore.get("x-real-ip");
  if (realIp) return realIp.trim();

  // 4. Fallback: última IP agregada por el proxy confiable en x-forwarded-for
  const forwardedFor = headerStore.get("x-forwarded-for");
  if (forwardedFor) {
    const ips = forwardedFor
      .split(",")
      .map((ip) => ip.trim())
      .filter(Boolean);
    if (ips.length > 0) return ips[ips.length - 1];
  }

  return "127.0.0.1";
}
EOF

# 4. Rate Limiter en memoria (NOTA: solo efectivo en VPS/Docker persistente; usar Upstash Redis en Serverless)
cat << 'EOF' > src/lib/security/rate-limit.ts
type RateLimitConfig = {
  intervalMs: number;
  maxRequests: number;
  maxEntries?: number;
};

type ClientRecord = {
  count: number;
  resetAt: number;
};

export class MemoryRateLimiter {
  private cache = new Map<string, ClientRecord>();
  private intervalMs: number;
  private maxRequests: number;
  private maxEntries: number;

  constructor({ intervalMs, maxRequests, maxEntries = 10_000 }: RateLimitConfig) {
    this.intervalMs = intervalMs;
    this.maxRequests = maxRequests;
    this.maxEntries = maxEntries;
    if (typeof setInterval !== "undefined") {
      setInterval(() => this.cleanup(), 5 * 60 * 1000).unref?.();
    }
  }

  public check(identifier: string): {
    success: boolean;
    limit: number;
    remaining: number;
    resetInSeconds: number;
  } {
    const now = Date.now();
    const record = this.cache.get(identifier);

    if (!record || now > record.resetAt) {
      if (this.cache.size >= this.maxEntries) {
        this.cleanup();
        if (this.cache.size >= this.maxEntries) {
          const oldestKey = this.cache.keys().next().value;
          if (oldestKey !== undefined) this.cache.delete(oldestKey);
        }
      }

      this.cache.set(identifier, {
        count: 1,
        resetAt: now + this.intervalMs,
      });
      return {
        success: true,
        limit: this.maxRequests,
        remaining: this.maxRequests - 1,
        resetInSeconds: Math.ceil(this.intervalMs / 1000),
      };
    }

    if (record.count >= this.maxRequests) {
      return {
        success: false,
        limit: this.maxRequests,
        remaining: 0,
        resetInSeconds: Math.ceil((record.resetAt - now) / 1000),
      };
    }

    record.count += 1;
    return {
      success: true,
      limit: this.maxRequests,
      remaining: this.maxRequests - record.count,
      resetInSeconds: Math.ceil((record.resetAt - now) / 1000),
    };
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.cache.entries()) {
      if (now > record.resetAt) {
        this.cache.delete(key);
      }
    }
  }
}

const globalForRateLimit = globalThis as unknown as {
  authLimiter?: MemoryRateLimiter;
  mutationLimiter?: MemoryRateLimiter;
};

export const authLimiter =
  globalForRateLimit.authLimiter ??
  new MemoryRateLimiter({ intervalMs: 60 * 1000, maxRequests: 5 });

export const mutationLimiter =
  globalForRateLimit.mutationLimiter ??
  new MemoryRateLimiter({ intervalMs: 10 * 1000, maxRequests: 10 });

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.authLimiter = authLimiter;
  globalForRateLimit.mutationLimiter = mutationLimiter;
}
EOF

# 5. Pipeline de ejecución protegida con verificación real de firma
cat << 'EOF' > src/lib/security/action-guard.ts
import { z } from "zod";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import {
  verifySessionToken,
  type UserRole,
  type SessionPayload,
} from "./crypto";
import type { ActionResponse } from "@/lib/safe-action";

export type { UserRole, SessionPayload };

async function getAuthenticatedContext(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;

  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified.valid || !verified.data) {
    return null;
  }

  return verified.data;
}

export function guardedAction<TInput, TOutput>(options: {
  schema: z.ZodType<TInput>;
  requiredRole?: UserRole;
  action: (data: TInput, ctx: SessionPayload) => Promise<TOutput>;
}) {
  return async (rawData: unknown): Promise<ActionResponse<TOutput>> => {
    try {
      const ctx = await getAuthenticatedContext();
      if (!ctx) {
        return {
          success: false,
          error: "Sesión inválida o expirada. Inicie sesión nuevamente.",
        };
      }

      if (
        options.requiredRole &&
        ctx.role !== options.requiredRole &&
        ctx.role !== "admin"
      ) {
        return {
          success: false,
          error: "Permisos insuficientes para realizar esta acción.",
        };
      }

      const parsedData = options.schema.parse(rawData);
      const result = await options.action(parsedData, ctx);
      return { success: true, data: result };
    } catch (err: unknown) {
      unstable_rethrow(err);
      if (err instanceof z.ZodError) {
        return {
          success: false,
          error: "Datos de entrada inválidos",
          details: z.flattenError(err),
        };
      }
      console.error("[Guarded Action Error]:", err);
      return { success: false, error: "Error interno al procesar la solicitud." };
    }
  };
}
EOF

# 6. Proxy perimetral Next.js 16 validando firma HMAC (sin cookies falsificables)
cat << 'EOF' > src/proxy.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken } from "@/lib/security/crypto";

const PUBLIC_ROUTES = ["/", "/login", "/register", "/forgot-password", "/api/public"];
const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];
const ADMIN_ROUTES = ["/admin", "/api/admin"];

function matchesRoute(pathname: string, routes: string[]): boolean {
  return routes.some((route) =>
    route === "/" ? pathname === "/" : pathname === route || pathname.startsWith(`${route}/`)
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    /\.(png|jpg|jpeg|svg|webp|ico)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get("session_token")?.value;
  const isPublicRoute = matchesRoute(pathname, PUBLIC_ROUTES);
  const isAuthRoute = matchesRoute(pathname, AUTH_ROUTES);
  const isAdminRoute = matchesRoute(pathname, ADMIN_ROUTES);

  const session = sessionCookie
    ? await verifySessionToken(sessionCookie)
    : { valid: false, data: undefined };

  // 1. Bloquear acceso sin sesión válida a rutas privadas
  if (!session.valid && !isPublicRoute) {
    if (pathname.startsWith("/api/")) {
      const response = NextResponse.json({ error: "No autenticado" }, { status: 401 });
      if (sessionCookie) response.cookies.delete("session_token");
      return response;
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    const response = NextResponse.redirect(loginUrl);
    if (sessionCookie) response.cookies.delete("session_token");
    return response;
  }

  // 2. Redirigir usuarios autenticados fuera de páginas de autenticación
  if (session.valid && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // 3. Verificar rol extraído del payload firmado criptográficamente
  if (isAdminRoute && session.data?.role !== "admin") {
    return NextResponse.json(
      { error: "Acceso denegado: permisos insuficientes" },
      { status: 403 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
EOF

echo "🎨 [7/9] Añadiendo tokens semánticos extra (success, warning) compatibles con Tailwind v4..."
# Respetamos el globals.css v4 generado por shadcn/ui y anexamos los tokens semánticos faltantes
cat << 'EOF' >> src/app/globals.css

/* Tokens semánticos adicionales de estado (Tailwind v4) */
:root {
  --success: oklch(0.627 0.194 149.214);
  --success-foreground: oklch(0.985 0 0);
  --warning: oklch(0.769 0.188 70.08);
  --warning-foreground: oklch(0.145 0 0);
}

.dark {
  --success: oklch(0.696 0.17 162.48);
  --success-foreground: oklch(0.145 0 0);
  --warning: oklch(0.828 0.189 84.429);
  --warning-foreground: oklch(0.145 0 0);
}

@theme inline {
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
}
EOF

echo "🔔 [8/9] Configurando Toaster global en layout principal..."
cat << 'EOF' > src/app/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Plataforma Web Modular",
  description: "Arquitectura escalable y segura",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`dark ${geistSans.variable} ${geistMono.variable}`}>
      <body className="antialiased">
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
EOF

echo "🧠 [9/9] Generando progress.md, .cursorrules y primer commit en Git..."

cat << 'EOF' > progress.md
# Estado del Proyecto: En Planificación

## 1. Objetivo General
Definir el propósito central del sistema.

## 2. Decisiones Técnicas Clave
- Framework: Next.js 16 (App Router + `proxy.ts`) + TypeScript estricto + Tailwind CSS v4.
- Base de Datos: PostgreSQL con Drizzle ORM (`prepare: false` para Supabase Pooler).
- UI: Tokens semánticos centralizados (`globals.css` `@theme inline`) + shadcn/ui (`field`, `label`, etc.) + Sonner.
- Seguridad: Web Crypto API HMAC (Edge compatible), sesión firmada con rol y expiración embebidos, Anti-IP Spoofing, Zero Trust RBAC.
- Estética: Inspirada en Linear / Supabase (Bento Grids asimétricos, tablas densas, sin clichés).

## 3. Estado de Módulos
- [x] Inicialización del entorno, Tailwind v4 y tokens semánticos
- [x] Suite de componentes shadcn instalada
- [x] Motor de seguridad Edge-compatible inyectado (`crypto.ts`, `action-guard.ts`, `proxy.ts`)
- [ ] Configurar `DATABASE_URL` real en `.env.local`
- [ ] Definir esquemas de datos en `src/db/schema/`
- [ ] Implementar primer feature en `src/features/`

## 4. Tarea Actual
- Configurar `DATABASE_URL` en `.env.local` y crear el primer esquema en `src/db/schema/`.

## 5. Bloqueos / Notas
- Nota de despliegue: Si el proyecto escala en entorno Serverless multi-instancia (Vercel), migrar `rate-limit.ts` a `@upstash/ratelimit`.
EOF

cat << 'EOF' > .cursorrules
# REGLAS DEL PROYECTO (ARQUITECTURA, DISEÑO Y SEGURIDAD)

## 1. Stack Obligatorio
- Next.js 16 (App Router, `src/proxy.ts`), TypeScript estricto, Tailwind CSS v4 (`@theme inline` en `globals.css`), shadcn/ui (`field` para formularios), Drizzle ORM, Zod v4, React Server Actions.

## 2. Reglas de UI/UX (Estética Linear / Supabase)
- PROHIBIDO el diseño genérico de IA: Prohibido iniciar con 4 tarjetas cuadradas idénticas arriba o sombras difusas (`shadow-2xl`).
- PROHIBIDO colores fijos arbitrarios (como `bg-blue-600` o `text-gray-400`). Usa EXCLUSIVAMENTE tokens semánticos (`bg-background`, `bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `text-primary-foreground`, `bg-success`, `bg-warning`, `border-border`).
- Usa Bento Grids asimétricos, tablas densas y legibles, fuentes `font-mono` para IDs, fechas y cifras numéricas.

## 3. Estándar de Seguridad Universal (Zero Trust)
- Cero Identidad del Cliente: PROHIBIDO recibir `userId`, `tenantId` o `role` en parámetros de entrada. Se obtienen del payload firmado en `guardedAction`.
- Validación Estricta: Todo esquema Zod en backend debe terminar en `.strict()`.
- Prevención de IDOR: Toda consulta en `services/` debe filtrar por `userId` o `tenantId` del contexto autenticado.
- Variables de Entorno: Validar siempre mediante `import { env } from "@/env"`.

## 4. Separación Estricta de Lógica, UI y Métodos HTTP
- Componentes UI Puros (`components/`): PROHIBIDO mezclar lógica de negocio o fetching dentro de componentes visuales. Extraer estado complejo y handlers a Custom Hooks en `features/[modulo]/hooks/use-[nombre].ts`.
- Capa de Servicios (`services/`): Encapsular consultas de Drizzle ORM en `features/[modulo]/services/`.
- Segregación de APIs por Método HTTP (`api/`): Todo archivo `src/app/api/[recurso]/route.ts` debe ser un enrutador delgado que importe controladores separados desde `features/[modulo]/api/` (`get.ts`, `post.ts`, `patch.ts`, `delete.ts`).

## 5. Progreso
- Cada cambio relevante debe quedar registrado actualizando `progress.md`.
EOF

git init -q
git add .
git commit -m "chore: initial enterprise scaffold from init-master" -q

echo "✅ ¡Proyecto inicializado, auditado y listo en Git!"
echo "👉 Para comenzar: code ."
