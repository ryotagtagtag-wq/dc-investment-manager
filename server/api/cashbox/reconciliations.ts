import { db } from '../../utils/db.js'
import { cashbox_reconciliations } from '../../utils/schema.js'
import { requireAuth } from '../../middleware/auth.js'
import { desc } from 'drizzle-orm'
import { withDbErrorHandling } from '../../utils/db-safe.js'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  return withDbErrorHandling(event, async () => {
    const reconciliations = await db
      .select()
      .from(cashbox_reconciliations)
      .orderBy(desc(cashbox_reconciliations.reconciled_at))

    return { reconciliations }
  })
})
