import { db } from '../../utils/db.js'
import { investments } from '../../utils/schema.js'
import { requireAuth } from '../../middleware/auth.js'
import { validateCsrf } from '../../utils/csrf.js'
import { readBody } from 'h3'
import { investmentSchema, investmentIdSchema } from '../../../shared/schemas/index.js'
import { eq } from 'drizzle-orm'
import { withDbErrorHandling } from '../../utils/db-safe.js'
import { checkWriteRateLimit } from '../../utils/rate-limit.js'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  const id = event.context.params?.id
  const parsedId = investmentIdSchema.safeParse({ id })
  if (!parsedId.success) {
    event.node.res.statusCode = 400
    return { error: '無効なIDです' }
  }

  const investmentId = parsedId.data.id

  if (event.node.req.method === 'GET') {
    return withDbErrorHandling(event, async () => {
      const [investment] = await db.select().from(investments).where(eq(investments.id, investmentId))
      if (!investment) {
        event.node.res.statusCode = 404
        return { error: '機材が見つかりません' }
      }
      return { investment }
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

    const parsed = investmentSchema.safeParse(body)
    if (!parsed.success) {
      event.node.res.statusCode = 400
      return { error: '入力値が不正です', details: parsed.error.flatten().fieldErrors }
    }

    const [existing] = await db.select().from(investments).where(eq(investments.id, investmentId))
    if (!existing) {
      event.node.res.statusCode = 404
      return { error: '機材が見つかりません' }
    }

    const { transaction_id, ...investmentData } = parsed.data

    return withDbErrorHandling(event, async () => {
      const [updated] = await db
        .update(investments)
        .set({
          ...investmentData,
          purchase_date: new Date(parsed.data.purchase_date),
          updated_at: new Date()
        })
        .where(eq(investments.id, investmentId))
        .returning()
      return { success: true, investment: updated }
    })
  }

  if (event.node.req.method === 'DELETE') {
    const [existing] = await db.select().from(investments).where(eq(investments.id, investmentId))
    if (!existing) {
      event.node.res.statusCode = 404
      return { error: '機材が見つかりません' }
    }

    return withDbErrorHandling(event, async () => {
      await db.delete(investments).where(eq(investments.id, investmentId))
      return { success: true }
    })
  }

  event.node.res.statusCode = 405
  return { error: 'メソッドが許可されていません' }
})
