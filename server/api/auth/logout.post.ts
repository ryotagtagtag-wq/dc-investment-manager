import { clearSessionCookie } from '../../utils/session.js'
import { clearCsrfCookie } from '../../utils/csrf.js'

export default defineEventHandler(async (event) => {
  await clearSessionCookie(event)
  clearCsrfCookie(event)

  event.node.res.statusCode = 200
  return { success: true }
})
