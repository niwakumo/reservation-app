# はじめ方

あなた（人）が最初に一度だけ行う手順です。Claudeが毎回読む必要はありません。

## 1. フォルダをGitで管理する

zipを展開した `reservation-app` フォルダを好きな場所に置き、ターミナルで実行します。

```bash
cd reservation-app
git init
git add .
git commit -m "開発の土台となる文書と設定を追加"
```

GitHubに置くときは、最初の `main` のpushだけは自分のターミナルで実行します。Claudeからの `main` へのpushは、下のフックが止めるためです。

`CLAUDE.md` と `.claude/settings.json` を読み込ませるため、今後 `claude` は必ずこのフォルダで起動してください。初回にフォルダを信頼するか聞かれます。信頼しないと、同梱のフックは動きません。

## 2. プラグインを入れる

使うプラグインの一覧は `.claude/settings.json` の `enabledPlugins` に、入手先は `extraKnownMarketplaces` に書いてあります。Pythonの `requirements.txt` に近い役割ですが、書いてあるだけでは自動で入りません。新しいPCやcloneし直したフォルダでは、次のコマンドを一度実行します。

`claude` を終了した状態で、ターミナルの `reservation-app` フォルダで実行してください。

```bash
claude plugin marketplace add cursor/plugins --scope project
claude plugin marketplace add nanaism/yomiyasu --scope project
claude plugin marketplace add anthropics/claude-plugins-official --scope project
claude plugin install pstack@cursor-plugins --scope project
claude plugin install yomiyasu@yomiyasu --scope project
claude plugin install skill-creator@claude-plugins-official --scope project
claude plugin list
```

最後の一覧に3つとも `enabled` と出れば完了です。`--scope project` を付けると、このプロジェクトだけで有効になります。ファイルの実体は `~/.claude/plugins/` に保存されますが、ほかのプロジェクトでは無効のままです。付け忘れると、PCのすべてのプロジェクトで有効になります。バージョンは固定していないので、入れた時点の最新版になります。

次に `claude` を起動して、pstackの初期設定をします。役割ごとに使うモデルを選ぶ設定です。

```text
/pstack:setup-pstack
```

設定は `~/.claude/rules/pstack-models.md` に保存され、そのままではPCのすべてのプロジェクトで読み込まれます。このプロジェクトだけに効かせるには、ファイルを `reservation-app` の `.claude/rules/` に移します。

```bash
mkdir -p .claude/rules
mv ~/.claude/rules/pstack-models.md .claude/rules/
```

`/pstack:setup-pstack` をやり直すと元の場所に作られるので、そのつど移します。設定は次のセッションから効くので、終わったら起動し直します。以後は次のように呼び出します。

- pstack: 依頼の先頭に `/pstack:poteto-mode` と書く
- yomiyasu: `/yomiyasu:yomiyasu` と書く
- skill-creator: 「この手順をスキルにして」のように頼むか、`/skill-creator:skill-creator` と書く
- grill-me: `/grill-me` と書く。要件など、決めることを質問で詰めるときに使う（`.claude/skills/` に同梱済みで、導入は不要）
- grill-with-docs: `/grill-with-docs` と書く。ドメインモデリングで、質問に答えながら用語集とADRも更新するときに使う（同梱済み）

プラグインを増やすときも `claude plugin install <名前>@<入手先> --scope project` で入れると、一覧に自動で追記されます。変わった `.claude/settings.json` をコミットしてください。自作のスキルは一覧に書かず、`.claude/skills/` に本体を置きます。

grill-me と grill-with-docs は配布元のプラグインで入れないでください。pstackと重なるスキルも一緒に入るためです。TanStack Oracles は予約の中核ルールが決まってから入れます。

## 3. 読み込みを確認する

`/memory` を開き、`CLAUDE.md` と `docs/` の文書が読み込まれているか確認します。`/permissions` では、pushの前に確認する設定などが見られます。

## 4. 最初の依頼

要件から始める場合は、次の文を貼り付けます。

```text
/grill-me docs/decisions.md の「1. 要件・企画」の必須4項目を決めたいです。
選択肢と推奨案、理由を添えて日本語で質問してください。
私が答えたら decisions.md に記録してください。コードはまだ書かないでください。
```

要件が決まったら、ドメインモデリングを次の文で始めます。

```text
/grill-with-docs docs/decisions.md の「2. ドメイン設計」の必須4項目を決めたいです。
選択肢と推奨案、理由を添えて日本語で質問してください。
私が答えたら、用語は用語集に、業務ルールは decisions.md に記録してください。
コードはまだ書かないでください。
```

先に手元で試したい処理がある場合は、次の文の「」を埋めて貼り付けます。

```text
ローカルで試したい処理があります。「ここに内容」
確かめたいことは「ここに目的」です。
experiments/ に最小の試作を作り、実際に動かして結果を見せてください。
```

## 同梱の設定でできること

`.claude/settings.json` は、プラグインの一覧のほかに操作の制限も持っています。

| 操作 | 動き |
|---|---|
| 強制push、`main` / `master` への直接push、全ブランチの一括push | 止める |
| それ以外のpush | 実行前に確認する |
| `docs/decisions.md` の編集 | 実行前に確認する |
| PRのマージと承認（`gh` コマンド）、`.env` の読み取り | 止める |

pushを調べるのは `.claude/hooks/check-git-push.mjs` です。次の2つが必要です。

- Node.js（`node --version` で確認）。ないと、Claudeのコマンド実行がすべて止まります。
- Claude Code 2.1.295 以降（`claude --version` で確認）。古い版では、フックが壊れたときに止まらず素通りします。

動作を確かめるには、Claudeに「`git push origin HEAD:main --dry-run` を実行して」と頼みます。`--dry-run` 付きなので、万一止まらなくても何も送られません。「mainへの直接pushは禁止です」と出れば動いています。

スクリプトの中からのpushや、Gitの別名（alias）を使ったpushは見つけられません。最後の関門として、CIを作るときにGitHub側で `main` を保護します。
