---
name: case-study-audit
description: Tears down a design portfolio or a single case study and explains why it isn't converting into recruiter calls or interviews. Use this whenever the user shares a portfolio URL, pastes portfolio screenshots, asks to "review my case study", "audit my portfolio", "roast my portfolio", "why am I not getting callbacks", "is this case study good", or wants feedback on a work page before publishing it. Also use it when reviewing a case study draft in the repo before shipping, or when the user says they want to run "the same review" on another project. Reach for this even when the user only says "thoughts?" and attaches portfolio work — a vague request for feedback on a case study is exactly what this is for.
---

# Case Study Audit

Portfolio feedback is usually worthless because it's generic ("add more case studies", "strengthen your hero") or purely aesthetic ("love the type!"). Neither changes anyone's callback rate.

The audit that actually works finds the **gap between what a page proves and what a hiring decision needs**, and it anchors every finding to something specific on the actual page.

## The central diagnostic: craft signals vs. hiring signals

Almost every underperforming design portfolio is lopsided along one axis. Sort what you see into two buckets:

**Craft signals** — art direction, typography, layout restraint, visual consistency, render quality, motion polish, colour discipline.

**Hiring signals** — measured outcomes, the reasoning behind decisions, tradeoffs considered and rejected, scope and scale, what the person personally owned vs. the team, constraints they worked inside, evidence of validation.

Then say which bucket is starving. The two failure modes look completely different and need opposite prescriptions:

| Pattern | What it means | Prescription |
|---|---|---|
| Craft high, hiring low | *Beautiful and strategically empty.* Reads as a visual/production person regardless of actual seniority. Most common in motion, visual, and brand portfolios. | Don't touch the visuals. Add evidence and reasoning. |
| Hiring high, craft low | Reads as competent but unremarkable; loses on taste in a crowded shortlist. Common in UX/research portfolios. | Don't add more words. Invest in art direction. |
| Both low | Not a portfolio problem yet — a *work* problem. Say so plainly and kindly. | Get better projects before better pages. |

Naming which failure mode you're looking at is the single most useful sentence in the whole audit, because it tells the person what **not** to spend the next month on.

## Find the buried story

This is where the real value is, and it's the step people skip.

The strongest product decision in a case study is very often **visible on the page but completely unexplained.** The designer lived it, so it's obvious to them, and they never wrote it down.

How to find it: read the *artifacts* rather than the copy. Before/after comparisons, screenshot pairs, old and new flows, redlines. Diff them yourself and ask what actually changed structurally — not stylistically. Then check whether the page explains why.

A worked example of what this looks like:

> A payment-success screen's before/after showed the old version as an information-dense receipt (recipient, amount, spending category, auto-invest, rewards) and the new version as a big number plus a **cross-sell carousel**, with the informational rows deleted.
>
> That's not a visual refresh — it's a repositioning of the screen from *informational receipt* to *cross-sell surface*, and it was almost certainly the mechanism behind the "17% cross-sell uplift" claimed elsewhere on the site. The strongest product-thinking artifact on the entire portfolio was sitting fully visible and entirely unexplained.

That finding is worth more than the other ten combined, because the material already exists — it costs a paragraph, not a redesign. Hunt for it every time.

## Check the category signal

Portfolios don't just get judged, they get **sorted** — into a role category, in about ten seconds. A page can be excellent and still route someone into a job title that pays less and has fewer openings.

Count the vocabulary. Tally the nouns in section headers, project tags, the hero line, and the role descriptor. If "animation" appears four times and "flow", "system", "experiment", or "shipped" appear zero times, the page is sorting them as an animator whatever their actual scope was.

Then check the project tags specifically. Identical tags across every project convey **no information** — a repeated label is noise on every card. Tags should differentiate by what the person *owned*: `Flow redesign · A/B tested · 3.5M users` beats `Product Animation` repeated four times.

## The two-audience test

Every case study is read by two people with incompatible needs. Check both explicitly:

**The 20-second recruiter skim.** Do they learn the role, the scale, and one number without scrolling? Is there a one-click path to a CV? Most portfolios are designed only for the slow path and lose the skimmers, who are the majority.

**The hiring manager's deep read.** Can they reconstruct *why* each decision was made, what was rejected, and what the tradeoff was? Screenshots of the final state — however beautiful — don't let anyone evaluate judgment. If the page shows only what shipped, the reviewer learns the person can execute but not that they can decide.

## Ranking findings

Rank by **impact ÷ cost to fix**, not by severity. Lead with anything free and instant — a plan whose first item is "rebuild the hero" gets abandoned; a plan whose first item is "remove this badge, it takes ten minutes" gets started.

Always separate out a short **do these today** list of fixes that need no redesign: a visible free-tier platform badge, a broken or empty embed, a stale link, a mismatched tag, a missing CV link.

Watch specifically for things that are *live bugs* rather than design choices — an animation that renders as an empty box, a video that never loads, an unstyled raw screenshot. These are cheap to fix and disproportionately damaging, and people stop seeing them on their own site.

## Credit what works — specifically

Open with what's genuinely good, and be concrete about *why*. Not "nice visuals" but "the podium-and-directional-light treatment with props matched to each story is better art direction than most of the field."

This isn't diplomacy. It's load-bearing for two reasons: an all-negative teardown gets emotionally dismissed and nothing changes, and more importantly the person needs to know **what not to throw away** in the rewrite. People over-correct and delete their best asset.

## Output structure

Use this shape. It front-loads the finding that matters most rather than making the reader work through a list.

```markdown
## What's genuinely working — keep it
[3–5 specific items with reasons. Name the actual element.]

## The biggest thing I found
[The buried story, or the single highest-leverage gap. Lead with this if it's
strong enough to deserve top billing — don't bury it at position 5.]

## What's stopping the calls — ranked
**1. [Finding]** — [evidence from the page] → [why it costs them]
**2. …**

## Diagnosis
[Which bucket is starving, in two or three sentences. This is the takeaway
they'll repeat to themselves later — make it land.]

## Do these today
[Free, instant fixes. Nothing requiring a redesign.]
```

## Rules that keep this honest

**Anchor every finding to the page.** Quote the actual copy, name the actual element, cite the actual tag. "The subline is generic" is useless; "*'intentional and alive'* is boilerplate that 10,000 designers could have written — no scale, no domain, no number" is actionable. If a finding can't be anchored to something specific, it's a hypothesis, not a finding — label it as one.

**Distinguish what you can see from what you're inferring.** If working from screenshots you can't check load time, keyboard nav, or hover states. Say so rather than guessing. A confidently wrong finding costs you the credibility to land the right ones.

**Don't invent numbers.** If a metric appears in their CV but not on the page, that's a finding ("this number exists and isn't on the site"). Never assert a metric they haven't claimed.

**Revise out loud when the evidence contradicts you.** If you audited from heuristics and then got real screenshots, say which hypotheses were wrong and move on in one sentence. Credibility comes from visibly updating, not from having been right.

**Match the prescription to the failure mode.** Telling someone with excellent art direction to "improve the visual design" is worse than saying nothing — it sends them to spend a month on the one thing that was already working.
