export default defineEventHandler((event) => {
  const headers = event.node.res.getHeaders() || {}

  // X-Content-Type-Options: MIMEタイプ嗅ぎ防止
  if (!headers['x-content-type-options']) {
    event.node.res.setHeader('X-Content-Type-Options', 'nosniff')
  }

  // X-Frame-Options: クリックジャッキング防止
  if (!headers['x-frame-options']) {
    event.node.res.setHeader('X-Frame-Options', 'DENY')
  }

  // Referrer-Policy: リファラー情報漏洩防止
  if (!headers['referrer-policy']) {
    event.node.res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  }

  // Content-Security-Policy: XSS・インジェクション防止
  if (!headers['content-security-policy']) {
    event.node.res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline' https://vercel.live; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://vercel.live wss://ws-us3.pusher.com; font-src 'self' https://vercel.live; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; frame-src 'self' https://vercel.live;"
    )
  }

  // Strict-Transport-Security: HTTPS強制（本番のみ）
  if (process.env.NODE_ENV === 'production' && !headers['strict-transport-security']) {
    event.node.res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    )
  }

  // Permissions-Policy: ブラウザ機能へのアクセス制限
  if (!headers['permissions-policy']) {
    event.node.res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()'
    )
  }

  // Cross-Origin-Opener-Policy: 閲覧コンテキストの分離
  if (!headers['cross-origin-opener-policy']) {
    event.node.res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  }

  // Cross-Origin-Embedder-Policy: クロスオリジン埋め込み防止
  if (!headers['cross-origin-embedder-policy']) {
    event.node.res.setHeader('Cross-Origin-Embedder-Policy', 'unsafe-none')
  }

  // Cross-Origin-Resource-Policy: リソースのクロスオリジンアクセス制限
  if (!headers['cross-origin-resource-policy']) {
    event.node.res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  }
})
