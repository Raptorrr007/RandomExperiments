// @ts-check
/**
 * motion-snapshot — visual regression for animated pages.
 *
 * You can't naively screenshot-diff an animation: the frame you catch depends
 * on when the screenshot fired, so every run differs and the suite is noise.
 * The fix is to make time deterministic, then sample at fixed points.
 *
 * Two sampling axes, because scroll-choreographed sites need both:
 *   • scroll  — scroll to fixed fractions of the page (catches ScrollTrigger,
 *               pinning, scrub, parallax) with no app cooperation needed
 *   • time    — pause GSAP's global timeline and seek to fixed seconds
 *
 * Run via the sibling playwright.config.mjs — see SKILL.md.
 */

import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const CONFIG_PATH = join(process.cwd(), "visual-regression.config.json");

const DEFAULTS = {
  routes: ["/"],
  /** Fractions of total scrollable height to sample. */
  scrollStops: [0, 0.25, 0.5, 0.75, 1],
  /** Seconds to seek GSAP's global timeline to, on top of each scroll stop. */
  timeStops: [],
  /** Extra ms to settle after each seek. Raise if Rive/Lottie need a beat. */
  settleMs: 250,
  /** CSS selectors to mask — anything genuinely non-deterministic. */
  mask: [],
  /** Per-pixel tolerance. Keep tight; loosen only with a reason. */
  maxDiffPixelRatio: 0.01,
};

const config = existsSync(CONFIG_PATH)
  ? { ...DEFAULTS, ...JSON.parse(readFileSync(CONFIG_PATH, "utf8")) }
  : DEFAULTS;

/**
 * Runs before any page script. Makes the page's sense of time deterministic
 * so animation lands in the same place on every run.
 */
const freezeTime = () => {
  // Deterministic RNG — particle fields and randomised stagger are otherwise
  // a guaranteed source of false diffs.
  let seed = 0x2f6e2b1;
  Math.random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  // Freeze the clock. Anything driving motion off wall-clock time stops moving;
  // rAF-driven libraries are seeked explicitly below instead.
  const t0 = 1700000000000;
  const RealDate = Date;
  // @ts-ignore
  Date = class extends RealDate {
    constructor(...args) {
      // @ts-ignore
      super(...(args.length ? args : [t0]));
    }
    static now() {
      return t0;
    }
  };
  performance.now = () => 0;

  // Kill the smooth-scroll layer. Lenis interpolates scroll position, which
  // means scrollTo() lands somewhere different depending on timing.
  window.addEventListener("load", () => {
    // @ts-ignore
    window.__lenis?.stop?.();
    document.documentElement.style.scrollBehavior = "auto";
  });
};

/** Pause GSAP and seek to an absolute time on the global timeline. */
const seekGsap = (seconds) => {
  // @ts-ignore
  const gsap = window.gsap;
  if (!gsap) return false;
  gsap.globalTimeline.pause();
  gsap.globalTimeline.time(seconds, true);
  // @ts-ignore
  window.ScrollTrigger?.update?.();
  return true;
};

/** Scroll to a fraction of the document and let scroll-driven motion settle. */
const scrollToFraction = (fraction) => {
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  window.scrollTo({ top: Math.round(max * fraction), behavior: "auto" });
  // @ts-ignore — scrub timelines won't advance until ScrollTrigger recomputes
  window.ScrollTrigger?.update?.();
};

for (const route of config.routes) {
  const label = route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "-");

  test.describe(`motion · ${label}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(freezeTime);
      await page.goto(route, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      // Force every lazy image to resolve — a half-loaded image is a false diff.
      await page.evaluate(async () => {
        const imgs = Array.from(document.images);
        imgs.forEach((i) => {
          i.loading = "eager";
        });
        await Promise.all(
          imgs.filter((i) => !i.complete).map((i) => new Promise((r) => {
            i.addEventListener("load", r, { once: true });
            i.addEventListener("error", r, { once: true });
          }))
        );
      });
    });

    for (const fraction of config.scrollStops) {
      const pct = Math.round(fraction * 100);

      test(`scroll ${pct}%`, async ({ page }) => {
        await page.evaluate(scrollToFraction, fraction);
        await page.waitForTimeout(config.settleMs);

        await expect(page).toHaveScreenshot(`${label}-scroll-${pct}.png`, {
          fullPage: false,
          animations: "disabled", // finishes CSS animations/transitions
          mask: config.mask.map((s) => page.locator(s)),
          maxDiffPixelRatio: config.maxDiffPixelRatio,
        });
      });

      for (const seconds of config.timeStops) {
        test(`scroll ${pct}% · t=${seconds}s`, async ({ page }) => {
          await page.evaluate(scrollToFraction, fraction);
          const seeked = await page.evaluate(seekGsap, seconds);
          test.skip(!seeked, "GSAP not exposed on window — see SKILL.md");
          await page.waitForTimeout(config.settleMs);

          await expect(page).toHaveScreenshot(`${label}-scroll-${pct}-t${seconds}.png`, {
            animations: "disabled",
            mask: config.mask.map((s) => page.locator(s)),
            maxDiffPixelRatio: config.maxDiffPixelRatio,
          });
        });
      }
    }

    test("reduced motion", async ({ page }) => {
      // The reduced state is a design deliverable, not an absence — regressions
      // here are invisible in normal browsing and land on the people least able
      // to tolerate them.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(config.settleMs);

      await expect(page).toHaveScreenshot(`${label}-reduced-motion.png`, {
        animations: "disabled",
        mask: config.mask.map((s) => page.locator(s)),
        maxDiffPixelRatio: config.maxDiffPixelRatio,
      });
    });
  });
}
