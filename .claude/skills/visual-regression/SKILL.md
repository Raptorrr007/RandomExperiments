---
name: visual-regression
description: Catches silent motion breakage by screenshotting animated pages at deterministic scroll and timeline positions and diffing against committed baselines. Use this whenever the user asks about visual regression, screenshot tests, "did I break the animation", wants to refactor motion code safely, upgrades GSAP/Motion/Rive/Lenis, or is about to ship changes to a page with scroll choreography on it. Also reach for it when animation broke without anyone noticing, or before a launch on a motion-led site — motion failures are invisible to type checkers and unit tests.
---

# Visual Regression for Motion

Animation breaks silently. A GSAP upgrade changes a default, a CSS refactor drops a transform, a ScrollTrigger start value shifts by 40px — and nothing fails. No type error, no console warning. You find out when someone scrolls past a section that used to move and now doesn't, which on a motion portfolio is the one bug you can't afford.

Unit tests can't see it. Type checking can't see it. This can.

## The hard part: making time deterministic

You can't naively screenshot-diff an animation. The frame you catch depends on when the screenshot fired, so every run differs, and within a week the suite is noise that everyone ignores.

The setup handles it four ways:

**Frozen clock.** `Date.now()` and `performance.now()` are pinned before any page script runs. Anything driving motion off wall-clock time stops moving.

**Seeded randomness.** `Math.random` is replaced with a deterministic LCG. Particle fields and randomised stagger are otherwise a guaranteed source of false diffs.

**Scroll-position sampling.** The suite scrolls to fixed fractions of the page — 0%, 25%, 50%, 75%, 100% — and screenshots each. This is the axis that matters most for scroll-choreographed sites: it catches ScrollTrigger, pinning, scrub, and parallax, and it needs no cooperation from the app. Lenis is stopped first, since interpolated scroll means `scrollTo()` lands somewhere slightly different each time.

**Timeline seeking.** If GSAP is on `window`, the global timeline is paused and seeked to fixed absolute times, layered on top of each scroll stop. This catches entrance choreography that isn't scroll-driven.

## Run it

```bash
cp .claude/skills/visual-regression/scripts/*.mjs tests/visual/     # one-time
npm run build && npm start &

npx playwright test -c tests/visual/playwright.config.mjs                    # check
npx playwright test -c tests/visual/playwright.config.mjs --update-snapshots # accept new baselines
```

Chromium only, deliberately. Cross-engine visual diffing produces sub-pixel font and compositing differences that read as failures and aren't — you end up loosening the tolerance until the suite stops catching anything real. One engine, tight tolerance, real signal.

**Baseline against a production build.** Dev-mode markup and timing differ enough to make the baselines useless.

## Configure

`visual-regression.config.json` at the project root:

```json
{
  "routes": ["/", "/work/payment-success", "/work/motion-tokens"],
  "scrollStops": [0, 0.25, 0.5, 0.75, 1],
  "timeStops": [0.5, 1.5],
  "settleMs": 250,
  "mask": [".live-clock", "[data-testid='ai-response']"],
  "maxDiffPixelRatio": 0.01
}
```

`mask` is for things that are *genuinely* non-deterministic — streamed AI output, live counters, embedded third-party content. Resist masking anything else. A masked region is a region the suite has stopped watching, and it's tempting to mask a flaky area instead of fixing why it's flaky.

To seek GSAP timelines, expose it once at app init:

```ts
if (process.env.NODE_ENV !== "production") {
  window.gsap = gsap;
  window.ScrollTrigger = ScrollTrigger;
}
```

Without it, the `timeStops` tests skip rather than fail — scroll sampling still runs and still catches most breakage.

## The reduced-motion snapshot

Every route also gets a screenshot under `prefers-reduced-motion: reduce`. This is the highest-value test in the suite and the easiest one to omit.

The reduced state is a design deliverable, not an absence of one — motion replaced by a deliberate static composition. Almost nobody browses their own site with reduced motion on, so regressions there are completely invisible, and they land on exactly the people least able to tolerate them. A snapshot makes it visible in the diff.

## Reading failures

Playwright writes an HTML report with a three-up expected / actual / diff view:

```bash
npx playwright show-report tests/visual/.report
```

Triage in this order:

1. **Is it a real regression?** Fix the code, not the baseline.
2. **Is it an intended change?** Re-baseline with `--update-snapshots` and review the new PNGs in the diff — that's the review surface.
3. **Is it flaky?** Fix the determinism. Raise `settleMs` if Rive or Lottie need a beat to reach a stable frame, or mask a genuinely non-deterministic region. Don't raise `maxDiffPixelRatio` — the tolerance is the thing doing the work.

Retries are set to `0` on purpose. A retry that passes means the snapshot isn't deterministic yet, and a suite that retries into green is a suite that has stopped testing.

## Commit the baselines

They live in `tests/visual/__snapshots__/` and belong in git. That's the point — the PNG diff in a pull request is where a motion change becomes reviewable by a human, which is otherwise the one kind of change nobody can review from a code diff.
