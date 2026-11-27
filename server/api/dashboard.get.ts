import { db } from '../utils/db.js'
import { transactions, goals, cashbox_reconciliations } from '../utils/schema.js'
import { requireAuth } from '../middleware/auth.js'
import { withDbErrorHandling } from '../utils/db-safe.js'

type DbTransaction = typeof transactions.$inferSelect
type DbGoal = typeof goals.$inferSelect
type DbReconciliation = typeof cashbox_reconciliations.$inferSelect

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  return withDbErrorHandling(event, async () => {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)

    const allTransactions = await db.select().from(transactions)

    const totalIncome = allTransactions
      .filter((t: DbTransaction) => t.type === 'income')
      .reduce((sum: number, t: DbTransaction) => sum + t.amount, 0)
    const totalExpense = allTransactions
      .filter((t: DbTransaction) => t.type === 'expense')
      .reduce((sum: number, t: DbTransaction) => sum + t.amount, 0)
    const balance = totalIncome - totalExpense

    const monthlyIncome = allTransactions
      .filter(
        (t: DbTransaction) =>
          t.type === 'income'
          && new Date(t.date) >= monthStart
          && new Date(t.date) <= monthEnd
      )
      .reduce((sum: number, t: DbTransaction) => sum + t.amount, 0)
    const monthlyExpense = allTransactions
      .filter(
        (t: DbTransaction) =>
          t.type === 'expense'
          && new Date(t.date) >= monthStart
          && new Date(t.date) <= monthEnd
      )
      .reduce((sum: number, t: DbTransaction) => sum + t.amount, 0)

    const goalList = await db.select().from(goals)
    const goalsWithProgress = goalList.map((g: DbGoal) => ({
      ...g,
      progress: g.target_amount ? Math.round((g.current_amount / g.target_amount) * 100) : null
    }))

    const latestReconciliation = await db
      .select()
      .from(cashbox_reconciliations)
      .orderBy(cashbox_reconciliations.reconciled_at)
      .limit(1)

    const recentTransactions = allTransactions
      .sort((a: DbTransaction, b: DbTransaction) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10)

    return {
      balance,
      totalIncome,
      totalExpense,
      monthlyIncome,
      monthlyExpense,
      goals: goalsWithProgress,
      latestReconciliation: (latestReconciliation[0] as DbReconciliation) || null,
      recentTransactions
    }
  })
})
