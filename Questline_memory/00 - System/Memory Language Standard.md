---
name: Memory Language Standard
aliases:
  - English-first memory
  - memory language policy
  - memory language standard english
  - BM25 keyword reliability
keywords:
  - english-first
  - technical memory
  - persian ui copy
  - byte-preserved
  - bm25
  - qmd search
  - aliases
  - keywords frontmatter
type: standard
status: active
created: 2026-05-30
---

# Memory Language Standard

The single rule of record for what language QuestLine memory is written in, and
how to keep it reliably searchable by QMD (BM25 / lex keyword search).

## Why this exists

QMD search is currently **BM25 / lex keyword only** (no embeddings). BM25 is
reliable for English technical terms but misses Persian words that carry affixes
or a ZWNJ (نیم‌فاصله). Writing durable technical memory English-first makes the
vault searchable today, without waiting for a future embedding upgrade. See
[[qmd]] (the search skill) and [[Gotchas]] for the underlying search behavior.

## The rule

### English-first (write these in English)
- Technical memory and agent docs
- Decisions / ADRs (`03 - Decisions/`, `09 - Decisions/`)
- Daily logs (`04 - Daily Logs/`)
- Patterns (`00 - System/Patterns.md`)
- Gotchas (`00 - System/Gotchas.md`)
- Implementation notes, maps, repo skills, system docs

Titles, bodies, and front-matter for the above are English. Use plain ASCII
punctuation (no smart dashes/quotes) to avoid mojibake on Windows PowerShell.

### Persian stays Persian (byte-preserved)
- **Product / UI copy** quoted inside memory remains Persian and must be copied
  **verbatim** — byte-for-byte, including ZWNJ and half-spaces. Never translate,
  paraphrase, normalize, or re-encode it.
- When quoting UI copy inside an English doc, wrap it in quotes and mark it as
  product copy, e.g.:

  > UI label (fa, verbatim): "ورود به حساب"

- Persian product rules that live in the product memory (`02 - Product/`,
  `03 - Business Rules/`) are **not** in scope for this standard and are not
  rewritten because of it.

## BM25 reliability: aliases / keywords

When you **touch** a memory node (create or edit it for another reason), add an
English `aliases:` and/or `keywords:` line to its front-matter so BM25 can find
it even if the title or body is Persian. Example:

```yaml
---
name: ثبت‌نام
aliases:
  - register
  - signup
keywords:
  - registration
  - no tokens returned
  - redirect to login
---
```

This is **opportunistic**, not a migration: do not sweep the vault to add
keywords. Add them only to nodes you are already editing.

## Output format (agent / Claude Code responses)

- Avoid markdown **tables** by default. Use plain headings and bullet lists.
- Tables are allowed **only** when the user explicitly asks for a table.
- Reason: plain text (headings + bullets) is easier to copy from agent output.

This applies to agent responses, not to vault documents (a memory doc may still
use a table where it genuinely helps).

## Agent workflow (staging, commits, and output)

- After implementation and validation, agents may stage all intended changed
  files for review.
- Agents must never commit or push unless the user explicitly approves after
  manual review.
- Review/ files are NOT created by default. Create one only when the user
  explicitly asks. If they exist, keep them unstaged -- never stage or commit
  Review/ files.
- Agent final output after implementation is a short report only:
  - Done
  - Changed files
  - Validation
  - Blockers / Issues
  - Git status

## Scope boundaries (this standard does NOT)
- Does **not** rewrite existing Persian memory nodes.
- Does **not** translate any product or UI copy.
- Does **not** enable embeddings — `qmd embed` stays off until separately
  approved. QMD remains **CLI-first**; MCP `query`/`get` remain disabled.
- Does **not** touch product code (`apps/web`, `apps/api`) or product behavior.

## How to apply (checklist)
1. New technical memory, decisions, logs, patterns, gotchas → write in English,
   ASCII punctuation.
2. Quoting UI copy → paste Persian verbatim, wrapped and labeled as product copy.
3. Editing an existing node → add English `aliases:`/`keywords:` if missing.
4. After adding/editing vault files → run `qmd update` to refresh the index.

## Related
- [[qmd]] — search skill (CLI-first, BM25/lex, MCP disabled)
- [[Gotchas]] — Persian/ZWNJ BM25 miss, PowerShell ASCII mojibake
- [[Claude Memory Entry]] — memory rules and continuity
- [[Memory Index]] — navigation index
