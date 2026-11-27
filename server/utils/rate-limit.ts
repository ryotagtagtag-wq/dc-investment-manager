import { getRedis, isRedisAvailable } from './redis.js'

const LOGIN_ATTEMPT_WINDOW = 15 * 60 // 15 minutes
const LOGIN_MAX_ATTEMPTS = 5

const WRITE_ATTEMPT_WINDOW = 1 * 60 // 1 minute
const WRITE_MAX_ATTEMPTS = 30 // 30 requests per minute per IP

interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: number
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

export async function checkLoginRateLimit(
  identifier: string
): Promise<RateLimitResult> {
  const key = `rate_limit:login:${identifier}`
  const now = Date.now()
  const windowStart = now - LOGIN_ATTEMPT_WINDOW * 1000

  const redisAvailable = await redisPing()
  if (!redisAvailable) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Redis unavailable in production: refusing to process login')
    }
    return { allowed: true, remaining: LOGIN_MAX_ATTEMPTS, resetAt: now }
  }

  const client = getRedis()
  if (!client) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Redis unavailable in production: refusing to process login')
    }
    return { allowed: true, remaining: LOGIN_MAX_ATTEMPTS, resetAt: now }
  }

  await client.zremrangebyscore(key, 0, windowStart)
  const count = await client.zcard(key)

  if (count >= LOGIN_MAX_ATTEMPTS) {
    const ttl = await client.ttl(key)
    return {
      allowed: false,
      remaining: 0,
      resetAt: now + Math.max(ttl, 0) * 1000
    }
  }

  await client.zadd(key, now.toString(), `${now}:${Math.random()}`)
  await client.expire(key, LOGIN_ATTEMPT_WINDOW)

  return {
    allowed: true,
    remaining: LOGIN_MAX_ATTEMPTS - count - 1,
    resetAt: now + LOGIN_ATTEMPT_WINDOW * 1000
  }
}

export async function checkWriteRateLimit(
  identifier: string
): Promise<RateLimitResult> {
  const key = `rate_limit:write:${identifier}`
  const now = Date.now()
  const windowStart = now - WRITE_ATTEMPT_WINDOW * 1000

  const redisAvailable = await redisPing()
  if (!redisAvailable) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Redis unavailable in production: refusing to process write request')
    }
    return { allowed: true, remaining: WRITE_MAX_ATTEMPTS, resetAt: now }
  }

  const client = getRedis()
  if (!client) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Redis unavailable in production: refusing to process write request')
    }
    return { allowed: true, remaining: WRITE_MAX_ATTEMPTS, resetAt: now }
  }

  await client.zremrangebyscore(key, 0, windowStart)
  const count = await client.zcard(key)

  if (count >= WRITE_MAX_ATTEMPTS) {
    const ttl = await client.ttl(key)
    return {
      allowed: false,
      remaining: 0,
      resetAt: now + Math.max(ttl, 0) * 1000
    }
  }

  await client.zadd(key, now.toString(), `${now}:${Math.random()}`)
  await client.expire(key, WRITE_ATTEMPT_WINDOW)

  return {
    allowed: true,
    remaining: WRITE_MAX_ATTEMPTS - count - 1,
    resetAt: now + WRITE_ATTEMPT_WINDOW * 1000
  }
}

export async function recordLoginFailure(identifier: string): Promise<void> {
  const key = `rate_limit:login:${identifier}`
  const now = Date.now()

  const redisAvailable = await redisPing()
  if (!redisAvailable) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Redis unavailable in production: refusing to record login failure')
    }
    return
  }

  const client = getRedis()
  if (!client) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Redis unavailable in production: refusing to record login failure')
    }
    return
  }

  await client.zadd(key, now.toString(), `${now}:${Math.random()}`)
  await client.expire(key, LOGIN_ATTEMPT_WINDOW)
}

export async function clearLoginRateLimit(identifier: string): Promise<void> {
  const key = `rate_limit:login:${identifier}`
  const redisAvailable = await redisPing()
  if (!redisAvailable) return

  const client = getRedis()
  if (!client) return
  await client.del(key)
}
