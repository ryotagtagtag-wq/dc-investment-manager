# DC Investment Manager

自宅データセンター／サーバールームの構築に向けた資金を管理する、個人向け資金管理Webアプリケーションです。

## 機能

- **認証・セッション管理**: 環境変数で設定した1つの管理者アカウントによるログイン必須アプリ
- **収入管理**: お小遣い、報酬、売却益などの収入記録・編集・削除
- **支出管理**: サーバー機材、パーツなどの支出記録・編集・削除
- **現金箱管理**: 帳簿残高と実際の現金残高の照合
- **貯金目標**: 目標金額設定・達成率表示・月間貯金目標管理
- **機材投資台帳**: サーバー・CPU・RAM・ストレージ等の機材購入履歴管理
- **資金分析**: Chart.jsによる月別収支・カテゴリ別支出グラフ表示
- **バックアップ・復元**: JSON形式でのデータエクスポート・インポート（トランザクション対応）
- **PWA**: Web App Manifest対応（Service Workerは認証・セキュリティ上の理由により未実装）

## 技術スタック

| 分類 | 技術 |
|------|------|
| フレームワーク | Nuxt 4 |
| UI | Vue 3 + Nuxt UI |
| 言語 | TypeScript |
| CSS | Tailwind CSS |
| バックエンド | Nitro / Nuxt Server API |
| データベース | Neon PostgreSQL |
| ORM | Drizzle ORM |
| バリデーション | Zod |
| グラフ | Chart.js |
| パッケージ管理 | pnpm |
| CI | GitHub Actions |
| デプロイ | Vercel |

## セキュリティ

- サーバー側認証（環境変数で管理者1名のみ）
- パスワードはbcryptハッシュで保存（平文保存なし）
- セッションは署名付きCookie（HttpOnly / Secure / SameSite=Lax）
- Redisによるセッション無効化（本番環境ではRedis未接続時にfail-closed）
- CSRF保護（ダブルサブミットCookie + Origin検証）
- ログインレート制限（5回/15分、Redisベース）
- セキュリティヘッダー（CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy等）
- 全APIエンドポイントで認証チェック
- SQLインジェクション対策（Drizzle ORMパラメータ化クエリ）
- エラーメッセージによる情報漏洩防止

## セットアップ

### 1. リポジトリのクローン

```bash
git clone https://github.com/your-org/dc-investment-manager.git
cd dc-investment-manager
```

### 2. 依存関係のインストール

```bash
pnpm install
```

### 3. 環境変数の設定

`.env.example` をコピーして `.env` を作成し、必要な値を設定します。

```bash
cp .env.example .env
```

`.env` の内容例：

```env
APP_USERNAME=admin
APP_PASSWORD_HASH=$2b$10$...  # bcryptハッシュ値
NUXT_SESSION_SECRET=十分に長いランダムな秘密鍵
DATABASE_URL=postgresql://user:password@neon-db-endpoint/dbname
REDIS_URL=redis://redis-endpoint:6379
```

**パスワードハッシュの生成例**：

```bash
node -e "const bcrypt = require('bcrypt'); bcrypt.hash('your-password', 10).then(hash => console.log(hash))"
```

**セッション秘密鍵の生成例**：

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. データベースセットアップ

Neon PostgreSQLにデータベースを作成し、マイグレーションを実行します。

```bash
pnpm exec drizzle-kit migrate
```

または、SQLファイルを直接実行：

```bash
# Neon SQLエディタで drizzle/migrations/0001_initial.sql を実行
```

### 5. 開発サーバーの起動

```bash
pnpm run dev
```

### 6. 本番ビルド

```bash
pnpm run build
```

## Vercelデプロイ

1. GitHubリポジトリをVercelに接続
2. 環境変数をVercelダッシュボードで設定（`DATABASE_URL`, `REDIS_URL`, `APP_USERNAME`, `APP_PASSWORD_HASH`, `NUXT_SESSION_SECRET`, `NODE_ENV=production`）
3. `main` ブランチへのPushで本番デプロイ、Pull Requestでプレビュー環境が作成されます

## ディレクトリ構成

```
dc-investment-manager/
├── app/                    # Nuxtアプリケーション（フロントエンド）
│   ├── pages/             # ページコンポーネント
│   ├── components/        # 共通コンポーネント
│   ├── composables/       # 合成関数
│   ├── layouts/           # レイアウト
│   └── middleware/        # ナビゲーションガード
├── server/                # NitroサーバーAPI
│   ├── api/               # APIエンドポイント
│   ├── middleware/        # サーバーミドルウェア
│   └── utils/             # ユーティリティ（DB, セッション, CSRF等）
├── shared/                # 共有スキーマ（Zod）
├── drizzle/               # DBマイグレーション
├── public/                # 静的ファイル（PWAアイコン等）
├── tests/                 # テストファイル
├── .github/workflows/     # GitHub Actions CI
├── .env.example           # 環境変数テンプレート
├── drizzle.config.ts      # Drizzle設定
├── nuxt.config.ts         # Nuxt設定
├── vercel.json            # Vercel設定
└── package.json
```

## テスト

```bash
pnpm exec vitest run
```

## ライセンス

MIT
