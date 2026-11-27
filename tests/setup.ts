// テスト用環境変数設定（本番DB・Redisには接続しない）
process.env.NODE_ENV = 'test'
process.env.APP_USERNAME = 'test_admin'
process.env.APP_PASSWORD_HASH = '$2b$10$dummy.hash.for.testing.only'
process.env.NUXT_SESSION_SECRET = 'test-secret-key-for-testing-purposes-only'
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db'
process.env.REDIS_URL = 'redis://localhost:6379/1'

// テスト用のモックRedisを有効にするかどうか（falseなら null にフォールバック）
process.env.USE_MOCK_REDIS = 'true'

// Nuxt の自動インポート関数をテスト環境で提供
globalThis.defineEventHandler = (handler: unknown) => handler
globalThis.defineCache = () => ({})
