#!/usr/bin/env node
/**
 * motion-audit — validate every animation in the codebase against the motion
 * token system.
 *
 * A motion token system that isn't enforced decays into decoration within a
 * few weeks: someone types `duration: 0.35` because it felt right, and the
 * scale quietly stops being a scale. This catches that.
 *
 * Zero dependencies — runs before `npm install`.
 *
 *   node .claude/skills/motion-audit/scripts/audit-motion.mjs [--json] [--quiet]
 *
 * Exit 0 = clean, 1 = violations found, 2 = misconfigured.
 */

import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, extname } from "node:path";

const ROOT = process.cwd();
const ARGS = new Set(process.argv.slice(2));
const AS_JSON = ARGS.has("--json");
const QUIET = ARGS.has("--quiet");

const SCAN_DIRS = ["app", "src", "components", "styles", "lib"];
const SCAN_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".css", ".scss", ".mdx"]);
const SKIP_DIRS = new Set([
  "node_modules", ".next", ".git", "dist", "build", "out",
  "coverage", ".vercel", "public", "__snapshots__",
]);

// ── Tokens ──────────────────────────────────────────────────────────────────

const TOKENS_PATH = join(ROOT, "motion.tokens.json");
if (!existsSync(TOKENS_PATH)) {
  console.error(
    `motion-audit: no motion.tokens.json at project root.\n` +
    `Copy the starter from .claude/skills/motion-audit/assets/motion.tokens.json`
  );
  process.exit(2);
}

let tokens;
try {
  tokens = JSON.parse(readFileSync(TOKENS_PATH, "utf8"));
} catch (err) {
  console.error(`motion-audit: motion.tokens.json is not valid JSON — ${err.message}`);
  process.exit(2);
}

const DURATIONS_MS = Object.values(tokens.durations ?? {});
const DURATION_NAMES = Object.keys(tokens.durations ?? {});
const EASINGS = Object.values(tokens.easings ?? {}).map(normalizeEasing);
const EASING_NAMES = Object.keys(tokens.easings ?? {});

if (!DURATIONS_MS.length || !EASINGS.length) {
  console.error("motion-audit: motion.tokens.json needs both `durations` and `easings`.");
  process.exit(2);
}

// 0 and infinite are always fine — they're absence-of-motion, not a scale step.
const ALLOWED_MS = new Set([0, ...DURATIONS_MS]);

function normalizeEasing(s) {
  return String(s).replace(/\s+/g, "").toLowerCase();
}

/** Durations appear as `300ms`, `0.3s` (CSS) or bare `0.3` / `300` (GSAP, Motion). */
function toMs(raw, unit) {
  const n = Number.parseFloat(raw);
  if (Number.isNaN(n)) return null;
  if (unit === "ms") return n;
  if (unit === "s") return n * 1000;
  // Bare number in JS: GSAP and Motion both take seconds. A value >= 20 is
  // almost certainly someone typing ms by mistake — flag it as-is so the
  // message is honest about the ambiguity.
  return n < 20 ? n * 1000 : n;
}

// ── Rules ───────────────────────────────────────────────────────────────────

// Escape hatches, declared in motion.tokens.json under `allow`. `none`/`linear`
// is genuinely correct for scroll-scrubbed timelines — the motion is driven by
// scroll position, so any curve on top of it double-eases.
const ALLOW_EASE = new Set((tokens.allow?.easings ?? []).map(normalizeEasing));
const ALLOW_MS = new Set(tokens.allow?.durations ?? []);

