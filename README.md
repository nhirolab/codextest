# AI社員（営業・マーケティング）- リード管理 MVP

`docs/ai-employee-spec.md` の仕様に基づく、リード管理機能のMVP実装です。

- `server/` — バックエンドAPI（Node.js + TypeScript + Express + Prisma + PostgreSQL）
- `web/` — フロントエンド管理画面（React + TypeScript + Vite）

## セットアップ

### 前提

- Node.js 20+
- PostgreSQL（ローカル起動 or Docker）

### 1. データベース

```bash
createuser app_user --pwprompt   # パスワード: 任意（.envに合わせる）
createdb ai_employee -O app_user
```

### 2. バックエンド

```bash
cd server
cp .env.example .env   # DATABASE_URL を環境に合わせて調整
npm install
npm run prisma:migrate  # 初回のみ: マイグレーション適用
npm run dev              # http://localhost:4000
```

### 3. フロントエンド

```bash
cd web
npm install
npm run dev              # http://localhost:5173（/api は :4000 にプロキシ）
```

ブラウザで `http://localhost:5173` を開くとリード管理画面が表示されます。

## 実装範囲（MVP）

- リード一覧（ステータスフィルタ・検索）
- リード新規登録
- リード詳細（対応履歴タイムライン）
- ステータス変更（自動的に履歴へ記録）
- メモ（対応履歴）の追加

AIによるドラフト生成、承認フロー、外部連携（メール配信・SNS等）は本MVPには含まれていません（`docs/ai-employee-spec.md` の F-1.4 以降は今後の実装対象）。

## API概要

| Method | Path | 説明 |
|---|---|---|
| GET | `/api/leads?status=&q=` | リード一覧取得（フィルタ・検索） |
| POST | `/api/leads` | リード新規作成 |
| GET | `/api/leads/:id` | リード詳細（対応履歴含む） |
| PATCH | `/api/leads/:id` | リード更新（ステータス変更時は履歴自動記録） |
| POST | `/api/leads/:id/activities` | 対応履歴の追加 |
