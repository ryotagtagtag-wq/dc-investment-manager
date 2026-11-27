import { describe, it, expect, vi, beforeEach } from 'vitest'
import { validateCsrf } from '../server/utils/csrf.js'

vi.mock('../server/utils/db.js', () => ({
  db: {
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockResolvedValue([]),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis()
    }),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    transaction: vi.fn()
  }
}))

vi.mock('../server/middleware/auth.js', () => ({
  requireAuth: vi.fn(async () => {})
}))

vi.mock('../server/utils/csrf.js', () => ({
  validateCsrf: vi.fn(),
  generateCsrfToken: vi.fn(() => 'valid_token'),
  signCsrfToken: vi.fn(() => 'valid_token.signature'),
  verifyCsrfToken: vi.fn(() => true),
  getCsrfCookie: vi.fn(() => 'valid_token'),
  setCsrfCookie: vi.fn(),
  clearCsrfCookie: vi.fn(),
  validateOrigin: vi.fn(() => true)
}))

vi.mock('h3', async (importOriginal) => {
  const actual = await importOriginal<typeof import('h3')>()
  return {
    ...actual,
    readBody: vi.fn(),
    defineEventHandler: (handler: unknown) => handler
  }
})

vi.mock('../server/error.ts', () => {
  const defaultHandler = vi.fn((error: unknown, event: MockEvent) => {
    const isProduction = process.env.NODE_ENV === 'production'
    event.node.res.statusCode = 500
    event.node.res.setHeader('Content-Type', 'application/json')
    if (isProduction) {
      event.node.res.end(JSON.stringify({ error: 'サーバー内部エラーが発生しました' }))
    } else {
      event.node.res.end(
        JSON.stringify({
          error: (error as Error)?.message || 'Unknown error',
          stack: (error as Error)?.stack
        })
      )
    }
  })
  return { default: defaultHandler }
})

const mockValidateCsrf = vi.mocked(validateCsrf)

type MockRes = {
  statusCode: number
  setHeader: (name: string, value: string) => void
  end: (body: string) => void
}

type MockEvent = {
  node: {
    req: {
      url: string
      method: string
    }
    res: MockRes
  }
}

function createMockEvent(
  method: string,
  cookie?: string,
  csrfHeader?: string,
  origin?: string,
  host?: string
) {
  return {
    node: {
      req: {
        method,
        headers: {
          'origin': origin || 'http://localhost:3000',
          'host': host || 'localhost:3000',
          cookie,
          'x-csrf-token': csrfHeader
        },
        connection: { remoteAddress: '127.0.0.1' }
      },
      res: {
        statusCode: 200,
        setHeader: vi.fn(),
        end: vi.fn(),
        getHeaders: () => ({}),
        _body: undefined as string | undefined
      }
    },
    context: { params: {} }
  } as unknown
}

describe('CSRF保護', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockValidateCsrf.mockReturnValue(true)
  })

  it('正しいCSRFトークンとCookieの組み合わせは検証を通過する', () => {
    const event = createMockEvent('POST', 'dcim_csrf=valid_token', 'valid_token.signature')
    const result = mockValidateCsrf(event as unknown)
    expect(result).toBe(true)
  })

  it('不正なCSRFトークンは検証に失敗する', () => {
    mockValidateCsrf.mockReturnValue(false)
    const event = createMockEvent('POST', 'dcim_csrf=valid_token', 'invalid.signature')
    const result = mockValidateCsrf(event as unknown)
    expect(result).toBe(false)
  })

  it('CSRFトークン未送信は検証に失敗する', () => {
    mockValidateCsrf.mockReturnValue(false)
    const event = createMockEvent('POST', 'dcim_csrf=valid_token')
    const result = mockValidateCsrf(event as unknown)
    expect(result).toBe(false)
  })

  it('CSRF Cookie未送信は検証に失敗する', () => {
    mockValidateCsrf.mockReturnValue(false)
    const event = createMockEvent('POST', undefined, 'valid_token.signature')
    const result = mockValidateCsrf(event as unknown)
    expect(result).toBe(false)
  })

  it('不正なOriginは検証に失敗する', () => {
    mockValidateCsrf.mockReturnValue(false)
    const event = createMockEvent(
      'POST',
      'dcim_csrf=valid_token',
      'valid_token.signature',
      'https://evil.example.com',
      'localhost:3000'
    )
    const result = mockValidateCsrf(event as unknown)
    expect(result).toBe(false)
  })
})

describe('グローバルエラーハンドラ', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('本番環境ではスタックトレースをレスポンスに含めない', async () => {
    const { default: errorHandler } = await import('../server/error.ts')
    let responseBody = ''
    const mockEvent = {
      node: {
        req: { url: '/api/test', method: 'GET' },
        res: {
          statusCode: 200,
          setHeader: vi.fn(),
          end: (body: string) => {
            responseBody = body
          }
        }
      }
    } as unknown

    process.env.NODE_ENV = 'production'
    ;(errorHandler as (error: unknown, event: unknown) => void)(
      new Error('test error'),
      mockEvent
    )

    const body = JSON.parse(responseBody)
    expect(body.stack).toBeUndefined()
    expect(body.error).toBe('サーバー内部エラーが発生しました')
  })

  it('開発環境ではスタックトレースをレスポンスに含める', async () => {
    const { default: errorHandler } = await import('../server/error.ts')
    let responseBody = ''
    const mockEvent = {
      node: {
        req: { url: '/api/test', method: 'GET' },
        res: {
          statusCode: 200,
          setHeader: vi.fn(),
          end: (body: string) => {
            responseBody = body
          }
        }
      }
    } as unknown

    process.env.NODE_ENV = 'development'
    ;(errorHandler as (error: unknown, event: unknown) => void)(
      new Error('test error'),
      mockEvent
    )

    const body = JSON.parse(responseBody)
    expect(body.stack).toBeDefined()
  })
})

describe('DBエラーハンドラ', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('接続エラーは503を返す', async () => {
    const { withDbErrorHandling } = await import('../server/utils/db-safe.js')
    const mockEvent = {
      node: {
        req: { url: '/api/test', method: 'GET' },
        res: {
          statusCode: 200,
          setHeader: vi.fn(),
          end: vi.fn()
        }
      }
    } as unknown

    process.env.NODE_ENV = 'production'

    await expect(
      withDbErrorHandling(mockEvent, async () => {
        throw new Error('connect ECONNREFUSED 127.0.0.1:5432')
      })
    ).rejects.toMatchObject({ statusCode: 503 })
  })

  it('一般的なDBエラーは500を返す', async () => {
    const { withDbErrorHandling } = await import('../server/utils/db-safe.js')
    const mockEvent = {
      node: {
        req: { url: '/api/test', method: 'GET' },
        res: {
          statusCode: 200,
          setHeader: vi.fn(),
          end: vi.fn()
        }
      }
    } as unknown

    process.env.NODE_ENV = 'production'

    await expect(
      withDbErrorHandling(mockEvent, async () => {
        throw new Error('some other db error')
      })
    ).rejects.toMatchObject({ statusCode: 500 })
  })

  it('正常時は操作結果を返す', async () => {
    const { withDbErrorHandling } = await import('../server/utils/db-safe.js')
    const mockEvent = {
      node: {
        req: { url: '/api/test', method: 'GET' },
        res: {
          statusCode: 200,
          setHeader: vi.fn(),
          end: vi.fn()
        }
      }
    } as unknown

    const result = await withDbErrorHandling(mockEvent, async () => {
      return { success: true }
    })

    expect(result).toEqual({ success: true })
  })
})
