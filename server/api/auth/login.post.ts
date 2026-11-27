import { readBody } from 'h3'
import { loginSchema } from '../../../shared/schemas/index.js'
import { compare } from 'bcrypt'
import { checkLoginRateLimit, recordLoginFailure, clearLoginRateLimit } from '../../utils/rate-limit.js'
import { setSessionCookie } from '../../utils/session.js'
import { generateCsrfToken, signCsrfToken, setCsrfCookie } from '../../utils/csrf.js'

export default defineEventHandler(async (event) => {
  const origin = event.node.req.headers.origin
  const host = event.node.req.headers.host
  let originValid = false
  if (origin && host) {
    try {
      const originUrl = new URL(origin)
      const hostParts = host.split(':')
      const serverHost = hostParts[0]
      const serverPort = hostParts[1] || (originUrl.protocol === 'https:' ? '443' : '80')
      const originPort = originUrl.port || (originUrl.protocol === 'https:' ? '443' : '80')
      originValid = originUrl.hostname === serverHost && originPort === serverPort
    } catch {
      originValid = false
    }
  }

  if (!originValid) {
    event.node.res.statusCode = 403
    return { error: '不正なリクエスト元です' }
  }

  let body
  try {
    body = await readBody(event)
  } catch {
    event.node.res.statusCode = 400
    return { error: 'リクエストボディの解析に失敗しました' }
  }

  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    event.node.res.statusCode = 400
    return { error: '入力値が不正です', details: parsed.error.flatten().fieldErrors }
  }

  const { username, password } = parsed.data

  const remoteAddr = event.node.req.connection.remoteAddress || 'unknown'
  const rateLimitId = `${remoteAddr}:${username}`
  const rateLimit = await checkLoginRateLimit(rateLimitId)
  if (!rateLimit.allowed) {
    event.node.res.statusCode = 429
    return { error: 'ログイン試行回数を超えました。しばらく待ってから再試行してください。' }
  }

  const expectedUsername = process.env.APP_USERNAME
  const expectedHash = process.env.APP_PASSWORD_HASH

  if (!expectedUsername || !expectedHash) {
    event.node.res.statusCode = 500
    return { error: '認証設定が不正です' }
  }

  const usernameMatch = username === expectedUsername
  let passwordMatch = false

  if (usernameMatch) {
    try {
      passwordMatch = await compare(password, expectedHash)
    } catch {
      passwordMatch = false
    }
  }

  if (!usernameMatch || !passwordMatch) {
    await recordLoginFailure(rateLimitId)
    event.node.res.statusCode = 401
    return { error: 'ユーザー名またはパスワードが間違っています' }
  }

  await clearLoginRateLimit(rateLimitId)

  await setSessionCookie(event, username)

  const csrfToken = generateCsrfToken()
  const _signedCsrf = signCsrfToken(csrfToken)
  setCsrfCookie(event, csrfToken)

  event.node.res.statusCode = 200
  return { success: true, username }
})
