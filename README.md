# app-itonami-kiyome — Kiyome

清め — コンプライアンスの承認（clearance）を扱います。申請・承認・却下・期限切れ（清め）を、変更のたびに監査ログを残しながら進めます。

Tauri **3.0.0-alpha.6** の独立 app（`tauri-runtime-wry`、OS の WebView）と、同じファイルの static Web ビルドです。記録はすべてこの端末の中（localStorage、key `itonami.kiyome.v1`）に保存し、外部へは通信しません。外部操作の宣言もありません（`dist/descriptor.json` の `operations: []`）。保存に失敗したときは画面に表示します。

## できること

| 操作 | 内容 |
| --- | --- |
| 申請する (submitClearance) | — |
| 申請の一覧 (listClearances) | — |
| 承認する (approveClearance) | 申請者とは別の人だけが判断できます。判断は一度きりです。 |
| 却下する (rejectClearance) | 却下には理由が必要です。 |
| 監査ログを書く (createAuditLog) | — |
| 監査ログの一覧 (listAuditLogs) | — |
| 状況を見る (getComplianceStatus) | — |
| 清める (runPurification) | 指定日数より古い保留中の申請を期限切れにします。 |

記録（collection）: `cloud.itonami.apps.kiyome.auditLog`、`cloud.itonami.apps.kiyome.clearance`

## 補足

- **この domain は新しく設計したものです。** 旧 Worker は処理を外部の AgentGateway / LangServer に転送していて、処理の中身はこの repository にありませんでした。旧 Worker の method 名・README・BPMN をもとに、この端末だけで動く domain を作りました。旧サービスと同じ挙動である保証はありません。
- `bpmn/kiyome-control.bpmn` の 8 つの task に対応する操作を作りました。状態の変更はすべて監査ログに自動で残り、監査ログは書き換えません。
- 旧 `appview/kiyome-mcp-component/cljs/`（UI）と `kotodama.jsonld` は残しています。中身が `expect(true)` だけだった Worker 用のテストは削除しました。

## 構成

| パス | 役割 |
| --- | --- |
| `src/domain/` | domain logic（TypeScript）。ビルド時に Node の type stripping で JS にします（bundler・依存なし） |
| `src/local-store.js` | この端末内の record store。domain が使う `read` / `write` を localStorage で実装 |
| `src/app-def.js` | 画面の操作と domain 関数・collection の対応 |
| `src/ui/` | 依存なしの UI。DOM はテキストノードだけで組み、HTML 文字列を使いません（CSP `style-src 'self'`） |
| `osdk/` | Palantir Foundry OSDK (`@osdk/maker@0.94.0`, `@osdk/generator@2.95.0`, `@osdk/client@2.95.0`)。`ri.ontology.main.ontology.cloud-itonami-kiyome-v1`（1 Interface / 6 ObjectTypes / 5 LinkTypes / 5 ActionTypes / Charter Gates `KY1`–`KY7`、Green-Cross `ADR-2608130100`・Credential Cards `ADR-0093` 準拠） |
| `scripts/` | Typed Node 24 `.mts` スクリプト（`build.mts`, `hygiene.mts`, `android-apk.mts`） |
| `vendor/` | kotoba-lang/kotoba の `kotoba-client-runtime.js` / consent CSS と `PINS.json`。`scripts/build.mts` および `scripts/hygiene.mts` が digest のずれで失敗します |
| `src-tauri/` | Tauri v3 host。read-only command は `awai_host_info` の 1 つだけ。filesystem・network・shell・installer 権限なし |
| `appview/` | 旧 appview（Svelte / cljs UI）。この app のビルド・テストでは使いません |
| `bpmn/` | BPMN 定義（参照用） |

## コマンド（Node 24 + `pnpm@10.17.1`）

```text
pnpm install --frozen-lockfile
pnpm run check          # hygiene → build → osdk:verify-sdk → typecheck → osdk:validate → osdk:test → test
pnpm test               # build してから domain・host-info・local-only のテスト（kiyome.test.ts, host-info.test.mts, local-only.test.mts）
pnpm run build          # dist/ と SHA-256 の release.json
pnpm run osdk:validate  # OSDK ontology + KY1–KY7 charter gate validation
pnpm run osdk:test      # OSDK runtime, two-phase action, & domain parity tests
pnpm run build:desktop  # native desktop 実行ファイル（bundle・署名なし）
pnpm run build:android  # Android debug APK（scripts/android-apk.mts）
```

## 状態と制限（AWAI-3079, AWAI-4352）

- 旧構成（Cloudflare Worker の XRPC dispatcher / adapter、`wrangler.jsonc`、`@etzhayyim/sdk`）は削除しました。履歴は git にあります。
- 検証済み: `pnpm run check`（hygiene・static build・OSDK deterministic SDK verify・typecheck・OSDK validate/test・domain/host-info/local-only test）、`cargo check`（Tauri 3.0.0-alpha.6）。
- 未検証: native window の起動、`tauri build`、Android、署名、配布。アイコンは app-soshiki の仮アイコンです。

## Android（Itonami Store）

AWAI-3502 で Android 版を加えました。Store の ID は `network.itonami.kiyome` です。

- `pnpm run build:android`（`scripts/android-apk.mts`）が、`tauri android build --debug --apk --target aarch64` で APK を作り、SHA-256 を表示します。Android SDK・NDK 27・JDK 21・Rust の `aarch64-linux-android` が要ります。
- 出力は `src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`（約 20 MB、手元の Android debug 鍵で署名）です。
- manifest に `INTERNET` 権限はありません。OS が app の通信をすべて止めます。
- ネイティブライブラリは 16 KB 境界にそろえ（Android 15 以降の 16 KB ページ）、debug 情報を除いています。画面はシステムバーと切り欠きを避け、明暗の配色に合わせます。
- Store への掲載は network-awai/awai-os の `android/local-apps.json` と `build.py --local-apps-dir` で行います。
- 確認済み: APK の作成、パッケージ名・権限・署名・16 KB 境界の確認。エミュレータでの起動は awai-os 側の記録を見てください。実機・署名済みの配布は未確認です。
