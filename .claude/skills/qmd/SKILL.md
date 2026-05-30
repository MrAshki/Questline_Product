---
name: qmd
description: >-
  Query the QuestLine memory vault (Questline_memory/) with local keyword search
  instead of reading the whole vault. Use this whenever you need a product rule,
  decision, gotcha, pattern, map, or past session context. Token-efficient:
  retrieve only the relevant chunks. TRIGGER when answering any QuestLine
  question that depends on durable project memory, or at session start to
  restore continuity. Local-only (BM25/lex keyword mode), no cloud, preserves
  Persian.
---

# QMD — QuestLine Memory Search

`qmd` (`@tobilu/qmd`) is a local, on-device search engine over the markdown in
`Questline_memory/`. It runs as an MCP server inside Claude Code and also has a
CLI. **Prefer querying it over bulk-reading the vault** — that is the whole point
(token efficiency + continuity).

## Current mode: BM25 / lex (keyword), local-only
- **No vector embeddings are enabled** (we deliberately skipped `qmd embed`).
- This means: use **`lex` keyword search only**. `vec`/`hyde` (semantic) will not
  work until embeddings are enabled.
- **Language note:** keyword search is reliable for **English** terms. Persian
  works only partially (exact standalone words); Persian affixes + ZWNJ
  (نیم‌فاصله) make some Persian queries miss. Prefer English/technical keywords,
  or try multiple Persian word forms. Durable technical memory is written
  English-first to keep BM25 reliable -- see
  `Questline_memory/00 - System/Memory Language Standard.md`.

## Index facts
- Project-local index at `.qmd/` (gitignored, rebuildable).
- Collection name: `questline-memory` → `Questline_memory/` (pattern `**/*.md`,
  `.obsidian/` excluded automatically). 79 docs indexed.

## When to use
- At session start (`/ql-start`) to find where we left off and the relevant nodes.
- Before answering anything about: product rules, business rules, decisions
  (ADRs), gotchas, patterns, maps (routes/modules/prisma), MVP status, or prior
  sessions / daily logs.
- Instead of reading many files "just in case."

## How to query — CLI (active, primary path)

Use the CLI for all normal memory retrieval. From the repo root:

```bash
qmd search "coach verification gating" -c questline-memory   # BM25 keyword, collection-scoped
qmd get "02-Product/Payments.md"                              # show a document
qmd status                                                    # index health
qmd ls questline-memory                                       # list indexed files
```

Use `qmd search` (pure BM25) — **not** `qmd query`, which triggers LLM
expansion/rerank and would download models we are avoiding.

**One-search rule:** run one `qmd search`, stop, then answer from the returned
file paths and snippets. Only read deeper (direct `Read`) if the user explicitly
asks or the snippet is insufficient to answer.

## How to query — MCP tools (experimental, currently disabled)

The `qmd` MCP server is defined but **disabled** (`.mcp.json` renamed to
`.mcp.disabled.json`). Testing on 2026-05-30 showed:

| Tool | Status |
|------|--------|
| `mcp__qmd__status` | ✅ works |
| `mcp__qmd__query` | ❌ hangs (Windows / Claude Code setup) |
| `mcp__qmd__get` | ❌ hangs (Windows / Claude Code setup) |

**Do not use `mcp__qmd__query` or `mcp__qmd__get` for normal work.** Re-enable
MCP only after the hang is separately diagnosed and fixed.

## Keeping the index fresh
After adding/editing files in `Questline_memory/`, re-index so search stays
accurate:

```bash
qmd update          # re-scan collections and refresh the index
```

(Do **not** run `qmd embed` — that downloads the embedding model and is reserved
for a future semantic-search upgrade.)

## Rules
- Local-only. Do **not** enable cloud embedding APIs or run `qmd embed` without
  explicit approval.
- Do not treat retrieved memory as code.
- Persian text must be preserved; never re-encode or translate vault content as a
  side effect of indexing.
- If a query returns nothing useful, fall back to `Memory Index.md` navigation
  and direct file reads.
