import { db } from '../utils/db.js'
import { transactions, cashbox_reconciliations } from '../utils/schema.js'
import { requireAuth } from '../middleware/auth.js'
import { desc } from 'drizzle-orm'
import { withDbErrorHandling } from '../utils/db-safe.js'

type DbTransaction = typeof transactions.$inferSelect

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  return withDbErrorHandling(event, async () => {
    const allTransactions = await db.select().from(transactions)
    const totalIncome = allTransactions
      .filter((t: DbTransaction) => t.type === 'income')
      .reduce((sum: number, t: DbTransaction) => sum + t.amount, 0)
    const totalExpense = allTransactions
      .filter((t: DbTransaction) => t.type === 'expense')
      .reduce((sum: number, t: DbTransaction) => sum + t.amount, 0)
    const bookBalance = totalIncome - totalExpense

    const reconciliations = await db
      .select()
      .from(cashbox_reconciliations)
      .orderBy(desc(cashbox_reconciliations.reconciled_at))

    const latest = reconciliations[0]

    return {
      book_balance: bookBalance,
      latest_reconciliation: latest || null,
      reconciliations
    }
  })
})
