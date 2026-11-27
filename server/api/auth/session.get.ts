import { getSession } from '../../utils/session.js'

export default defineEventHandler(async (event) => {
  const session = getSession(event)
  if (!session) {
    event.node.res.statusCode = 401
    return { authenticated: false }
  }

  return { authenticated: true, username: session.username }
})
