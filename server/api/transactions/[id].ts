import { db } from '../../utils/db.js'
import { transactions } from '../../utils/schema.js'
import { requireAuth } from '../../middleware/auth.js'
import { validateCsrf } from '../../utils/csrf.js'
import { readBody } from 'h3'
import { transactionSchema, transactionIdSchema } from '../../../shared/schemas/index.js'
import { eq } from 'drizzle-orm'
import { withDbErrorHandling } from '../../utils/db-safe.js'
import { checkWriteRateLimit } from '../../utils/rate-limit.js'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  const id = event.context.params?.id
  const parsedId = transactionIdSchema.safeParse({ id })
  if (!parsedId.success) {
    event.node.res.statusCode = 400
    return { error: '無効なIDです' }
  }

  const transactionId = parsedId.data.id

  if (event.node.req.method === 'GET') {
    return withDbErrorHandling(event, async () => {
      const [transaction] = await db.select().from(transactions).where(eq(transactions.id, transactionId))
      if (!transaction) {
        event.node.res.statusCode = 404
        return { error: '取引が見つかりません' }
      }
      return { transaction }
    })
  }

  if (event.node.req.method === 'PUT' || event.node.req.method === 'DELETE') {
    const csrfValid = validateCsrf(event)
    if (!csrfValid) {
      event.node.res.statusCode = 403
      return { error: 'CSRFトークンが不正です' }
    }

    const remoteAddr = event.node.req.connection.remoteAddress || 'unknown'
    const rateLimit = await checkWriteRateLimit(remoteAddr)
    if (!rateLimit.allowed) {
      event.node.res.statusCode = 429
      return { error: 'リクエストが多すぎます。しばらく待ってから再試行してください。' }
    }
  }

  if (event.node.req.method === 'PUT') {
    let body
    try {
      body = await readBody(event)
    } catch {
      event.node.res.statusCode = 400
      return { error: 'リクエストボディの解析に失敗しました' }
    }

    const parsed = transactionSchema.safeParse(body)
    if (!parsed.success) {
      event.node.res.statusCode = 400
      return { error: '入力値が不正です', details: parsed.error.flatten().fieldErrors }
    }

    const [existing] = await db.select().from(transactions).where(eq(transactions.id, transactionId))
    if (!existing) {
      event.node.res.statusCode = 404
      return { error: '取引が見つかりません' }
    }

    return withDbErrorHandling(event, async () => {
      const [updated] = await db
        .update(transactions)
        .set({ ...parsed.data, date: new Date(parsed.data.date), updated_at: new Date() })
        .where(eq(transactions.id, transactionId))
        .returning()
      return { success: true, transaction: updated }
    })
  }

  if (event.node.req.method === 'DELETE') {
    const [existing] = await db.select().from(transactions).where(eq(transactions.id, transactionId))
    if (!existing) {
      event.node.res.statusCode = 404
      return { error: '取引が見つかりません' }
    }

    return withDbErrorHandling(event, async () => {
      await db.delete(transactions).where(eq(transactions.id, transactionId))
      return { success: true }
    })
  }

  event.node.res.statusCode = 405
  return { error: 'メソッドが許可されていません' }
})
