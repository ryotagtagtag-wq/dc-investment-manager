import { db } from '../../utils/db.js'
import { goals } from '../../utils/schema.js'
import { requireAuth } from '../../middleware/auth.js'
import { validateCsrf } from '../../utils/csrf.js'
import { readBody } from 'h3'
import { goalSchema, goalIdSchema } from '../../../shared/schemas/index.js'
import { eq } from 'drizzle-orm'
import { withDbErrorHandling } from '../../utils/db-safe.js'
import { checkWriteRateLimit } from '../../utils/rate-limit.js'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  const id = event.context.params?.id
  const parsedId = goalIdSchema.safeParse({ id })
  if (!parsedId.success) {
    event.node.res.statusCode = 400
    return { error: '無効なIDです' }
  }

  const goalId = parsedId.data.id

  if (event.node.req.method === 'GET') {
    return withDbErrorHandling(event, async () => {
      const [goal] = await db.select().from(goals).where(eq(goals.id, goalId))
      if (!goal) {
        event.node.res.statusCode = 404
        return { error: '目標が見つかりません' }
      }
      return { goal }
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

    const parsed = goalSchema.safeParse(body)
    if (!parsed.success) {
      event.node.res.statusCode = 400
      return { error: '入力値が不正です', details: parsed.error.flatten().fieldErrors }
    }

    const [existing] = await db.select().from(goals).where(eq(goals.id, goalId))
    if (!existing) {
      event.node.res.statusCode = 404
      return { error: '目標が見つかりません' }
    }

    return withDbErrorHandling(event, async () => {
      const [updated] = await db
        .update(goals)
        .set({ ...parsed.data, updated_at: new Date() })
        .where(eq(goals.id, goalId))
        .returning()
      return { success: true, goal: updated }
    })
  }

  if (event.node.req.method === 'DELETE') {
    const [existing] = await db.select().from(goals).where(eq(goals.id, goalId))
    if (!existing) {
      event.node.res.statusCode = 404
      return { error: '目標が見つかりません' }
    }

    return withDbErrorHandling(event, async () => {
      await db.delete(goals).where(eq(goals.id, goalId))
      return { success: true }
    })
  }

  event.node.res.statusCode = 405
  return { error: 'メソッドが許可されていません' }
})
