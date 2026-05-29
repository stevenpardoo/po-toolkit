# po-toolkit — estado vivo

> Última actualización: 2026-05-28
> Frase para retomar: **"continuemos po-toolkit"**

## Qué es

Web app para Product Owners: pega descripción de feature → IA devuelve scoring RICE → editas, comparas, exportas CSV. Posicionamiento dual: uso personal (Jikkosoft) + lead magnet público para tu marca "PO IA First".

**Tagline:** _"Tu backlog, priorizado por IA en 30 segundos"_

## Estado por fase

| Fase | Estado | Entrega |
|---|---|---|
| 0 — Setup | ✅ Hecho | Vite + React + TS + Tailwind v4 + shadcn |
| 1 — MVP RICE | ✅ Código terminado | Backend Gemini + UI + CSV + LocalStorage |
| 1 — Deploy | ✅ Hecho | En prod: https://po-toolkit-gamma.vercel.app |
| Seguridad | ✅ Hecho | Gate Basic Auth (cierre total) + Origin allowlist + rate limit + security headers |
| 2 — Multi-framework | 📋 Por hacer | ICE, MoSCoW, Kano + comparativa visual |
| 3 — Persistencia | 📋 Por hacer | Supabase + Clerk auth + landing pública |
| 4 — Diferenciadores | 📋 Por hacer | Integración Linear/Jira, templates, PRD |

## Próximo paso concreto

```powershell
cd C:\Users\nstev\po-toolkit
vercel --prod --yes
```

Si pide login, hacer `vercel login` primero (ya estaba autenticado como `stevenpardoo`).

Después del deploy:
1. Verificar URL en navegador (loads UI)
2. Probar con feature de ejemplo: "Login con Google. 50000 usuarios actuales, 30% se queja del proceso actual"
3. Si Edge Function devuelve 200 → marcar Task 6 completed → arrancar Task 7 (README)
4. Recordar al usuario: **rotar GEMINI_API_KEY** (la pegó en el chat el 2026-05-28, queda en el historial)

## Stack confirmado

| Capa | Tecnología | Decidido por |
|---|---|---|
| Frontend | Vite + React 18 + TypeScript | Stack que el usuario ya domina |
| Estilos | Tailwind v4 + shadcn/ui + Lucide | Cero curva, 80/20 |
| IA | **Gemini 2.0 Flash** (`gemini-2.0-flash`) | Usuario eligió cambiar de Anthropic a Gemini el 2026-05-28 porque tenía key de Google |
| Runtime backend | **Vercel Functions nodejs** | Edge falló: SDK Gemini (y Anthropic) usan módulos node:fs, node:path, etc. NO usar `runtime: 'edge'`. |
| SDK | `@google/genai` (no el viejo `@google/generative-ai`) | Es el SDK actual oficial |
| Storage V1 | LocalStorage (`po-toolkit:features:v1`) | Sin auth en V1 |
| Deploy | Vercel | `steven-pardos-projects/po-toolkit` |
| Repo | GitHub | https://github.com/stevenpardoo/po-toolkit (public) |

## Comandos clave

```powershell
# Build local
npm run build

# Dev server (solo frontend, sin Edge Functions)
npm run dev   # http://localhost:5173

# Dev con Edge Functions emuladas (necesita GEMINI_API_KEY en .env.local)
vercel dev

# Deploy a prod
vercel --prod --yes

# Ver env vars en Vercel
vercel env ls

# Logs de producción
vercel logs --prod
```

## Modelo de acceso (cierre total)

La app está **cerrada con HTTP Basic Auth** en un Edge Middleware (`middleware.ts`) que protege TODO antes de cualquier ruta: HTML, assets y `/api/*`. Sin credenciales válidas → `401`. Nadie sin la clave ve la app ni puede tocar la API.

- **Fail-closed:** si faltan `ACCESS_USER`/`ACCESS_PASSWORD` → `503` (nunca abre por accidente).
- **Defensa en profundidad sobre el API** (`api/score-rice.ts`): Origin/Referer allowlist (same-origin, `403` si no), rate limit per-IP (10/min) + global (60/min), límite de body (8KB), errores sanitizados.
- **Security headers** (`vercel.json`): nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy, HSTS, X-Robots-Tag noindex.
- Para abrir al público (Fase 3): quitar Basic Auth, sumar auth real + Turnstile + rate limit distribuido (Upstash KV). El Turnstile NO se puso ahora porque es redundante detrás del Basic Auth.