// CSS timing syntax turns up in .css files, JSX inline styles, styled-components
// template literals, and Tailwind arbitrary values alike — so this is scanned
// everywhere rather than gated on file extension. That gate was the original
// hole: `style={{ transition: "opacity 250ms ..." }}` sailed straight past.
const CSS_TIMING_DECL = /(?:transition|animation)(?:-duration|-timing-function)?\s*:\s*([^;{}`\n]+)/gi;
const KEYWORDS = /\b(linear|ease-in-out|ease-in|ease-out|ease)\b/gi;
const NUMERIC_TIME = /(?<![\w.-])(\d*\.?\d+)(ms|s)\b/gi;

const RULES = [
  {
    id: "duration-css",
    // Walks each transition/animation declaration and checks every time value
    // inside it — shorthand, longhand, comma-separated multi-property, all of it.
    re: CSS_TIMING_DECL,
    check: (m) => {
      const value = m[1];
      if (/var\(|\$\{/.test(value)) return null; // already tokenised
      const bad = [];
      for (const t of value.matchAll(NUMERIC_TIME)) {
        const ms = toMs(t[1], t[2]);
        if (ms !== null && !ALLOWED_MS.has(ms) && !ALLOW_MS.has(ms)) {
          bad.push(durationMsg(ms, `${t[1]}${t[2]}`));
        }
      }
      return bad.length ? bad.join(" ") : null;
    },
  },
  {
    id: "easing-css",
    re: CSS_TIMING_DECL,
    check: (m) => {
      const value = m[1];
      if (/var\(|\$\{/.test(value)) return null;
      const bad = [];
      for (const b of value.matchAll(/cubic-bezier\(\s*[\d.\-\s,]+\)/gi)) {
        const norm = normalizeEasing(b[0]);
        if (!EASINGS.includes(norm) && !ALLOW_EASE.has(norm)) {
          bad.push(`Easing ${b[0]} is not a token.`);
        }
      }
      for (const k of value.matchAll(KEYWORDS)) {
        if (!ALLOW_EASE.has(normalizeEasing(k[1]))) {
          bad.push(`Keyword easing \`${k[1]}\` bypasses the token curves.`);
        }
      }
      return bad.length ? `${bad.join(" ")} Use one of: ${EASING_NAMES.join(", ")}.` : null;
    },
  },
  {
    id: "duration-js",
    // GSAP / Motion object syntax: duration: 0.26
    re: /\bduration\s*:\s*(\d*\.?\d+)\b/gi,
    applies: (f) => /\.(ts|tsx|js|jsx|mdx)$/.test(f),
    check: (m) => {
      const ms = toMs(m[1], null);
      return ALLOWED_MS.has(ms) || ALLOW_MS.has(ms) ? null : durationMsg(ms, m[1]);
    },
  },
  {
    id: "easing-js",
    // GSAP `ease: "power2.out"` / Motion `ease: [0.2, 0, 0, 1]` / `easing:`
    re: /\b(?:ease|easing)\s*:\s*(?:"([^"]+)"|'([^']+)'|`([^`]+)`|(\[[^\]]+\]))/gi,
    applies: (f) => /\.(ts|tsx|js|jsx|mdx)$/.test(f),
    check: (m) => {
      const raw = m[1] ?? m[2] ?? m[3] ?? m[4];
      const norm = normalizeEasing(raw);
      if (ALLOW_EASE.has(norm) || EASING_NAMES.map(normalizeEasing).includes(norm)) return null;
      // A bezier array is a cubic-bezier by another name — compare numerically.
      if (m[4]) {
        const nums = raw.match(/-?\d*\.?\d+/g)?.join(",");
        const asBezier = normalizeEasing(`cubic-bezier(${nums})`);
        if (EASINGS.includes(asBezier)) return null;
      }
      return (
        `Easing \`${raw}\` is not a token. Use a token curve (${EASING_NAMES.join(", ")}), ` +
        `or add it to \`allow.easings\` in motion.tokens.json with a reason.`
      );
    },
  },
];

function durationMsg(ms, literal) {
  const nearest = DURATION_NAMES
    .map((n) => ({ n, ms: tokens.durations[n], d: Math.abs(tokens.durations[n] - ms) }))
    .sort((a, b) => a.d - b.d)[0];
  return (
    `Duration \`${literal}\` (~${Math.round(ms)}ms) is off-scale. ` +
    `Nearest token: ${nearest.n} (${nearest.ms}ms).`
  );
}

