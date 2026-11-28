# Estado del Proyecto: Bloque 1 Completado

## 1. Objetivo General
Sistema integral multi-sede para **Fresco Barbería** (Villa El Salvador y Villa María del Triunfo) con agenda y excepciones por feriado, walk-ins, fidelización por QR, referidos, descuentos de cumpleaños, inventario separado (venta vs. consumo interno) con Kardex, caja y métricas comparativas.

## 2. Decisiones Técnicas Clave
- Framework: Next.js 16 (App Router + `proxy.ts`) + TypeScript estricto + Tailwind CSS v4.
- Base de Datos: Neon PostgreSQL con Drizzle ORM (`prepare: false`).
- UI: Modo claro por defecto fiel a Fresco Barbería (hielo suave + tarjetas blancas + turquesa `#1CA9B8` + petrol `#0B6E78` + navy `#1E2436`) y tipografía única `Plus Jakarta Sans` (`tabular-nums` para cifras).
- Seguridad: Web Crypto API HMAC (Edge compatible), hash `scrypt` con sal aleatoria (`password.ts`), RBAC multi-rol no excluyente (`owner`, `manager`, `barber`, `client` + `barber_profiles`).
- Logo: Componente vectorial reutilizable `FrescoLogo` en `src/components/shared/fresco-logo.tsx`.

## 3. Estado de Módulos
- [x] Inicialización del entorno, Tailwind v4 y tokens semánticos
- [x] Suite de componentes shadcn instalada
- [x] Motor de seguridad Edge-compatible y RBAC (`crypto.ts`, `password.ts`, `action-guard.ts`, `proxy.ts`)
- [x] Bloque 1: Esquema completo de Drizzle en `src/db/schema/` + Seed de demo VES & VMT (`npm run db:seed`)
- [ ] Bloque 2: Autenticación, registro y portal del cliente (turnos, QR, referidos)
- [ ] Bloque 3: Panel operativo de sede (agenda, walk-ins, escáner QR, cobro Yape/Plin/Efectivo e inventario)
- [ ] Bloque 4: Panel del dueño (comparativa VES vs. VMT, feriados, editor de premios y cumpleañeros)

## 4. Tarea Actual
- Iniciar el Bloque 2: Autenticación (Login/Registro), sesión firmada y Portal del Cliente.

## 5. Bloqueos / Notas
- Nota de despliegue: Si el proyecto escala en entorno Serverless multi-instancia (Vercel), migrar `rate-limit.ts` a `@upstash/ratelimit`.
- Nota de seguridad: Rotar la contraseña de Neon antes de pasar a producción con datos reales.
