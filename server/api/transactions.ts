import { db } from '../utils/db.js'
import { transactions } from '../utils/schema.js'
import { requireAuth } from '../middleware/auth.js'
import { validateCsrf } from '../utils/csrf.js'
import { readBody } from 'h3'
import { transactionSchema } from '../../shared/schemas/index.js'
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

    const parsed = transactionSchema.safeParse(body)
    if (!parsed.success) {
      event.node.res.statusCode = 400
      return { error: '入力値が不正です', details: parsed.error.flatten().fieldErrors }
    }

    return withDbErrorHandling(event, async () => {
      const [created] = await db.insert(transactions).values({
        ...parsed.data,
        date: new Date(parsed.data.date)
      }).returning()
      return { success: true, transaction: created }
    })
  }

  return withDbErrorHandling(event, async () => {
    const all = await db.select().from(transactions)
    return { transactions: all }
  })
})
