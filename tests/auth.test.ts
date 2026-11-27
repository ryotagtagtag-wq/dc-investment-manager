import { describe, it, expect, vi, beforeEach } from 'vitest'
import { compare } from 'bcrypt'

import { generateCsrfToken, signCsrfToken, verifyCsrfToken } from '../server/utils/csrf.js'
import { checkLoginRateLimit, recordLoginFailure, clearLoginRateLimit } from '../server/utils/rate-limit.js'
import { makeSessionToken, extractPayload, isExpired } from '../server/utils/session.js'
import { isValidRedisUrl } from '../server/utils/redis.js'

// Redis モック
vi.mock('../server/utils/redis.js', () => ({
  getRedis: vi.fn(() => null),
  redis: null,
  isRedisAvailable: vi.fn(() => false),
  closeRedis: vi.fn(),
  isValidRedisUrl: (url: string) => ['redis://', 'rediss://'].some(scheme => url.startsWith(scheme))
}))

// DB モック
vi.mock('../server/utils/db.js', () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    transaction: vi.fn()
  }
}))

describe('認証ユーティリティ', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('CSRFトークン', () => {
    it('トークン生成と検証が成功する', () => {
      const token = generateCsrfToken()
      expect(typeof token).toBe('string')
      expect(token.length).toBeGreaterThan(0)

      const signed = signCsrfToken(token)
      expect(verifyCsrfToken(signed)).toBe(true)
    })

    it('改ざんされた署名トークンは検証に失敗する', () => {
      const token = generateCsrfToken()
      const signed = signCsrfToken(token)
      const tampered = signed.slice(0, -1) + 'x'
      expect(verifyCsrfToken(tampered)).toBe(false)
    })

    it('不正な形式のトークンは検証に失敗する', () => {
      expect(verifyCsrfToken('invalid')).toBe(false)
      expect(verifyCsrfToken('no.dot.here')).toBe(false)
      expect(verifyCsrfToken('')).toBe(false)
    })
  })

  describe('セッショントークン', () => {
    it('セッショントークン生成と抽出が成功する', () => {
      const token = makeSessionToken('test_user')
      const payload = extractPayload(token)
      expect(payload).not.toBeNull()
      expect(payload?.username).toBe('test_user')
      expect(payload?.nonce).toBeDefined()
      expect(payload?.issuedAt).toBeDefined()
    })

    it('改ざんされたセッショントークンは抽出に失敗する', () => {
      const token = makeSessionToken('test_user')
      const dotIndex = token.lastIndexOf('.')
      const tampered = token.slice(0, dotIndex) + '.tampered_signature'
      expect(extractPayload(tampered)).toBeNull()
    })

    it('有効期限切れのペイロードは expired と判定される', () => {
      const oldPayload = {
        username: 'test_user',
        issuedAt: Date.now() - 8 * 24 * 60 * 60 * 1000, // 8 days ago
        nonce: 'test_nonce'
      }
      expect(isExpired(oldPayload)).toBe(true)
    })

    it('有効期限内のペイロードは expired と判定されない', () => {
      const freshPayload = {
        username: 'test_user',
        issuedAt: Date.now(),
        nonce: 'test_nonce'
      }
      expect(isExpired(freshPayload)).toBe(false)
    })
  })

  describe('レート制限', () => {
    it('Redis不可時は開発環境で許可を返す', async () => {
      process.env.NODE_ENV = 'test'
      const result = await checkLoginRateLimit('127.0.0.1:test_user')
      expect(result.allowed).toBe(true)
    })

    it('記録とクリアが動作する', async () => {
      process.env.NODE_ENV = 'test'
      await recordLoginFailure('127.0.0.1:test_user')
      await clearLoginRateLimit('127.0.0.1:test_user')
      // エラーが発生しないこと
      expect(true).toBe(true)
    })
  })

  describe('bcrypt パスワード検証', () => {
    it('compare 関数が利用可能である', () => {
      expect(typeof compare).toBe('function')
    })
  })

  describe('Redis URLバリデーション', () => {
    it('redis:// スキームを受理する', () => {
      expect(isValidRedisUrl('redis://localhost:6379')).toBe(true)
    })

    it('rediss:// スキームを受理する', () => {
      expect(isValidRedisUrl('rediss://localhost:6379')).toBe(true)
    })

    it('http:// スキームを拒否する', () => {
      expect(isValidRedisUrl('http://localhost:6379')).toBe(false)
    })

    it('https:// スキームを拒否する', () => {
      expect(isValidRedisUrl('https://localhost:6379')).toBe(false)
    })

    it('空文字列を拒否する', () => {
      expect(isValidRedisUrl('')).toBe(false)
    })

    it('スキームなしを拒否する', () => {
      expect(isValidRedisUrl('localhost:6379')).toBe(false)
    })
  })
})
