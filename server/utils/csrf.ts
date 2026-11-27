import { createHmac, timingSafeEqual, randomBytes } from 'crypto'
import type { H3Event } from 'h3'

const CSRF_SECRET = process.env.NUXT_SESSION_SECRET!
const CSRF_COOKIE_NAME = 'dcim_csrf'
const CSRF_HEADER_NAME = 'x-csrf-token'

function sign(token: string): string {
  return createHmac('sha256', CSRF_SECRET).update(token).digest('hex')
}

export function generateCsrfToken(): string {
  return randomBytes(32).toString('hex')
}

export function signCsrfToken(token: string): string {
  return `${token}.${sign(token)}`
}

export function verifyCsrfToken(signedToken: string): boolean {
  const dotIndex = signedToken.lastIndexOf('.')
  if (dotIndex === -1) return false

  const token = signedToken.slice(0, dotIndex)
  const signature = signedToken.slice(dotIndex + 1)
  const expected = sign(token)

  const sigBuffer = Buffer.from(signature)
  const expectedBuffer = Buffer.from(expected)
  if (sigBuffer.length !== expectedBuffer.length) return false

  return timingSafeEqual(sigBuffer, expectedBuffer)
}

export function getCsrfCookie(event: H3Event): string | undefined {
  const cookieHeader = event.node.req.headers.cookie
  if (!cookieHeader) return undefined

  const match = cookieHeader.match(/(?:^|; )dcim_csrf=([^;]+)/)
  return match ? match[1] : undefined
}

// CSRFトークンクッキーはHttpOnlyを付与しない（フロントエンドでdocument.cookie経由で読み取り、X-CSRF-Tokenヘッダーに設定するため）
// セッションクッキー（dcim_session）は引き続きHttpOnlyで保護
export function setCsrfCookie(event: H3Event, token: string): void {
  const isSecure = process.env.NODE_ENV === 'production'

  event.node.res.setHeader(
    'Set-Cookie',
    `${CSRF_COOKIE_NAME}=${token}; Path=/; SameSite=Lax${isSecure ? '; Secure' : ''}`
  )
}

export function clearCsrfCookie(event: H3Event): void {
  event.node.res.setHeader(
    'Set-Cookie',
    `${CSRF_COOKIE_NAME}=; Path=/; SameSite=Lax; Max-Age=0`
  )
}

export function validateOrigin(event: H3Event): boolean {
  const origin = event.node.req.headers.origin
  const host = event.node.req.headers.host

  if (!origin || !host) return false

  try {
    const originUrl = new URL(origin)
    const hostParts = host.split(':')
    const serverHost = hostParts[0]
    const serverPort = hostParts[1] || (originUrl.protocol === 'https:' ? '443' : '80')
    const originPort = originUrl.port || (originUrl.protocol === 'https:' ? '443' : '80')

    return originUrl.hostname === serverHost && originPort === serverPort
  } catch {
    return false
  }
}

export function validateCsrf(event: H3Event): boolean {
  if (!validateOrigin(event)) {
    return false
  }

  const cookieToken = getCsrfCookie(event)
  const headerToken = event.node.req.headers[CSRF_HEADER_NAME.toLowerCase()]

  if (!cookieToken || !headerToken || typeof headerToken !== 'string') {
    return false
  }

  if (!verifyCsrfToken(headerToken)) {
    return false
  }

  const dotIndex = headerToken.lastIndexOf('.')
  if (dotIndex === -1) return false
  const tokenPart = headerToken.slice(0, dotIndex)

  return timingSafeEqual(Buffer.from(tokenPart), Buffer.from(cookieToken))
}

export { CSRF_COOKIE_NAME, CSRF_HEADER_NAME }
