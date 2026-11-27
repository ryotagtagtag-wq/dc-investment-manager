import { db } from '../utils/db.js'
import { transactions } from '../utils/schema.js'
import { requireAuth } from '../middleware/auth.js'
import { withDbErrorHandling } from '../utils/db-safe.js'

type DbTransaction = typeof transactions.$inferSelect

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  return withDbErrorHandling(event, async () => {
    const all = await db.select().from(transactions)

    const monthlyData: Record<string, { income: number, expense: number }> = {}
    const categoryExpense: Record<string, number> = {}

    all.forEach((t: DbTransaction) => {
      const date = new Date(t.date)
      const yearMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

      if (!monthlyData[yearMonth]) {
        monthlyData[yearMonth] = { income: 0, expense: 0 }
      }

      if (t.type === 'income') {
        monthlyData[yearMonth].income += t.amount
      } else {
        monthlyData[yearMonth].expense += t.amount
        categoryExpense[t.category] = (categoryExpense[t.category] || 0) + t.amount
      }
    })

    const monthlyList = Object.entries(monthlyData).map(([month, data]: [string, { income: number, expense: number }]) => ({
      month,
      income: data.income,
      expense: data.expense,
      balance: data.income - data.expense
    }))

    const categoryList = Object.entries(categoryExpense).map(([category, amount]: [string, number]) => ({
      category,
      amount
    }))

    const totalIncome = all
      .filter((t: DbTransaction) => t.type === 'income')
      .reduce((sum: number, t: DbTransaction) => sum + t.amount, 0)
    const totalExpense = all
      .filter((t: DbTransaction) => t.type === 'expense')
      .reduce((sum: number, t: DbTransaction) => sum + t.amount, 0)

    return {
      monthly: monthlyList,
      categoryExpense: categoryList,
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense
    }
  })
})
