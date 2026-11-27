# DC Investment Manager — デプロイ前チェックリスト

本チェックリストは、本番環境構築前の作業順に並べています。
各項目を順番に確認し、チェックを入れてください。

---

## 1. GitHub 準備

- [ ] GitHub リポジトリ `dc-investment-manager` を作成
- [ ] ローカルの Git リポジトリをリモートに紐付け
- [ ] 初回コミット（すべてのソースファイル、設定ファイル、ドキュメント）
- [ ] `.env` が `.gitignore` に含まれていること
- [ ] `node_modules`、`.nuxt`、`.output`、ビルド生成物が `.gitignore` に含まれていること
- [ ] 秘密情報（APIキー、パスワード、トークン等）がコミットされていないこと
- [ ] 最初のコミットを `main` ブランチにプッシュ

## 2. Neon PostgreSQL 準備

- [ ] Neon コンソールでプロジェクトを作成
- [ ] データベース名、ユーザー名、パスワードを確認
- [ ] 接続文字列（DATABASE_URL）を取得（`postgresql://user:password@hostname/dbname?sslmode=require`）
- [ ] 接続文字列にシークレット情報が含まれていないかログに出力しないこと

## 3. Redis 準備

- [ ] Redis サービス（Upstash, Redis Cloud 等）をプロビジョニング
- [ ] 接続URL（REDIS_URL）を取得
- [ ] 本番環境では `rediss://` スキーム（TLS）を使用すること
- [ ] `redis://` スキームの場合はセキュリティリスクを認識した上で進めること

## 4. 環境変数準備

以下をローカルで生成（秘密情報はログに出力しない、Gitにコミットしない）：

- [ ] `APP_USERNAME`: 任意のユーザー名
- [ ] `APP_PASSWORD_HASH`: `node -e "const bcrypt = require('bcrypt'); bcrypt.hash('your-password', 10).then(hash => console.log(hash))"` で生成
- [ ] `NUXT_SESSION_SECRET`: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` で生成（32バイト以上推奨）
- [ ] `DATABASE_URL`: Neon から取得
- [ ] `REDIS_URL`: Redis サービスから取得

## 5. Vercel 設定

- [ ] GitHub リポジトリを Vercel に連携
- [ ] 環境変数を Vercel ダッシュボードで登録
  - `DATABASE_URL`
  - `REDIS_URL`
  - `APP_USERNAME`
  - `APP_PASSWORD_HASH`
  - `NUXT_SESSION_SECRET`
  - `NODE_ENV=production`
- [ ] プレビュー環境と本番環境で別々の環境変数を設定
- [ ] ビルドコマンド：`pnpm run build`
- [ ] インストールコマンド：`pnpm install --frozen-lockfile`
- [ ] リージョン：`hnd`（東京）またはユーザーに近いリージョン

## 6. Migration 実行前確認

- [ ] Neon データベースが作成済みであること
- [ ] `DATABASE_URL` が正しく設定されていること
- [ ] マイグレーションファイル `drizzle/migrations/0001_initial.sql` を確認済みであること
- [ ] バックアップを取得すること（本番DBに既存データがある場合）

## 7. Migration 実行手順

```bash
pnpm exec drizzle-kit migrate
```

または、Neon の SQL エディタで `drizzle/migrations/0001_initial.sql` を実行

注意：2回目以降の実行は `_meta.json` に基づいてスキップされます。
`IF NOT EXISTS` 句により、テーブルが既に存在してもエラーになりません。

## 8. デプロイ手順

- [ ] `main` ブランチにプッシュ → Vercel が自動デプロイ
- [ ] または手動で `npx vercel deploy --prebuilt`
- [ ] デプロイログを確認し、エラーがないことを確認

## 9. ログ確認

- [ ] Vercel ダッシュボードでデプロイログを確認
- [ ] ビルドエラーがないこと
- [ ] ランタイムエラーがないこと

## 10. ログイン検証

- [ ] 本番URLにアクセス
- [ ] ログイン画面が表示されること
- [ ] 環境変数で設定した認証情報でログインできること
- [ ] ダッシュボードにリダイレクトされること
- [ ] 未ログイン時は必ずログイン画面にリダイレクトされること

## 11. CRUD 検証

- [ ] 収支の登録・編集・削除
- [ ] 貯金目標の登録・編集・削除
- [ ] 機材投資の登録・編集・削除
- [ ] 現金箱の照合

## 12. バックアップ検証

- [ ] `/api/backup` エンドポイントにアクセス
- [ ] JSON ファイルがダウンロードできること
- [ ] バックアップファイルにすべてのテーブルデータが含まれていること

## 13. 復元検証

- [ ] `/api/restore` エンドポイントにバックアップ JSON を送信
- [ ] データが正しく復元されること
- [ ] 復元後にデータ整合性が保たれていること

## 14. 障害時の切り戻し

- [ ] Vercel で前回デプロイにロールバック
- [ ] または Git で前回コミットに revert して再デプロイ

## 15. デプロイ後のセキュリティ確認

- [ ] HTTPS が有効であること（ブラウザの鍵マークを確認）
- [ ] セキュリティヘッダーが設定されていること（ブラウザの開発者ツールで確認）
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Content-Security-Policy`
  - `Strict-Transport-Security`
- [ ] ログインページが認証必須であること
- [ ] API エンドポイントが認証必須であること（未ログイン時は 401）

---

**チェック完了日:** ________________
**チェック担当者:** ________________
