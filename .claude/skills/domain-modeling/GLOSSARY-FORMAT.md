# Glossary Format

The glossary is the table in `docs/domain/glossary.md`. Keep its columns and its header notes.

```md
| 用語 | コード上の名前（英語） | 意味 | 状態 |
|---|---|---|---|
| 注文 | Order | **顧客**が商品の購入を申し込んだ記録。使わない言葉: 購入、取引 | [決定] |
| 請求書 | Invoice | 納品後に**顧客**へ送る、**注文**の支払い依頼 | [仮] |
```

## Rules

- **Be opinionated.** When multiple words exist for the same concept, propose the best one and list the others in the 意味 cell after `使わない言葉:`.
- **Keep definitions tight.** One or two sentences max. Define what it IS, not what it does.
- **Bold other glossary terms inside a definition**, and let the sentence around it say how the two relate.
- **Give every term one English name** for code, tests and documents to share.
- **Only include terms specific to this project's domain.** General programming concepts (timeouts, error types, utility patterns) don't belong even if the project uses them extensively.

## Multiple contexts

Keep one flat table until the human has settled the bounded contexts. Then give each context its own `## {コンテキスト名}` heading and table in the same file. The same word may mean different things in different contexts.

Record the contexts and their relationships in `docs/domain/context-map.md`: each context's responsibility in one sentence, which side is upstream, and what data passes between them.
