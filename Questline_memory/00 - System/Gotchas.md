# Gotchas

Known traps and things to avoid in QuestLine.

## Persian UTF-8
Preserve Persian UTF-8 text. Avoid mojibake when editing Persian UI strings.

## Review files
Review files must stay under `Review/` and must never be committed.

## Future scope leakage
Do not introduce wallet, marketplace, guild/anjoman, ML, native apps, public social feed, real payment gateway, escrow, or commission logic unless explicitly requested.

## Memory vs code
Memory files guide planning and decisions. They are not application code.
