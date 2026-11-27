import { db } from '../server/utils/db.js'
import { categories } from '../server/utils/schema.js'
import { sql } from 'drizzle-orm'

/**
 * カテゴリ初期データシーダー
 *
 * 本スクリプトは、categories テーブルに初期カテゴリデータを投入します。
 * マイグレーションとは別プロセスとして実行します。
 *
 * 実行方法:
 *   pnpm exec tsx scripts/seed-categories.ts
 *
 * 注意:
 *   - 本番DBに実行する前に、必ずバックアップを取得してください
   - 重複データは WHERE NOT EXISTS によりスキップされます
   - 既存データは変更されません
 */

const INCOME_CATEGORIES = [
  { name: '毎月のお小遣い', sort_order: 1 },
  { name: 'お手伝い報酬', sort_order: 2 },
  { name: '不用品の売却', sort_order: 3 },
  { name: '創作・IT活動', sort_order: 4 },
  { name: 'お祝い・臨時収入', sort_order: 5 },
  { name: 'その他', sort_order: 99 }
]

const EXPENSE_CATEGORIES = [
  { name: 'サーバー本体', sort_order: 1 },
  { name: 'CPU', sort_order: 2 },
  { name: 'RAM', sort_order: 3 },
  { name: 'ストレージ', sort_order: 4 },
  { name: 'ネットワーク機器', sort_order: 5 },
  { name: 'ラック・設備', sort_order: 6 },
  { name: '電源・UPS', sort_order: 7 },
  { name: '冷却設備', sort_order: 8 },
  { name: 'ケーブル・周辺機器', sort_order: 9 },
  { name: 'その他', sort_order: 99 }
]

async function seedCategories() {
  try {
    // 収入カテゴリを投入
    for (const [_index, cat] of INCOME_CATEGORIES.entries()) {
      await db
        .insert(categories)
        .values({
          type: 'income',
          name: cat.name,
          sort_order: cat.sort_order
        })
        .where(
          sql`NOT EXISTS (SELECT 1 FROM ${categories} WHERE ${categories.name} = ${cat.name} AND ${categories.type} = 'income')`
        )
    }

    // 支出カテゴリを投入
    for (const [_index, cat] of EXPENSE_CATEGORIES.entries()) {
      await db
        .insert(categories)
        .values({
          type: 'expense',
          name: cat.name,
          sort_order: cat.sort_order
        })
        .where(
          sql`NOT EXISTS (SELECT 1 FROM ${categories} WHERE ${categories.name} = ${cat.name} AND ${categories.type} = 'expense')`
        )
    }

    console.log('[Seed] カテゴリ初期データ投入完了')
    console.log(`  収入: ${INCOME_CATEGORIES.length} 件`)
    console.log(`  支出: ${EXPENSE_CATEGORIES.length} 件`)
  } catch (error) {
    console.error('[Seed] カテゴリ初期データ投入エラー:', error)
    process.exit(1)
  } finally {
    process.exit(0)
  }
}

seedCategories()
