import { db } from '../../utils/db.js'
import { transactions, cashbox_reconciliations } from '../../utils/schema.js'
import { requireAuth } from '../../middleware/auth.js'
import { validateCsrf } from '../../utils/csrf.js'
import { readBody } from 'h3'
import { cashboxReconcileSchema } from '../../../shared/schemas/index.js'
import { withDbErrorHandling } from '../../utils/db-safe.js'
import { checkWriteRateLimit } from '../../utils/rate-limit.js'

type Transaction = { type: string, amount: number }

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

  const parsed = cashboxReconcileSchema.safeParse(body)
  if (!parsed.success) {
    event.node.res.statusCode = 400
    return { error: '入力値が不正です', details: parsed.error.flatten().fieldErrors }
  }

  const { actual_balance, note } = parsed.data

  return withDbErrorHandling(event, async () => {
    const allTransactions = await db.select().from(transactions)
    const totalIncome = allTransactions
      .filter((t: Transaction) => t.type === 'income')
      .reduce((sum: number, t: Transaction) => sum + t.amount, 0)
    const totalExpense = allTransactions
      .filter((t: Transaction) => t.type === 'expense')
      .reduce((sum: number, t: Transaction) => sum + t.amount, 0)
    const bookBalance = totalIncome - totalExpense
    const difference = actual_balance - bookBalance

    const [created] = await db
      .insert(cashbox_reconciliations)
      .values({
        book_balance: bookBalance,
        actual_balance,
        difference,
        note
      })
      .returning()

    return { success: true, reconciliation: created }
  })
})
