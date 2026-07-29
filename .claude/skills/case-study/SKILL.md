---
name: case-study
description: Interviews the user about a project and writes a portfolio case study that survives a hiring manager's scrutiny — problem, constraint, exploration, decision, shipped, measured. Use this whenever the user wants to write up a project, says "add a case study", "write up the X project", "I need to document this work", "help me turn this into a portfolio piece", or starts describing a project they shipped and wants it on their site. Also use it when scaffolding a new case study file in a portfolio repo. Reach for this instead of free-writing a project page — the interview is the point, because the sections people skip unprompted are exactly the ones that decide interviews.
---

# Write a Case Study

Most case studies fail the same way: they document **what shipped** and skip **why it shipped that way**. Final-state screenshots prove someone can execute. Only the reasoning proves they can decide — and deciding is what senior roles hire for.

So this skill is an interview first and a template second. Handing someone a blank structure doesn't help, because the hard sections are precisely the ones they'll fill with vague filler if left alone.

## The six beats

| Beat | The question it answers | Why reviewers care |
|---|---|---|
| **Problem** | What was broken, for whom, and how did you know? | Separates real problems from redesign-for-its-own-sake |
| **Constraint** | What couldn't you change? | Design without constraints is decoration. This is the single strongest seniority signal in the whole document. |
| **Exploration** | What else did you try? | Shows range, and that the shipped answer was chosen rather than stumbled into |
| **Decision** | What did you pick, and what did it cost? | Every real decision has a tradeoff. Naming yours is what makes it credible. |
| **Shipped** | What actually went live, and what did you own? | Distinguishes contribution from team output |
| **Measured** | What changed, by how much, against what baseline? | The number that ends the conversation |

**Constraint** and **Exploration** are the two people always skip, and the two that most reliably separate a senior portfolio from a mid one. Don't let them stay empty. If the user waves at them, ask again with a sharper question.

## Run the interview

Work from whatever already exists — screenshots, Figma files, Slack threads, PRDs, the shipped app, an existing draft. Extract everything you can before asking, so the user only fills genuine gaps. Nothing burns goodwill faster than asking someone what their own project was about.

Ask in small batches, not as a 20-question form. Prioritise the beats that are empty.

**Questions that actually get useful answers:**

- Not *"what were the constraints?"* but **"what did you want to change and couldn't?"**
- Not *"what did you explore?"* but **"what did you try that didn't ship, and why did it get killed?"**
- Not *"what was the impact?"* but **"what number moved, and what was it before?"**
- Not *"what was your role?"* but **"what would not have happened if you weren't on this project?"**

When the user gives you an outcome, always ask for the mechanism: *"the cross-sell rate went up 17% — what specifically in the design caused that?"* The mechanism is the interesting part and it's usually one structural decision the user considers too obvious to mention.

## Structural rules for the write-up

**Lead with the outcome, not the process.** Reviewers decide whether to keep reading in about ten seconds. Open with scale and result — `3.5M+ users · 17% cross-sell uplift · 75% preference (n=51)` — then tell the story. Chronological narrative that saves the payoff for the end loses the reader before the payoff.

**One screen, one reason.** Every image needs a sentence saying what to look at and why it's there. An unannotated screenshot is decoration. If you can't write the sentence, cut the image.

**Before/afters must be comparable.** If the two sides show different states, different data, or different flows, a reviewer reads it as apples-to-oranges and stops trusting the argument. Match them, or explicitly annotate why they differ.

**Redraw evidence, don't paste it.** Slack polls, dashboards, and analytics screenshots are strong evidence and weak artifacts. The instinct to include them is right; pasting the raw screenshot with avatars and UI chrome undercuts it. Redraw as a designed result: *"75% of power users preferred the new flow (n=51)."*

**Tags must differentiate.** If every project on the site carries the same label, the label carries no information. Tag by what was owned and at what scale: `Flow redesign · A/B tested · 3.5M users`, not `Product Design` on all six.

**Name the tradeoff.** A decision with no cost reads as marketing. "We removed the transaction breakdown to make room for the offer carousel — power users lost at-a-glance spend context, which we accepted because only 4% expanded that section" is credible in a way that "we simplified the screen" never is.

## Handling missing metrics

Not every project has a number, and inventing one is disqualifying. In descending order of strength:

1. A measured outcome with a baseline — *"37% CTR, against a 12% platform average"*
2. A measured outcome without a baseline — *"37% CTR"*
3. Validation evidence — *"75% preference in an A/B test, n=51"*
4. Scale of what shipped — *"live across 10+ products, 3.5M users"*
5. Qualitative evidence — a specific quote from a user or a stakeholder

Reach for the highest tier available and stop there. If the honest answer is tier 4, use tier 4 and don't dress it up. And flag to the user which tier they landed on — sometimes the number exists and nobody pulled it, and one Amplitude query fixes the whole page.

## Producing the file

Copy `assets/case-study.mdx` and fill it in. Keep placeholders visible as `TODO:` markers rather than deleting them — a visible gap gets filled, a deleted section is forgotten.

Before handing it back, run the draft against the **case-study-audit** skill. Auditing your own draft with the reviewer's eye catches the buried story and the empty constraint section while it's still cheap to fix.

## Confidentiality

Ask once, early, whether anything is under NDA — it changes what can be shown and it's expensive to discover halfway through.

If restricted: anonymise data, rebuild flows in a neutral visual language, express sensitive figures as ratios, never show unreleased work.

If unrestricted: **spend it.** Name the product, show the real UI unblurred, publish the real numbers, keep the real validation artifacts. Most people competing for the same role are writing "metrics withheld under NDA" — an unrestricted case study is a genuine competitive advantage and it costs nothing to use.