## Env vars

- `GEMINI_API_KEY` — configurada en Vercel production. Para dev local, `.env.local`.
- `ACCESS_USER` / `ACCESS_PASSWORD` — credenciales del gate Basic Auth (Production + Preview). Para `vercel dev` local, agregarlas también a `.env.local`.

## Estructura del proyecto

```
po-toolkit/
├── api/
│   └── score-rice.ts         # Vercel Function nodejs — llama Gemini con JSON Schema
├── src/
│   ├── components/
│   │   ├── ui/               # shadcn primitives (button, card, input, textarea)
│   │   ├── feature-input.tsx # Textarea + botón calcular
│   │   ├── rice-result.tsx   # Card editable con 4 componentes RICE
│   │   └── rice-table.tsx    # Tabla comparativa rankeada
│   ├── hooks/
│   │   └── use-rice-store.ts # Estado global, hidratación LocalStorage
│   ├── lib/
│   │   ├── api.ts            # Cliente fetch a /api/score-rice
│   │   ├── csv.ts            # Export CSV (incluye fix CSV injection)
│   │   ├── storage.ts        # LocalStorage helpers
│   │   └── utils.ts          # cn() de shadcn
│   ├── types/
│   │   └── rice.ts           # Contrato compartido (RiceFeature, RiceScores, ScoreRiceResponse)
│   ├── App.tsx               # Wire-up
│   ├── index.css             # Tailwind v4 + tema shadcn
│   └── main.tsx
├── CLAUDE.md                 # este archivo
├── .env.example
└── package.json
```

## Decisiones y por qué

- **Gemini sobre Anthropic Claude:** usuario tenía key Gemini lista; pragmatismo > preferencia técnica.
- **Runtime nodejs sobre edge:** ambos SDKs (Anthropic y Google) usan módulos Node nativos. Cambiar de edge a nodejs evita el error de deploy. La latencia adicional es despreciable para esta UX.
- **TypeScript:** mejor para portfolio + autocompletado fuerte.
- **shadcn manual (no CLI):** el CLI requería prompts interactivos. Componentes copiados manualmente.
- **CSV injection fix:** se prefija `'` a campos que empiezan con `= + - @ tab` para evitar ejecución de fórmulas en Excel/Sheets.
- **RICE primero (no ICE/MoSCoW):** más reconocido en comunidad PO; mejor para SEO/marketing.
- **Sonnet 4.6 fue el modelo inicial pensado** pero se descartó al cambiar a Gemini. El archivo `api/score-rice.ts` antiguo (commit `91c0e02`) tenía la implementación Anthropic — referencia por si vuelves.

## Issues de seguridad

| Severidad | Issue | Estado |
|---|---|---|
| 🟠 Alto | Sin rate limiting en Function | ✅ Resuelto (per-IP 10/min + global 60/min) |
| 🟠 Alto | Error messages del SDK expuestos al cliente | ✅ Resuelto (log server-side, msg genérico) |
| 🟠 Alto | API pública sin control de acceso | ✅ Resuelto (Basic Auth gate + Origin allowlist) |
| 🟡 Medio | Sin validación shape del response del backend | Fase 2 |
| 🟡 Medio | LocalStorage corrupto = crash UI | Fase 3 |
| 🟡 Pendiente | Rotar `GEMINI_API_KEY` (quedó en chat del 28-may) | Recomendado |
| 🔵 Fase 3 | Rate limit in-memory (per-instance) → Upstash KV distribuido | Al abrir público |
| 🔵 Fase 3 | Tope de gasto en Google (budget alert) | Recomendado verificar |

## Commits relevantes

```
56177d6  refactor: cambiar de Anthropic a Gemini + runtime nodejs
91c0e02  feat: implementar Fase 1 — RICE scoring end-to-end
ee51ba0  chore: bootstrap po-toolkit
```

## Tasks pendientes en el sistema

- #6 Deploy a Vercel + configurar env vars (in_progress, falta el `vercel --prod --yes`)
- #7 README con tagline + cómo usar (pending)
