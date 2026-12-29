# スキルの活用戦略（要約）

> 状態: 最初に入れる4つと見直しの時期（2026-12-28）、grill-with-docs の追加、時期つきの候補3つ（2026-12-29）は決定済み。「案」と書いた項目は人の確認待ちです。
> 詳細版: https://claude.ai/artifact/DTekfXT3JMGBZ3t9hKxiix

## 方針

- [決定] 機能が1つ完成するたびに `/skill-doctor` で使用状況を見て、使わないものを外す。（2026-12-28）
- [決定] 見直しでは、スキルに加えてフックと CI も対象にする。（2026-12-29）
- 案: 少数で始める。
- 案: 同じ手順を3回チャットに書いたら、`.claude/skills/` に自作する。

## 入れるもの

実際に使うプラグインの一覧は `.claude/settings.json` の `enabledPlugins` が正です。この表には、選んだ理由と入れる時期を書きます。

| 時期 | スキル | 状態 | 使う場面 |
|---|---|---|---|
| 最初 | pstack | [決定] | 設計、実装、検証、振り返り |
| 最初 | yomiyasu | [決定] | 日本語の文書の推敲 |
| 最初 | grill-me（`grilling` も必要） | [決定] | 決定記録の未決定項目を質問で詰める |
| 最初 | skill-creator | [決定] | スキルの自作と効果測定 |
| ドメイン設計 | grill-with-docs（`grilling` と `domain-modeling` も必要） | [決定] | 質問で用語と業務ルールを詰めながら、用語集と ADR を更新する |
| 中核ルールの決定後 | TanStack Oracles 付属のスキル | [決定] | 予約ルールの検証 |
| 言語の決定後 | gopls-lsp（Goの場合） | 候補 | Goの定義や型エラーを正確に調べる |
| DBの決定後 | postgres-best-practices（PostgreSQLの場合） | 候補 | DB設計とSQLのレビュー |
| 画面を作るとき | frontend-design、webapp-testing | 案 | 画面の設計と動作確認 |
| リリース前 | Trail of Bits の static-analysis | 案 | 脆弱性の検査 |
| リリース前 | supply-chain-risk-auditor | 候補 | 依存パッケージの脆弱性と放置状態を調べる |

grill-me、grilling、grill-with-docs、domain-modeling は、配布元のプラグイン全体を入れるとpstackと重なるスキルも入るため、4フォルダだけを `.claude/skills/` にコピーしています。出典は https://github.com/mattpocock/skills （MITライセンス）です。

- grill-me、grilling: コミット `a4351dd`。内容は変えていません。
- grill-with-docs: コミット `558baad`。内容は変えていません。
- domain-modeling: コミット `558baad`。書き込み先を `docs/domain/glossary.md`、`docs/domain/context-map.md`、`docs/decisions.md` に変え、用語集とADRの書式をこのプロジェクトに合わせました。人の答えを待ってから `[決定]` や「採用」にする指示も足しています。更新するときは、この変更を消さないようにします。

### 時期つきの候補

「候補」は、その時期に入れる予定として人が登録したものです（2026-12-29）。まだ入れません。時期が来たら、Claudeが中身を確認し直して人に確認し、承認後に入れます。

| 候補 | 入手先の追加 | 導入 |
|---|---|---|
| gopls-lsp | `claude-plugins-official` は登録済み | `claude plugin install gopls-lsp@claude-plugins-official --scope project` |
| postgres-best-practices | `claude plugin marketplace add supabase/agent-skills --scope project` | `claude plugin install postgres-best-practices@supabase-agent-skills --scope project` |
| supply-chain-risk-auditor | `claude plugin marketplace add trailofbits/skills --scope project` | `claude plugin install supply-chain-risk-auditor@trailofbits --scope project` |

- gopls-lsp: gopls本体を別に入れる。Rustに決めた場合は、同じ入手先の `rust-analyzer-lsp` を検討する。
- postgres-best-practices: 時間帯の重なりを禁止する排他制約（`EXCLUDE USING gist`）は載っていない。二重予約の防ぎ方はADRとテストで決める。
- supply-chain-risk-auditor: `uv` が必要。公開者の集中度など、Goでは調べられない項目がある。

Superpowers と ECC は、進め方の指示が pstack と重なるため入れない案です。

## 書く場所の使い分け

| 内容 | 置き場所 |
|---|---|
| 毎回必要な前提や規約 | `CLAUDE.md` |
| 特定のフォルダだけの規約 | `.claude/rules/`（`paths` を指定） |
| ときどき使う手順や資料 | スキル |
| 例外なく実行、禁止すること | フック、CI |
| 大量に読む調査や独立したレビュー | サブエージェント |

## Claude が守ること

- 新しいスキルやプラグインは、人に確認してから入れる。入れる前に `SKILL.md`、付属スクリプト、`allowed-tools` を確認して報告する。
- 機能が1つ完成したら、人に `/skill-doctor` での見直しを促す。外すかどうかは人が決める。
- pstack のスキルはほとんどが自動では起動しない。必要な場面で人が起動していなければ、`/pstack:poteto-mode` を使うよう人に伝える。
