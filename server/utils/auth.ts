import type { H3Event } from 'h3'
import { getSession, isSessionValid, SESSION_COOKIE_NAME } from '../utils/session.js'

export async function requireAuth(event: H3Event): Promise<void> {
  const session = getSession(event)
  if (!session) {
    event.node.res.statusCode = 401
    event.node.res.end(JSON.stringify({ error: '認証が必要です' }))
    return
  }

  const isValid = await isSessionValid(session.nonce)
  if (!isValid) {
    event.node.res.statusCode = 401
    event.node.res.end(JSON.stringify({ error: 'セッションが無効です' }))
    return
  }
}

export function getAuthenticatedUsername(event: H3Event): string | null {
  const session = getSession(event)
  return session ? session.username : null
}

export { SESSION_COOKIE_NAME }

// Nuxtサーバーハンドラーローダー用のデフォルトエクスポート
// auth.tsはユーティリティモジュールであり、ミドルウェアハンドラではない
export default {}
