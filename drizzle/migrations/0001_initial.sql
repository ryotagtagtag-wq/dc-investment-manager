-- Migration: 0001_initial
-- Description: 初期スキーマ作成（資金管理・機材投資台帳）
-- Created: 2026-11-26

-- 取引テーブル（収入・支出）
CREATE TABLE IF NOT EXISTS "transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"amount" integer NOT NULL,
	"date" timestamp NOT NULL,
	"category" text NOT NULL,
	"note" text,
	"source" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "transactions_type_idx" ON "transactions" ("type");
CREATE INDEX IF NOT EXISTS "transactions_date_idx" ON "transactions" ("date");
CREATE INDEX IF NOT EXISTS "transactions_category_idx" ON "transactions" ("category");

-- カテゴリテーブル
CREATE TABLE IF NOT EXISTS "categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);

CREATE INDEX IF NOT EXISTS "categories_type_idx" ON "categories" ("type");

-- 貯金目標テーブル
CREATE TABLE IF NOT EXISTS "goals" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"target_amount" integer,
	"current_amount" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

-- 現金箱照合テーブル
CREATE TABLE IF NOT EXISTS "cashbox_reconciliations" (
	"id" serial PRIMARY KEY NOT NULL,
	"book_balance" integer NOT NULL,
	"actual_balance" integer NOT NULL,
	"difference" integer NOT NULL,
	"reconciled_at" timestamp DEFAULT now() NOT NULL,
	"note" text
);

CREATE INDEX IF NOT EXISTS "cashbox_reconciliations_reconciled_at_idx" ON "cashbox_reconciliations" ("reconciled_at");

-- 機材投資台帳テーブル
CREATE TABLE IF NOT EXISTS "investments" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"manufacturer" text,
	"category" text NOT NULL,
	"purchase_date" timestamp NOT NULL,
	"purchase_amount" integer NOT NULL,
	"purchase_place" text,
	"note" text,
	"transaction_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "investments_transaction_id_idx" ON "investments" ("transaction_id");
CREATE INDEX IF NOT EXISTS "investments_category_idx" ON "investments" ("category");

-- 設定テーブル
CREATE TABLE IF NOT EXISTS "settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"value" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "settings_key_idx" ON "settings" ("key");

-- 外部キー制約：investments.transaction_id → transactions.id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'investments_transaction_id_transactions_id_fk'
  ) THEN
    ALTER TABLE "investments" ADD CONSTRAINT "investments_transaction_id_transactions_id_fk" 
      FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE no action ON UPDATE no action;
  END IF;
END $$;

-- マイグレーション管理メタ（Drizzle Kit 用）
-- このファイルは drizzle-kit migrate によって管理されます。
-- 2回目以降の実行時は _meta.json に基づいてスキップされます。
-- 本番デプロイ時は最初のデプロイ時にのみ migrate を実行してください。
