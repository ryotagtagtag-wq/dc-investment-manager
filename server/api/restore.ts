import { db } from '../utils/db.js'
import { requireAuth } from '../middleware/auth.js'
import { validateCsrf } from '../utils/csrf.js'
import { readBody } from 'h3'
import {
  transactions,
  categories,
  goals,
  cashbox_reconciliations,
  investments,
  settings
} from '../utils/schema.js'
import { z } from 'zod'
import { withDbErrorHandling } from '../utils/db-safe.js'
import { checkWriteRateLimit } from '../utils/rate-limit.js'

const backupSchema = z.object({
  version: z.string(),
  transactions: z.array(z.any()),
  categories: z.array(z.any()),
  goals: z.array(z.any()),
  cashbox_reconciliations: z.array(z.any()),
  investments: z.array(z.any()),
  settings: z.array(z.any())
})

export default defineEventHandler(async (event) => {
  await requireAuth(event)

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

  const parsed = backupSchema.safeParse(body)
  if (!parsed.success) {
    event.node.res.statusCode = 400
    return { error: 'バックアップデータの形式が不正です', details: parsed.error.flatten().fieldErrors }
  }

  const data = parsed.data

  if (data.version !== '1.0.0') {
    event.node.res.statusCode = 400
    return { error: 'サポートされていないバックアップバージョンです' }
  }

  return withDbErrorHandling(event, async () => {
    await db.transaction(async (tx) => {
      await tx.delete(transactions)
      await tx.delete(categories)
      await tx.delete(goals)
      await tx.delete(cashbox_reconciliations)
      await tx.delete(investments)
      await tx.delete(settings)

      if (data.categories?.length) {
        await tx.insert(categories).values(data.categories)
      }
      if (data.settings?.length) {
        await tx.insert(settings).values(data.settings)
      }
      if (data.transactions?.length) {
        await tx.insert(transactions).values(data.transactions)
      }
      if (data.goals?.length) {
        await tx.insert(goals).values(data.goals)
      }
      if (data.cashbox_reconciliations?.length) {
        await tx.insert(cashbox_reconciliations).values(data.cashbox_reconciliations)
      }
      if (data.investments?.length) {
        await tx.insert(investments).values(data.investments)
      }
    })

    return { success: true }
  })
})
