import { describe, it, expect, vi } from 'vitest'

import { readBody } from 'h3'
import { db } from '../server/utils/db.js'
import cashboxHandler from '../server/api/cashbox.ts'
import reconcileHandler from '../server/api/cashbox/reconcile.ts'
import reconciliationsHandler from '../server/api/cashbox/reconciliations.ts'
import analyticsHandler from '../server/api/analytics.ts'
import backupHandler from '../server/api/backup.ts'
import restoreHandler from '../server/api/restore.ts'

vi.mock('../server/utils/db.js', () => ({
  db: {
    select: vi.fn(),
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
  validateCsrf: vi.fn(() => true)
}))

vi.mock('../server/utils/rate-limit.js', () => ({
  checkWriteRateLimit: vi.fn(async () => ({ allowed: true, remaining: 29, resetAt: Date.now() + 60000 }))
}))

vi.mock('h3', async (importOriginal) => {
  const actual = await importOriginal<typeof import('h3')>()
  return {
    ...actual,
    readBody: vi.fn(),
    defineEventHandler: (handler: unknown) => handler
  }
})

const mockReadBody = vi.mocked(readBody)
const mockDb = vi.mocked(db)

function createMockEvent(method: string, _body?: Record<string, unknown>) {
  return {
    node: {
      req: {
        method,
        headers: {
          origin: 'http://localhost:3000',
          host: 'localhost:3000'
        },
        connection: { remoteAddress: '127.0.0.1' }
      },
      res: {
        statusCode: 200,
        setHeader: vi.fn(),
        end: vi.fn(),
        getHeaders: () => ({})
      }
    },
    context: { params: {} }
  } as unknown as Record<string, unknown>
}

function makeChainable(data: unknown) {
  const chain: Record<string, unknown> = {
    then: (resolve: (val: unknown) => void) => resolve(data)
  }
  chain.orderBy = vi.fn().mockReturnValue(chain)
  chain.where = vi.fn().mockReturnValue(chain)
  chain.limit = vi.fn().mockReturnValue(chain)
  return chain
}

function mockSelect(data: unknown) {
  const chain = makeChainable(data)
  vi.mocked(mockDb.select).mockReturnValue({
    from: vi.fn().mockReturnValue(chain),
    where: vi.fn().mockReturnValue(chain),
    orderBy: vi.fn().mockReturnValue(chain)
  })
}

describe('API - 現金箱', () => {
  it('GET /api/cashbox が帳簿残高を返す', async () => {
    mockSelect([
      { type: 'income', amount: 10000 },
      { type: 'expense', amount: 3000 }
    ])

    const event = createMockEvent('GET')
    const result = await cashboxHandler(event)

    expect(result.book_balance).toBe(7000)
  })

  it('POST /api/cashbox/reconcile が照合を記録する', async () => {
    mockReadBody.mockResolvedValue({
      actual_balance: 7500,
      note: '現金確認'
    })
    mockSelect([
      { type: 'income', amount: 10000 },
      { type: 'expense', amount: 3000 }
    ])
    vi.mocked(mockDb.insert).mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ id: 1, difference: 500 }])
      })
    })

    const event = createMockEvent('POST')
    const result = await reconcileHandler(event)

    expect(result.success).toBe(true)
    expect(result.reconciliation.difference).toBe(500)
  })

  it('GET /api/cashbox/reconciliations が照合履歴を返す', async () => {
    mockSelect([
      { id: 1, book_balance: 7000, actual_balance: 7500, difference: 500 }
    ])

    const event = createMockEvent('GET')
    const result = await reconciliationsHandler(event)

    expect(result.reconciliations).toHaveLength(1)
  })
})

describe('API - 分析', () => {
  it('GET /api/analytics が月別収支を返す', async () => {
    mockSelect([
      { type: 'income', amount: 5000, date: '2026-01-15T00:00:00+09:00', category: 'お小遣い' },
      { type: 'expense', amount: 2000, date: '2026-01-20T00:00:00+09:00', category: 'CPU' }
    ])

    const event = createMockEvent('GET')
    const result = await analyticsHandler(event)

    expect(result.monthly).toHaveLength(1)
    expect(result.monthly[0].income).toBe(5000)
    expect(result.monthly[0].expense).toBe(2000)
    expect(result.categoryExpense).toHaveLength(1)
    expect(result.categoryExpense[0].category).toBe('CPU')
  })
})

describe('API - バックアップと復元', () => {
  it('GET /api/backup がバックアップデータを返す', async () => {
    mockSelect([])

    const event = createMockEvent('GET')
    const result = await backupHandler(event)

    expect(result.version).toBe('1.0.0')
    expect(result.exported_at).toBeDefined()
    expect(Array.isArray(result.transactions)).toBe(true)
  })

  it('POST /api/restore が有効なバックアップを復元する', async () => {
    mockReadBody.mockResolvedValue({
      version: '1.0.0',
      transactions: [],
      categories: [],
      goals: [],
      cashbox_reconciliations: [],
      investments: [],
      settings: []
    })
    mockDb.transaction.mockImplementation(async (fn: (db: typeof mockDb) => void) => {
      await fn(mockDb)
    })
    vi.mocked(mockDb.delete).mockResolvedValue({})
    vi.mocked(mockDb.insert).mockResolvedValue([])

    const event = createMockEvent('POST')
    const result = await restoreHandler(event)

    expect(result.success).toBe(true)
  })

  it('POST /api/restore が不正なバージョンを拒否する', async () => {
    mockReadBody.mockResolvedValue({
      version: '9.9.9',
      transactions: []
    })

    const event = createMockEvent('POST')
    const result = await restoreHandler(event)

    expect(result.error).toBe('バックアップデータの形式が不正です')
  })
})
