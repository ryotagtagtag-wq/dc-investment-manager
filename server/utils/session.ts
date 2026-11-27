import { createHmac, timingSafeEqual, randomBytes } from 'crypto'
import type { H3Event } from 'h3'
import { getRedis, isRedisAvailable } from './redis.js'

const SESSION_SECRET = process.env.NUXT_SESSION_SECRET!
const SESSION_COOKIE_NAME = 'dcim_session'
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60

interface SessionPayload {
  username: string
  issuedAt: number
  nonce: string
}

function sign(payload: string): string {
  return createHmac('sha256', SESSION_SECRET).update(payload).digest('hex')
}

export function makeSessionToken(username: string): string {
  const payload: SessionPayload = {
    username,
    issuedAt: Date.now(),
    nonce: randomBytes(16).toString('hex')
  }
  const payloadStr = JSON.stringify(payload)
  const signature = sign(payloadStr)
  return Buffer.from(`${payloadStr}.${signature}`).toString('base64url')
}

export function extractPayload(token: string): SessionPayload | null {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8')
    const dotIndex = decoded.lastIndexOf('.')
    if (dotIndex === -1) return null

    const payloadStr = decoded.slice(0, dotIndex)
    const signature = decoded.slice(dotIndex + 1)
    const expected = sign(payloadStr)

    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
      return null
    }

    return JSON.parse(payloadStr) as SessionPayload
  } catch {
    return null
  }
}

export function isExpired(payload: SessionPayload): boolean {
  return Date.now() - payload.issuedAt > SESSION_TTL_SECONDS * 1000
}

export function getSession(event: H3Event): SessionPayload | null {
  const cookieHeader = event.node.req.headers.cookie
  if (!cookieHeader) return null

  const match = cookieHeader.match(/(?:^|; )dcim_session=([^;]+)/)
  if (!match) return null

  const token = match[1]!
  const payload = extractPayload(token)
  if (!payload) return null
  if (isExpired(payload)) return null
  return payload
}

async function redisPing(): Promise<boolean> {
  if (!isRedisAvailable()) return false
  const client = getRedis()
  if (!client) return false
  return client
    .ping()
    .then(() => true)
    .catch(() => false)
}

export async function setSessionCookie(event: H3Event, username: string): Promise<void> {
  const token = makeSessionToken(username)
  const payload = extractPayload(token)
  if (!payload) throw new Error('Failed to create session payload')

  const redisAvailable = await redisPing()
  if (redisAvailable) {
    const client = getRedis()
    if (client) {
      await client.setex(`session:${payload.nonce}`, SESSION_TTL_SECONDS, username)
    }
  } else if (process.env.NODE_ENV === 'production') {
    throw new Error('Redis unavailable in production: refusing to create session')
  }

  const isSecure = process.env.NODE_ENV === 'production'

  event.node.res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${
      isSecure ? '; Secure' : ''
    }`
  )
}

export async function clearSessionCookie(event: H3Event): Promise<void> {
  const cookieHeader = event.node.req.headers.cookie
  if (cookieHeader) {
    const match = cookieHeader.match(/(?:^|; )dcim_session=([^;]+)/)
    if (match) {
      const payload = extractPayload(match[1]!)
      if (payload?.nonce) {
        const redisAvailable = await redisPing()
        if (redisAvailable) {
          const client = getRedis()
          if (client) {
            await client.del(`session:${payload.nonce}`)
          }
        }
      }
    }
  }

  event.node.res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  )
}

export async function isSessionValid(nonce: string): Promise<boolean> {
  const redisAvailable = await redisPing()
  if (!redisAvailable) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Redis unavailable in production: refusing to validate session')
    }
    return true
  }
  const client = getRedis()
  if (!client) return true
  const exists = await client.exists(`session:${nonce}`)
  return exists === 1
}

export { SESSION_COOKIE_NAME }
