import { db } from '../utils/db.js'
import { requireAuth } from '../middleware/auth.js'
import {
  transactions,
  categories,
  goals,
  cashbox_reconciliations,
  investments,
  settings
} from '../utils/schema.js'
import { withDbErrorHandling } from '../utils/db-safe.js'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  return withDbErrorHandling(event, async () => {
    const backupData = {
      version: '1.0.0',
      exported_at: new Date().toISOString(),
      transactions: await db.select().from(transactions),
      categories: await db.select().from(categories),
      goals: await db.select().from(goals),
      cashbox_reconciliations: await db.select().from(cashbox_reconciliations),
      investments: await db.select().from(investments),
      settings: await db.select().from(settings)
    }

    event.node.res.setHeader('Content-Type', 'application/json')
    event.node.res.setHeader('Content-Disposition', 'attachment; filename="dcim-backup.json"')
    event.node.res.statusCode = 200
    return backupData
  })
})
