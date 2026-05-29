import { next } from '@vercel/functions'

/**
 * Gate de acceso global (HTTP Basic Auth).
 *
 * Corre en el edge ANTES que cualquier ruta — protege el HTML, los assets
 * y `/api/*`. Sin credenciales válidas no se ve nada ni se puede tocar la API.
 *
 * Credenciales: variables de entorno `ACCESS_USER` y `ACCESS_PASSWORD`
 * (configuradas en Vercel y en `.env.local` para dev). Si faltan, el gate
 * hace fail-closed (503) — nunca deja la app abierta por accidente.
 */

export const config = {
  // Aplica a TODAS las rutas (incluye assets estáticos y /api).
  matcher: '/:path*',
}

function unauthorized(): Response {
  return new Response('Authentication required.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="po-toolkit", charset="UTF-8"',
      'Cache-Control': 'no-store',
    },
  })
}

/** Comparación de strings en tiempo constante (evita timing attacks). */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export default function middleware(request: Request): Response {
  const expectedUser = process.env.ACCESS_USER
  const expectedPass = process.env.ACCESS_PASSWORD

  // Fail-closed: sin credenciales configuradas, nadie entra.
  if (!expectedUser || !expectedPass) {
    return new Response('Access control not configured.', {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    })
  }

  const header = request.headers.get('authorization')
  if (!header || !header.startsWith('Basic ')) {
    return unauthorized()
  }

  let decoded: string
  try {
    decoded = atob(header.slice('Basic '.length))
  } catch {
    return unauthorized()
  }

  const sep = decoded.indexOf(':')
  if (sep === -1) return unauthorized()

  const user = decoded.slice(0, sep)
  const pass = decoded.slice(sep + 1)

  // Evaluar ambas comparaciones siempre (sin short-circuit) por timing.
  const okUser = safeEqual(user, expectedUser)
  const okPass = safeEqual(pass, expectedPass)
  if (!okUser || !okPass) {
    return unauthorized()
  }

  return next()
}
