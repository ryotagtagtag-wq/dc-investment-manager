import { describe, it, expect, vi } from 'vitest'

import { readBody } from 'h3'
import { db } from '../server/utils/db.js'
import transactionsHandler from '../server/api/transactions.ts'
import transactionsItemHandler from '../server/api/transactions/[id].ts'
import goalsHandler from '../server/api/goals.ts'
import goalsItemHandler from '../server/api/goals/[id].ts'
import investmentsHandler from '../server/api/investments.ts'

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

function createMockEvent(method: string, body?: Record<string, unknown>, params?: Record<string, unknown>) {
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
    context: { params: params || {} }
  } as unknown as Record<string, unknown>
}

function makeChainable(data: unknown) {
  const chain: Record<string, unknown> = {
    then: (resolve: (val: unknown) => void) => resolve(data)
  }
  chain.where = vi.fn().mockReturnValue(chain)
  chain.returning = vi.fn().mockResolvedValue(data)
  return chain
}

function mockSelect(data: unknown) {
  const chain = makeChainable(data)
  chain.from = vi.fn().mockReturnValue(chain)
  chain.orderBy = vi.fn().mockReturnValue(chain)
  vi.mocked(mockDb.select).mockReturnValue(chain)
}

describe('API - 取引CRUD', () => {
  it('GET /api/transactions が取引一覧を返す', async () => {
    mockSelect([
      { id: 1, type: 'income', amount: 1000, date: new Date(), category: 'テスト', note: 'メモ' }
    ])

    const event = createMockEvent('GET')
    const result = await transactionsHandler(event)

    expect(result.transactions).toHaveLength(1)
    expect(result.transactions[0].id).toBe(1)
  })

  it('POST /api/transactions が取引を作成する', async () => {
    mockReadBody.mockResolvedValue({
      type: 'income',
      amount: 5000,
      date: '2026-01-15T00:00:00+09:00',
      category: '毎月のお小遣い',
      note: 'テスト'
    })
    vi.mocked(mockDb.insert).mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ id: 1, type: 'income', amount: 5000 }])
      })
    })

    const event = createMockEvent('POST')
    const result = await transactionsHandler(event)

    expect(result.success).toBe(true)
    expect(result.transaction.id).toBe(1)
  })

  it('GET /api/transactions/:id が特定取引を返す', async () => {
    mockSelect([{ id: 1, type: 'expense', amount: 3000 }])

    const event = createMockEvent('GET', undefined, { id: '1' })
    const result = await transactionsItemHandler(event)

    expect(result.transaction.id).toBe(1)
  })

  it('PUT /api/transactions/:id が取引を更新する', async () => {
    mockReadBody.mockResolvedValue({
      type: 'expense',
      amount: 4000,
      date: '2026-01-16T00:00:00+09:00',
      category: 'CPU',
      note: '更新テスト'
    })
    mockSelect([{ id: 1 }])
    const updateResult = makeChainable([{ id: 1, amount: 4000 }])
    vi.mocked(mockDb.update).mockReturnValue({
      set: vi.fn().mockReturnValue(updateResult)
    })

    const event = createMockEvent('PUT', undefined, { id: '1' })
    const result = await transactionsItemHandler(event)

    expect(result.success).toBe(true)
    expect(result.transaction.amount).toBe(4000)
  })

  it('DELETE /api/transactions/:id が取引を削除する', async () => {
    mockSelect([{ id: 1 }])
    const deleteResult = makeChainable({})
    vi.mocked(mockDb.delete).mockReturnValue({
      where: vi.fn().mockReturnValue(deleteResult)
    })

    const event = createMockEvent('DELETE', undefined, { id: '1' })
    const result = await transactionsItemHandler(event)

    expect(result.success).toBe(true)
  })
})

describe('API - 貯金目標CRUD', () => {
  it('GET /api/goals が目標一覧を返す', async () => {
    mockSelect([
      { id: 1, name: 'サーバー資金', target_amount: 100000, current_amount: 30000 }
    ])

    const event = createMockEvent('GET')
    const result = await goalsHandler(event)

    expect(result.goals).toHaveLength(1)
    expect(result.goals[0].name).toBe('サーバー資金')
  })

  it('POST /api/goals が目標を作成する', async () => {
    mockReadBody.mockResolvedValue({
      name: 'テスト目標',
      target_amount: 50000,
      current_amount: 10000
    })
    vi.mocked(mockDb.insert).mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ id: 1, name: 'テスト目標' }])
      })
    })

    const event = createMockEvent('POST')
    const result = await goalsHandler(event)

    expect(result.success).toBe(true)
    expect(result.goal.id).toBe(1)
  })

  it('GET /api/goals/:id が特定目標を返す', async () => {
    mockSelect([{ id: 1, name: 'テスト目標' }])

    const event = createMockEvent('GET', undefined, { id: '1' })
    const result = await goalsItemHandler(event)

    expect(result.goal.name).toBe('テスト目標')
  })

  it('DELETE /api/goals/:id が目標を削除する', async () => {
    mockSelect([{ id: 1 }])
    const deleteResult = makeChainable({})
    vi.mocked(mockDb.delete).mockReturnValue({
      where: vi.fn().mockReturnValue(deleteResult)
    })

    const event = createMockEvent('DELETE', undefined, { id: '1' })
    const result = await goalsItemHandler(event)

    expect(result.success).toBe(true)
  })
})

describe('API - 機材投資CRUD', () => {
  it('GET /api/investments が機材一覧を返す', async () => {
    mockSelect([
      { id: 1, name: 'Dell Server', category: 'Server', purchase_amount: 150000 }
    ])

    const event = createMockEvent('GET')
    const result = await investmentsHandler(event)

    expect(result.investments).toHaveLength(1)
    expect(result.investments[0].name).toBe('Dell Server')
  })

  it('POST /api/investments が機材を作成する', async () => {
    mockReadBody.mockResolvedValue({
      name: 'Test Server',
      manufacturer: 'Dell',
      category: 'Server',
      purchase_date: '2026-01-15T00:00:00+09:00',
      purchase_amount: 150000,
      purchase_place: 'Amazon',
      note: 'テスト'
    })
    vi.mocked(mockDb.insert).mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ id: 1, name: 'Test Server' }])
      })
    })

    const event = createMockEvent('POST')
    const result = await investmentsHandler(event)

    expect(result.success).toBe(true)
    expect(result.investment.id).toBe(1)
  })

  it('存在しない transaction_id はエラーを返す', async () => {
    mockReadBody.mockResolvedValue({
      name: 'Test',
      category: 'Server',
      purchase_date: '2026-01-15T00:00:00+09:00',
      purchase_amount: 1000,
      transaction_id: 999
    })
    vi.mocked(mockDb.insert).mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ id: 1 }])
      })
    })
    mockSelect([])

    const event = createMockEvent('POST')
    const result = await investmentsHandler(event)

    expect(result.error).toBe('指定された取引が見つかりません')
  })
})
