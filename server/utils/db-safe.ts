import { createError, type H3Event } from 'h3'

/**
 * DB操作を実行し、接続エラーなどを適切なHTTPエラーに変換するラッパー
 */
export async function withDbErrorHandling<T>(
  event: H3Event,
  operation: () => Promise<T>
): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    const isProduction = process.env.NODE_ENV === 'production'
    console.error('[DB Error]', error)

    // 接続エラーの場合は503を返す
    if (
      error instanceof Error
      && (error.message.includes('connect')
        || error.message.includes('connection')
        || error.message.includes('ECONNREFUSED')
        || error.message.includes('ENOTFOUND'))
    ) {
      throw createError({
        statusCode: 503,
        statusMessage: isProduction ? 'データベース接続に失敗しました' : 'データベース接続に失敗しました',
        message: isProduction
          ? 'データベース接続に失敗しました'
          : (error as Error).message,
        fatal: false
      })
    }

    // その他のDBエラーは500
    throw createError({
      statusCode: 500,
      statusMessage: isProduction ? 'データベースエラーが発生しました' : 'データベースエラー',
      message: isProduction
        ? 'データベースエラーが発生しました'
        : (error as Error)?.message || 'Unknown database error',
      fatal: false
    })
  }
}
