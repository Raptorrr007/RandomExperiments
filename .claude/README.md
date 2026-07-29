# Portfolio toolkit

Six skills. Three are judgement tools that shape what goes on the site; three are
enforcement tools that stop the craft claims from quietly becoming false.

Invoke any of them by name (`/motion-audit`) or just describe the task — the
descriptions are written to trigger on natural phrasing.

## Judgement

| Skill | What it does |
|---|---|
| **case-study-audit** | Tears down a case study or portfolio and says why it isn't converting. Sorts what it sees into *craft signals* vs *hiring signals*, names which bucket is starving, and hunts for the buried story — the strongest product decision, visible on the page and completely unexplained. |
| **case-study** | Interviews you about a project, then writes it up as problem → constraint → exploration → decision → shipped → measured. The interview is the point: *constraint* and *exploration* are the sections everyone skips and the two that most reliably separate a senior portfolio from a mid one. |

Run `case-study-audit` on every draft before it ships. Auditing your own work with
the reviewer's eye is cheap; discovering the gap after launch is not.

## Enforcement

| Skill | What it does | Command |
|---|---|---|
| **motion-audit** | Every duration on-scale, every easing from the token curves, `prefers-reduced-motion` handled everywhere. Zero deps — runs before `npm install`. | `node .claude/skills/motion-audit/scripts/audit-motion.mjs` |
| **perf** | Lighthouse + bundle budget, throttled to a mid-tier Android on 4G. LCP ≤ 2000ms, a11y = 100. | `node .claude/skills/perf/scripts/perf-gate.mjs <url>` |
| **rive-types** | Reads `.riv` files, emits typed React hooks. Turns a renamed state-machine input from a silent runtime failure into a compile error. | `node .claude/skills/rive-types/scripts/generate-rive-types.mjs` |
| **visual-regression** | Screenshots animated pages at deterministic scroll and timeline positions and diffs against committed baselines. Includes a reduced-motion snapshot per route. | `npx playwright test -c tests/visual/playwright.config.mjs` |

## Setup, once the app exists

```bash
cp .claude/skills/motion-audit/assets/motion.tokens.json .   # then replace with the real Jupiter values
cp .claude/skills/visual-regression/scripts/*.mjs tests/visual/
npm i -D @rive-app/canvas-advanced @playwright/test          # advanced runtime is optional — manifest fallback exists
```

```json
{
  "scripts": {
    "audit:motion": "node .claude/skills/motion-audit/scripts/audit-motion.mjs",
    "perf": "node .claude/skills/perf/scripts/perf-gate.mjs",
    "rive:types": "node .claude/skills/rive-types/scripts/generate-rive-types.mjs",
    "vr": "playwright test -c tests/visual/playwright.config.mjs",
    "prebuild": "npm run rive:types"
  }
}
```

## Config files these expect at the project root

| File | Skill | Starter |
|---|---|---|
| `motion.tokens.json` | motion-audit | `.claude/skills/motion-audit/assets/` |
| `perf.budget.json` | perf | optional — deep-merged over defaults |
| `rive.manifest.json` | rive-types | `--manifest` writes a stub |
| `visual-regression.config.json` | visual-regression | optional — see its SKILL.md |

## Why these six

The portfolio's whole argument is that motion is a *system* and interfaces are
state machines. Three of these tools exist to keep that argument true after week
three: a token system nobody enforces becomes decoration, a Rive input renamed in
the editor breaks silently, and animation regressions are invisible to every other
kind of test. The other three exist because the biggest gap in the current
portfolio was never craft — it was evidence and reasoning.

Not installed here: the **Figma MCP** connector, for syncing design tokens into
CSS custom properties. That's a connector you add to Claude Code rather than a
file in this repo.
