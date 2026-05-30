# Patterns

Durable workflow and implementation patterns for QuestLine.

## Planning pattern
Before implementation:
1. Read `CLAUDE.md`.
2. Read `Questline_memory/00 - System/Claude Memory Entry.md`.
3. Read only relevant memory nodes.
4. Produce a clear plan.
5. Wait for user approval.

## Review pattern
After implementation:
1. Run relevant validation commands.
2. Create a review file under `Review/`.
3. Do not commit until the user approves review.

## Scope pattern
MVP work must not accidentally introduce future modules such as wallet, marketplace, guild/anjoman, ML, native mobile, or public social feed.

## i18n pattern

Do not create new UI pages or components with hardcoded user-facing text.

For every new page or significant UI surface:
- Create or extend the appropriate locale namespace in `apps/web/locales/fa.json` and `apps/web/locales/en.json` first.
- Put all user-facing copy in the locale catalogs.
- Use `useTranslations(namespace)` and `t("key")` in the page or component.
- fa.json is the current Persian UI source of truth; en.json must keep the same key shape.
- Build each page or component once and read copy from locale files -- no per-language duplication.

Temporary exceptions are allowed only for non-user-facing debug text or with explicit user approval.

See [[Memory Language Standard]] for vault-level language rules.