// Anything that starts motion. Used for the reduced-motion sweep.
const MOTION_SIGNAL =
  /\b(gsap|ScrollTrigger|useRive|useStateMachineInput|motion\.[a-z]|useAnimate|animate\(|@keyframes|Lenis|dotlottie|DotLottie)\b/;
const REDUCED_MOTION_GUARD =
  /prefers-reduced-motion|useReducedMotion|shouldReduceMotion|matchMedia\(\s*["'`]\(prefers-reduced-motion/;

// ── Walk ────────────────────────────────────────────────────────────────────

function* walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry) || entry.startsWith(".")) continue;
    const full = join(dir, entry);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) yield* walk(full);
    else if (SCAN_EXT.has(extname(entry))) yield full;
  }
}

const files = [];
for (const d of SCAN_DIRS) {
  const abs = join(ROOT, d);
  if (existsSync(abs)) files.push(...walk(abs));
}

// A single global guard in a stylesheet covers the whole app, so don't nag
// every component when one exists.
const hasGlobalGuard = files.some(
  (f) => /\.(css|scss)$/.test(f) && REDUCED_MOTION_GUARD.test(readFileSync(f, "utf8"))
);

// ── Scan ────────────────────────────────────────────────────────────────────

const violations = [];
const missingGuards = [];

for (const file of files) {
  const rel = relative(ROOT, file);
  const src = readFileSync(file, "utf8");
  const lines = src.split("\n");

  for (const rule of RULES) {
    if (rule.applies && !rule.applies(rel)) continue;
    rule.re.lastIndex = 0; // shared /g regexes are stateful across files
    for (const m of src.matchAll(rule.re)) {
      const message = rule.check(m);
      if (!message) continue;
      const line = src.slice(0, m.index).split("\n").length;
      violations.push({
        file: rel,
        line,
        rule: rule.id,
        message,
        snippet: (lines[line - 1] ?? "").trim().slice(0, 120),
      });
    }
  }

  if (!hasGlobalGuard && MOTION_SIGNAL.test(src) && !REDUCED_MOTION_GUARD.test(src)) {
    missingGuards.push(rel);
  }
}

// ── Report ──────────────────────────────────────────────────────────────────

const result = {
  scanned: files.length,
  violations,
  missingReducedMotion: missingGuards,
  hasGlobalReducedMotionGuard: hasGlobalGuard,
  pass: violations.length === 0 && missingGuards.length === 0,
};

if (AS_JSON) {
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.pass ? 0 : 1);
}

if (result.pass) {
  if (!QUIET) {
    console.log(`motion-audit: clean — ${files.length} files on-scale.`);
    if (!hasGlobalGuard) {
      console.log("  note: no global prefers-reduced-motion guard found, but every animated file handles it locally.");
    }
  }
  process.exit(0);
}

console.log(`\nmotion-audit — ${files.length} files scanned\n`);

if (violations.length) {
  console.log(`Off-token values (${violations.length}):\n`);
  const byFile = new Map();
  for (const v of violations) {
    if (!byFile.has(v.file)) byFile.set(v.file, []);
    byFile.get(v.file).push(v);
  }
  for (const [file, vs] of byFile) {
    console.log(`  ${file}`);
    vs.sort((a, b) => a.line - b.line); // rules run in sequence, so line order needs restoring
    for (const v of vs) {
      console.log(`    ${v.line}: ${v.message}`);
      if (v.snippet) console.log(`        ${v.snippet}`);
    }
    console.log("");
  }
}

if (missingGuards.length) {
  console.log(`Animate without a prefers-reduced-motion guard (${missingGuards.length}):\n`);
  for (const f of missingGuards) console.log(`  ${f}`);
  console.log(
    `\n  Either handle it per-file, or add one global guard in a stylesheet.` +
    `\n  Reduced motion should degrade to a *designed* static state, not to nothing —` +
    `\n  and it's 30% of the Awwwards usability score.\n`
  );
}

process.exit(1);
