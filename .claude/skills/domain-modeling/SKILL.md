---
name: domain-modeling
description: Build and sharpen a project's domain model. Use when discussing codebase terminology, writing or editing a docs/domain/glossary.md, or recording or editing an ADR.
---

# Domain Modeling

Actively build and sharpen the project's domain model as you design. This is the *active* discipline: challenging terms, inventing edge-case scenarios, and writing the glossary and decisions down the moment they crystallise. (Merely *reading* `docs/domain/glossary.md` for vocabulary is not this skill: that's a one-line habit any skill can do. This skill is for when you're changing the model, not just consuming it.)

## File structure

This project keeps its model in fixed places:

```
docs/
├── decisions.md             ← what the human decided, business rules included
├── domain/
│   ├── glossary.md          ← one glossary for every context
│   └── context-map.md       ← bounded contexts and how they relate
└── adr/
    └── 0001-slug.md
```

`docs/domain/glossary.md` already exists. Create the other files lazily: only when you have something to write.

## Who decides

The human decides what terms mean and what the business rules are. Propose a definition or rule with your reasoning, and wait for the answer. Mark an entry `[決定]` or `[仮]` only after the human has said so; until then it stays `[未決定]`. `docs/roles-and-deliverables.md` and `docs/decisions.md` win wherever this skill disagrees with them.

Write the documents in Japanese.

## During the session

### Challenge against the glossary

When the user uses a term that conflicts with the existing language in `docs/domain/glossary.md`, call it out immediately. "Your glossary defines 'cancellation' as X, but you seem to mean Y. Which is it?"

### Sharpen fuzzy language

When the user uses vague or overloaded terms, propose a precise canonical term. "You're saying 'account': do you mean the Customer or the User? Those are different things."

### Qualify generic nouns

When a generic noun (action, event, status, type) would mean two things in one context, **qualify** it with the concept that owns it: **Message Action**, not **Action**. Across contexts, leave it bare: the context already **qualifies** it.

### Discuss concrete scenarios

When domain relationships are being discussed, stress-test them with specific scenarios. Invent scenarios that probe edge cases and force the user to be precise about the boundaries between concepts.

### Cross-reference with code

When the user states how something works, check whether the code agrees. If you find a contradiction, surface it: "Your code cancels entire Orders, but you just said partial cancellation is possible. Which is right?"

### Update the glossary inline

When a term is resolved, update `docs/domain/glossary.md` right there. Don't batch these up: capture them as they happen. Use the format in [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md).

`docs/domain/glossary.md` should be totally devoid of implementation details. Do not treat `docs/domain/glossary.md` as a spec, a scratch pad, or a repository for implementation decisions. It is a glossary and nothing else.

### Record business rules in decisions.md

When the human settles a rule (such as how late a reservation can be cancelled), record it in the matching item of `docs/decisions.md` with its state and date, and add a line to the change history there. Rules do not go in the glossary.

### Offer ADRs sparingly

Only offer to create an ADR when all three are true:

1. **Hard to reverse**: the cost of changing your mind later is meaningful
2. **Surprising without context**: a future reader will wonder "why did they do it this way?"
3. **The result of a real trade-off**: there were genuine alternatives and you picked one for specific reasons

If any of the three is missing, skip the ADR. Use the format in [ADR-FORMAT.md](./ADR-FORMAT.md).
