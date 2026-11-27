import { describe, it, expect } from 'vitest'
import {
  loginSchema,
  transactionSchema,
  goalSchema,
  investmentSchema,
  cashboxReconcileSchema,
  transactionIdSchema,
  goalIdSchema,
  investmentIdSchema
} from '../shared/schemas/index.js'

describe('Zod バリデーションスキーマ', () => {
  describe('loginSchema', () => {
    it('有効なログインデータを受け入れる', () => {
      const result = loginSchema.safeParse({ username: 'admin', password: 'secret123' })
      expect(result.success).toBe(true)
    })

    it('空のユーザー名を拒否する', () => {
      const result = loginSchema.safeParse({ username: '', password: 'secret123' })
      expect(result.success).toBe(false)
    })

    it('空のパスワードを拒否する', () => {
      const result = loginSchema.safeParse({ username: 'admin', password: '' })
      expect(result.success).toBe(false)
    })

    it('フィールド欠落を拒否する', () => {
      const result = loginSchema.safeParse({ username: 'admin' })
      expect(result.success).toBe(false)
    })
  })

  describe('transactionSchema', () => {
    it('有効な収入取引を受け入れる', () => {
      const result = transactionSchema.safeParse({
        type: 'income',
        amount: 1000,
        date: '2026-01-15T00:00:00+09:00',
        category: '毎月のお小遣い',
        note: 'テスト'
      })
      expect(result.success).toBe(true)
    })

    it('負の金額を拒否する', () => {
      const result = transactionSchema.safeParse({
        type: 'expense',
        amount: -100,
        date: '2026-01-15T00:00:00+09:00',
        category: 'CPU'
      })
      expect(result.success).toBe(false)
    })

    it('ゼロの金額を拒否する', () => {
      const result = transactionSchema.safeParse({
        type: 'expense',
        amount: 0,
        date: '2026-01-15T00:00:00+09:00',
        category: 'CPU'
      })
      expect(result.success).toBe(false)
    })

    it('空のカテゴリを拒否する', () => {
      const result = transactionSchema.safeParse({
        type: 'income',
        amount: 1000,
        date: '2026-01-15T00:00:00+09:00',
        category: ''
      })
      expect(result.success).toBe(false)
    })
  })

  describe('goalSchema', () => {
    it('有効な目標データを受け入れる', () => {
      const result = goalSchema.safeParse({
        name: 'サーバー購入資金',
        target_amount: 100000,
        current_amount: 30000
      })
      expect(result.success).toBe(true)
    })

    it('target_amount なしでも受け入れる', () => {
      const result = goalSchema.safeParse({
        name: '未設定目標',
        current_amount: 0
      })
      expect(result.success).toBe(true)
    })

    it('負の current_amount を拒否する', () => {
      const result = goalSchema.safeParse({
        name: 'テスト',
        current_amount: -100
      })
      expect(result.success).toBe(false)
    })

    it('空の目標名を拒否する', () => {
      const result = goalSchema.safeParse({
        name: '',
        current_amount: 0
      })
      expect(result.success).toBe(false)
    })
  })

  describe('investmentSchema', () => {
    it('有効な機材データを受け入れる', () => {
      const result = investmentSchema.safeParse({
        name: 'Dell PowerEdge',
        manufacturer: 'Dell',
        category: 'Server',
        purchase_date: '2026-01-15T00:00:00+09:00',
        purchase_amount: 150000,
        purchase_place: 'Amazon',
        note: 'テスト'
      })
      expect(result.success).toBe(true)
    })

    it('無効なカテゴリを拒否する', () => {
      const result = investmentSchema.safeParse({
        name: 'Test',
        category: 'InvalidCategory',
        purchase_date: '2026-01-15T00:00:00+09:00',
        purchase_amount: 1000
      })
      expect(result.success).toBe(false)
    })

    it('負の購入金額を拒否する', () => {
      const result = investmentSchema.safeParse({
        name: 'Test',
        category: 'Server',
        purchase_date: '2026-01-15T00:00:00+09:00',
        purchase_amount: -500
      })
      expect(result.success).toBe(false)
    })
  })

  describe('cashboxReconcileSchema', () => {
    it('有効な照合データを受け入れる', () => {
      const result = cashboxReconcileSchema.safeParse({
        actual_balance: 50000,
        note: '現金確認済み'
      })
      expect(result.success).toBe(true)
    })

    it('小数点を含む残高を拒否する', () => {
      const result = cashboxReconcileSchema.safeParse({
        actual_balance: 50000.5
      })
      expect(result.success).toBe(false)
    })
  })

  describe('ID スキーマ', () => {
    it('transactionIdSchema が正の整数を受け入れる', () => {
      const result = transactionIdSchema.safeParse({ id: '1' })
      expect(result.success).toBe(true)
      expect(result.data?.id).toBe(1)
    })

    it('goalIdSchema が負の数を拒否する', () => {
      const result = goalIdSchema.safeParse({ id: '-1' })
      expect(result.success).toBe(false)
    })

    it('investmentIdSchema が文字列を拒否する', () => {
      const result = investmentIdSchema.safeParse({ id: 'abc' })
      expect(result.success).toBe(false)
    })
  })
})
