---
name: motion-audit
description: Checks every animation in the codebase against the motion token system — durations on-scale, easings from the token curves, and prefers-reduced-motion handled everywhere. Use this whenever the user adds or edits animation code, asks to "check my motion", "audit the animations", "are my durations consistent", mentions motion tokens or easing curves, or is about to ship a page with motion on it. Also run it as part of any pre-launch or pre-commit check on a site where motion is the point. Reach for it proactively after writing GSAP, Motion, Rive, Lottie, or CSS transition code — a token system that isn't enforced stops being a system within a few weeks.
---

# Motion Audit

A motion token system decays fast. Someone types `duration: 0.35` because it felt right in the moment, someone else adds an `ease-in-out`, and within a month the "system" is five values plus fourteen exceptions. Nobody notices, because each individual choice was reasonable.

This catches the drift while it's still one line.

## Run it

```bash
node .claude/skills/motion-audit/scripts/audit-motion.mjs          # human-readable
node .claude/skills/motion-audit/scripts/audit-motion.mjs --json   # for CI
```

Exit `0` clean, `1` violations, `2` misconfigured. Zero dependencies, so it works before `npm install`.

First run needs `motion.tokens.json` at the project root:

```bash
cp .claude/skills/motion-audit/assets/motion.tokens.json .
```

## What it checks

**Durations are on-scale.** Any `transition`/`animation` duration in CSS, or a `duration:` in GSAP or Motion, must match a step in `tokens.durations`. Seconds and milliseconds are both normalised before comparison, so `0.26` and `260ms` are treated as the same value. Violations report the nearest legitimate token, which is almost always the intended one.

**Easings come from the token curves.** Raw `cubic-bezier()` values that aren't in `tokens.easings` are flagged, as are the CSS keywords (`ease`, `ease-in-out`, `linear`). Keywords matter more than they look: they're rarely what the token curves encode, and `linear` in particular is the tell that nobody chose a curve at all.

**Reduced motion is handled.** Any file that starts motion — GSAP, ScrollTrigger, Motion, Rive, Lenis, dotLottie, `@keyframes` — needs a `prefers-reduced-motion` path. One global guard in a stylesheet satisfies the whole app, so this stays quiet when the project is set up properly.

## Reading the results

**Off-scale durations** are usually one of three things: a value typed before the token file existed, a third-party snippet pasted in, or a genuine gap in the scale. The first two are edits. The third is a real signal — if you keep reaching for 320ms and the scale has 260 and 400, that's worth a conversation about the scale rather than a workaround.

**Keyword easings** are almost always paste-ins.

**Missing reduced-motion guards** are the finding that matters most, for two reasons. Some people get genuinely ill from vestibular motion triggers, and it's 30% of the Awwwards usability score. The goal is a *designed* reduced state — motion replaced by an instant, deliberate static composition — not motion switched off leaving a broken layout. Turning animation off and shipping whatever remains is the common failure and it usually looks worse than either alternative.

## Keeping it useful

Fix violations rather than widening the token set. A scale that grows every time it's inconvenient stops constraining anything, which was the whole point.

The intent layer in `motion.tokens.json` is what makes this a system rather than a list of numbers. Components should reference an intent — *this is feedback*, *this is a dismissal* — not a raw step. Intent survives a retune; `260ms` scattered across forty files does not. When reviewing animation code, check that the intent chosen actually matches what the interaction means, because the script can only see the number.

Wire it into `package.json` once the project exists:

```json
{ "scripts": { "audit:motion": "node .claude/skills/motion-audit/scripts/audit-motion.mjs" } }
```
