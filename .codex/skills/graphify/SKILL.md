# Graphify Skill

Use this skill when the user asks about project structure, codebase navigation, relationships between modules, where a feature is implemented, affected files, or when the user types /graphify.

## Goal

Reduce unnecessary raw file reading by querying the local Graphify knowledge graph first.

## Required behavior

Before reading many raw files, first query Graphify if graphify-out/graph.json exists.

Use focused queries with QuestLine-specific file names, modules, routes, or concepts.

Good examples:

py -m graphify query "PaymentsModule Payment model quest participant activation" --graph "graphify-out\graph.json" --budget 4000

py -m graphify query "coach payments athlete payments frontend routes app web app" --graph "graphify-out\graph.json" --budget 4000

py -m graphify query "CoachQuest publish gate plannedSessionCount quest sessions" --graph "graphify-out\graph.json" --budget 4000

## If query results are too generic

If Graphify returns generic nodes like Status, Rule, Decision, or template files, retry with more specific concepts or file names.

Prefer specific terms such as:

- PaymentsModule
- payments.service.ts
- CoachQuestsModule
- AthleteQuestsPage
- Frontend Routes Map
- Payment Frontend Route Plan
- BR-Coach-Dashboard-Gating
- ADR-Payments-Backend-Status

## Reading raw files

Only read raw files after Graphify identifies likely relevant files/nodes.

## After code changes

After modifying source code, run:

py -m graphify update "."

This keeps the AST graph current without Gemini/API cost.

For semantic documentation updates, the user may manually run:

py -m graphify extract "." --backend gemini --out "."

## Do not

- Do not commit graphify-out/.
- Do not treat Graphify output as final truth without checking source files when implementing code.
- Do not run expensive semantic extraction unless the user asks.
