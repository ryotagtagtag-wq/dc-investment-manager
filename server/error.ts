import type { H3Event } from 'h3'

export default defineNitroErrorHandler((error: unknown, event: H3Event) => {
  const isProduction = process.env.NODE_ENV === 'production'

  // エラー詳細をログに出力（本番ではスタックトレースを含むが、レスポンスには含めない）
  console.error('[Server Error]', error)

  // ステータスコードを判定
  const statusCode
    = error instanceof Error && 'statusCode' in error
      ? (error as { statusCode: number }).statusCode
      : 500

  // レスポンスボディを構築
  const body = isProduction
    ? { error: 'サーバー内部エラーが発生しました' }
    : { error: (error as Error)?.message || 'Unknown error', stack: (error as Error)?.stack }

  // APIリクエストの場合はJSONレスポンス
  if (event.node.req.url?.startsWith('/api/')) {
    event.node.res.statusCode = statusCode
    event.node.res.setHeader('Content-Type', 'application/json')
    event.node.res.end(JSON.stringify(body))
    return
  }

  // ページリクエストの場合はエラーページへ
  event.node.res.statusCode = 500
  event.node.res.setHeader('Content-Type', 'application/json')
  event.node.res.end(JSON.stringify(body))
})
