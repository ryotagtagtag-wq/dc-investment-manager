import { z } from 'zod'

export const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.number().int().positive('金額は正の整数で入力してください'),
  date: z.string().datetime({ offset: true }).or(z.string().date()),
  category: z.string().min(1, 'カテゴリを選択してください'),
  note: z.string().optional(),
  source: z.string().optional()
})

export const transactionIdSchema = z.object({
  id: z.coerce.number().int().positive()
})

export const goalSchema = z.object({
  name: z.string().min(1, '目標名を入力してください'),
  target_amount: z.number().int().nonnegative().optional().nullable(),
  current_amount: z.number().int().nonnegative('達成金額は0以上の整数で入力してください')
})

export const goalIdSchema = z.object({
  id: z.coerce.number().int().positive()
})

export const cashboxReconcileSchema = z.object({
  actual_balance: z.number().int('実際残高は整数で入力してください'),
  note: z.string().optional()
})

export const investmentSchema = z.object({
  name: z.string().min(1, '機材名を入力してください'),
  manufacturer: z.string().optional(),
  category: z.enum([
    'Server',
    'CPU',
    'RAM',
    'Storage',
    'Networking',
    'Rack',
    'Power / UPS',
    'Cooling',
    'Other'
  ]),
  purchase_date: z.string().datetime({ offset: true }).or(z.string().date()),
  purchase_amount: z.number().int().positive('購入金額は正の整数で入力してください'),
  purchase_place: z.string().optional(),
  note: z.string().optional(),
  transaction_id: z.coerce.number().int().positive().optional()
})

export const investmentIdSchema = z.object({
  id: z.coerce.number().int().positive()
})

export const loginSchema = z.object({
  username: z.string().min(1, 'ユーザー名を入力してください'),
  password: z.string().min(1, 'パスワードを入力してください')
})
