# Agents

| Stage | Agent | Writes, in `research/<slug>/` |
|---|---|---|
| 1 | researcher | `species.json`, `sources/` |
| 2 | citation-checker | `citations/` |
| 3 | verifier (blind) | `verify/` |
| 4 | evidence-reviewer | `review.json` |
| 5 | morphologist | `images.json`, `shape.json`, `public/species/<slug>/` |
| | design-reviewer | nothing |

`node scripts/check.mjs <slug>` decides each value's status from those files. No agent does.

**Running one species.** One thread leads it: stage 1, then 2 and 3 side by side, then 4 and 5. Give the verifier only the slug and source ids, in a fresh context. If the check shows mismatches, a third reader who has seen neither answer settles them; never edit a verify file to agree.

**Sealing.** When a species is finished, run `node scripts/check.mjs --seal <slug>` once. From then on, any value edited without a new reading drops back to draft. Never seal to hide a draft.

`.claude/agents` links to `agents/`, so Claude Code finds them.
