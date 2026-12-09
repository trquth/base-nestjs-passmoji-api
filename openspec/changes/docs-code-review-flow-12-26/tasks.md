# Tasks

## 1. Review flow
- [ ] 1.1 `AGENTS.md`: add the "Code review" section (run, report table and columns, decide, turn into changes, severity scale, trace) after "Spec format"
- [ ] 1.2 `AGENTS.md`: in "Workflow", separate "user reviews" (after apply) from "code review" and link to the new section
- [ ] 1.3 `docs/ai-instructions.md`: add the "Reviews" rules (no edits during a review, no secrets in the report, a failing test for every bug found)

## 2. Docs
- [ ] 2.1 Docs: check `docs/README.md` and `CLAUDE.md` still point to the right files (no new file is added); `README.md` needs no change

## 3. Check
- [ ] 3.1 `openspec validate --all --strict`
- [ ] 3.2 `pnpm build && pnpm lint && pnpm test`
