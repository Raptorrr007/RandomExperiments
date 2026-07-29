---
name: perf
description: Runs a Lighthouse and bundle-size budget gate against the site and reports every breach with a concrete cause. Use this whenever the user asks about performance, load time, Lighthouse scores, Core Web Vitals, LCP, bundle size, "is the site fast enough", "why is this slow", or is about to launch or deploy. Also run it after adding anything heavy — Rive, Lottie, WebGL, video, a font, a large image — since those are what actually break the budget on a motion-led site. Reach for this before any launch, not after.
---

# Performance Gate

On a motion-led portfolio, performance isn't a technical chore — it's the first design decision the visitor experiences. A site that takes five seconds to appear has lost the argument about craft before anything animates.

The budget is enforced against a **mid-tier Android on 4G**, because that's what a recruiter in Bengaluru is actually holding.

## Run it

```bash
npm run dev &                                                    # or `npm start` on a prod build
node .claude/skills/perf/scripts/perf-gate.mjs http://localhost:3000
node .claude/skills/perf/scripts/perf-gate.mjs https://yoursite.com --desktop
node .claude/skills/perf/scripts/perf-gate.mjs https://yoursite.com --json   # CI
```

Exit `0` within budget, `1` breach, `2` couldn't run. Chrome is auto-detected (including the Playwright Chromium at `/opt/pw-browsers`); override with `CHROME_PATH`.

**Audit the production build, not dev.** Dev-mode numbers are meaningless — no minification, no tree-shaking, HMR overhead. `npm run build && npm start` first, or point it at the Vercel preview URL.

## The budget

| Check | Budget | Why this number |
|---|---|---|
| Performance | ≥ 95 | Below this, something structural is wrong |
| **Accessibility** | **100** | 30% of the Awwwards usability score, and the cheapest points available |
| Best practices / SEO | ≥ 95 | SEO matters because links get pasted into Slack and WhatsApp |
| **LCP** | **≤ 2000ms** | The hard one on a motion site, and the one that decides bounce |
| CLS | ≤ 0.1 | Layout shift on a design portfolio is self-refuting |
| TBT | ≤ 200ms | Above this, scroll-driven motion starts to stutter |
| FCP | ≤ 1500ms | Something must be on screen before this |
| Static JS chunks | ≤ 250KB | Uncompressed; a proxy, not a precise first-load figure |

Override any of it with `perf.budget.json` at the project root — the file is deep-merged over the defaults, so specify only what you're changing. Raise a budget only with a reason you'd defend out loud; a budget that moves whenever it's inconvenient isn't a budget.

## When LCP breaches

Nearly always the hero, and nearly always one of four things:

**Eager loading below the fold.** A Rive canvas or Lottie two screens down that mounts on page load competes with the hero for bandwidth on a throttled connection. Lazy-mount everything past the first viewport with an `IntersectionObserver`.

**The Rive WASM binary.** The runtime is ~200KB gzipped including WASM. If the hero doesn't need Rive Text, Layouts, Scripting, or Audio, `@rive-app/canvas-lite` is meaningfully smaller. If nothing above the fold needs Rive at all, don't load it above the fold.

**An unpreloaded LCP image.** Whatever the largest above-fold element is, preload it and give it explicit dimensions.

**Fonts.** `font-display: swap`, subset aggressively, self-host, preload only the one weight the hero actually uses.

## When accessibility breaches

Treat 100 as the floor rather than a target. On a motion site the recurring causes are contrast on text over imagery or video, missing focus states on custom interactive elements, canvas and Rive embeds with no accessible name or text alternative, and animation that ignores `prefers-reduced-motion` — which the **motion-audit** skill catches separately and more precisely.

## Wiring it up

```json
{
  "scripts": {
    "perf": "node .claude/skills/perf/scripts/perf-gate.mjs",
    "perf:ci": "node .claude/skills/perf/scripts/perf-gate.mjs $DEPLOY_URL --json"
  }
}
```

Run it against every Vercel preview URL. Catching a regression on the preview costs one commit; catching it after launch costs the launch.
