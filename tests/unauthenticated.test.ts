import { describe, it, expect, vi } from 'vitest'

import transactionsHandler from '../server/api/transactions.ts'
import dashboardHandler from '../server/api/dashboard.get.ts'

type MockEvent = {
  node: {
    req: {
      headers: Record<string, string | undefined>
      connection: { remoteAddress: string }
    }
    res: {
      statusCode: number
      setHeader: (name: string, value: string) => void
      end: (body?: string) => void
      getHeaders: () => Record<string, string>
      _body?: string
    }
  }
  context: { params: Record<string, unknown> }
}

vi.mock('../server/middleware/auth.js', () => ({
  requireAuth: vi.fn(async (event: MockEvent) => {
    const cookie = event.node.req.headers.cookie
    if (!cookie || !cookie.includes('dcim_session=')) {
      event.node.res.statusCode = 401
      event.node.res.end(JSON.stringify({ error: '認証が必要です' }))
      return
    }
  })
}))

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
    delete: vi.fn()
  }
}))

vi.mock('h3', async (importOriginal) => {
  const actual = await importOriginal<typeof import('h3')>()
  return {
    ...actual,
    readBody: vi.fn(),
    defineEventHandler: (handler: unknown) => handler
  }
})

function createMockEvent(method: string, cookie?: string): MockEvent {
  return {
    node: {
      req: {
        method,
        headers: {
          origin: 'http://localhost:3000',
          host: 'localhost:3000',
          cookie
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
  } as unknown as MockEvent
}

describe('未認証アクセス', () => {
  it('セッションなしで /api/transactions にアクセスすると 401', async () => {
    const event = createMockEvent('GET')
    try {
      await transactionsHandler(event)
    } catch {
      // requireAuth ends response but handler continues in test env
    }
    expect(event.node.res.statusCode).toBe(401)
  })

  it('セッションなしでダッシュボードにアクセスすると 401', async () => {
    const event = createMockEvent('GET')
    try {
      await dashboardHandler(event)
    } catch {
      // requireAuth ends response but handler continues in test env
    }
    expect(event.node.res.statusCode).toBe(401)
  })
})
