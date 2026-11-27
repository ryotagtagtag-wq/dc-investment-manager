import { db } from '../utils/db.js'
import { investments, transactions } from '../utils/schema.js'
import { requireAuth } from '../middleware/auth.js'
import { validateCsrf } from '../utils/csrf.js'
import { readBody } from 'h3'
import { investmentSchema } from '../../shared/schemas/index.js'
import { eq, desc } from 'drizzle-orm'
import { withDbErrorHandling } from '../utils/db-safe.js'
import { checkWriteRateLimit } from '../utils/rate-limit.js'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  if (event.node.req.method === 'POST') {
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

    const { transaction_id, ...investmentData } = parsed.data

    return withDbErrorHandling(event, async () => {
      const [created] = await db.insert(investments).values({
        ...investmentData,
        purchase_date: new Date(parsed.data.purchase_date)
      }).returning()

      if (transaction_id) {
        const [tx] = await db.select().from(transactions).where(eq(transactions.id, transaction_id))
        if (!tx) {
          event.node.res.statusCode = 400
          return { error: '指定された取引が見つかりません' }
        }
      }

      return { success: true, investment: created }
    })
  }

  return withDbErrorHandling(event, async () => {
    const all = await db.select().from(investments).orderBy(desc(investments.purchase_date))
    return { investments: all }
  })
})
