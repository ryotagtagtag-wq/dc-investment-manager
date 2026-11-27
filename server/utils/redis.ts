import Redis from 'ioredis'

let redisClient: Redis | null = null

const VALID_REDIS_SCHEMES = ['redis://', 'rediss://']

function isValidRedisUrl(url: string): boolean {
  return VALID_REDIS_SCHEMES.some(scheme => url.startsWith(scheme))
}

export { isValidRedisUrl }

function isProductionTlsUrl(url: string): boolean {
  return url.startsWith('rediss://')
}

export function getRedis(): Redis | null {
  if (redisClient !== null) {
    return redisClient
  }

  const url = process.env.REDIS_URL
  if (!url) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('REDIS_URL environment variable is required in production')
    }
    return null
  }

  if (!isValidRedisUrl(url)) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'REDIS_URL must start with "redis://" or "rediss://". Use "rediss://" for TLS in production.'
      )
    }
    console.warn(
      '[Redis] Invalid REDIS_URL scheme. Use "redis://" or "rediss://". Falling back to null.'
    )
    return null
  }

  if (process.env.NODE_ENV === 'production' && !isProductionTlsUrl(url)) {
    console.warn(
      '[Redis] Production environment detected but REDIS_URL does not use "rediss://" (TLS). Consider using TLS for production.'
    )
  }

  redisClient = new Redis(url, {
    maxRetriesPerRequest: 1,
    lazyConnect: true
  })
  return redisClient
}

export const redis = getRedis()

export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit()
    redisClient = null
  }
}

export function isRedisAvailable(): boolean {
  return redisClient !== null
}
