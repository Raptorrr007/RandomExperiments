#!/usr/bin/env node
/**
 * perf-gate — Lighthouse + bundle budget gate.
 *
 * A motion portfolio that takes five seconds to appear has already lost the
 * argument, so the budget is enforced rather than admired. Throttled to a
 * mid-tier Android on 4G, which is what the audience is actually holding.
 *
 *   node .claude/skills/perf/scripts/perf-gate.mjs <url> [--desktop] [--json]
 *
 * Exit 0 = within budget, 1 = breach, 2 = could not run.
 */

import { readFileSync, existsSync, mkdtempSync, rmSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";

const ROOT = process.cwd();
const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const url = args.find((a) => !a.startsWith("--")) ?? "http://localhost:3000";
const AS_JSON = flags.has("--json");
const DESKTOP = flags.has("--desktop");

// ── Budget ──────────────────────────────────────────────────────────────────

const DEFAULT_BUDGET = {
  scores: { performance: 95, accessibility: 100, "best-practices": 95, seo: 95 },
  metrics: {
    "largest-contentful-paint": 2000,
    "cumulative-layout-shift": 0.1,
    "total-blocking-time": 200,
    "first-contentful-paint": 1500,
    interactive: 3500,
  },
  bundleKb: { firstLoadJs: 250 },
};

const budgetPath = join(ROOT, "perf.budget.json");
const budget = existsSync(budgetPath)
  ? deepMerge(DEFAULT_BUDGET, JSON.parse(readFileSync(budgetPath, "utf8")))
  : DEFAULT_BUDGET;

function deepMerge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    out[k] = v && typeof v === "object" && !Array.isArray(v) ? deepMerge(a[k] ?? {}, v) : v;
  }
  return out;
}

// ── Chrome ──────────────────────────────────────────────────────────────────

function findChrome() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const candidates = [
    "/opt/pw-browsers/chromium",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  for (const c of candidates) if (existsSync(c)) return c;
  // Playwright keeps versioned dirs — take the first chrome-like binary found.
  const pw = process.env.PLAYWRIGHT_BROWSERS_PATH ?? "/opt/pw-browsers";
  if (existsSync(pw)) {
    for (const d of readdirSync(pw)) {
      for (const rel of ["chrome-linux/chrome", "chrome-linux/headless_shell"]) {
        const p = join(pw, d, rel);
        if (existsSync(p)) return p;
      }
    }
  }
  return null;
}

const chrome = findChrome();
if (!chrome) {
  console.error(
    "perf-gate: no Chrome/Chromium found. Set CHROME_PATH to a Chrome binary."
  );
  process.exit(2);
}

// ── Run Lighthouse ──────────────────────────────────────────────────────────

const outDir = mkdtempSync(join(tmpdir(), "perf-gate-"));
const outFile = join(outDir, "lh.json");

const lhArgs = [
  "--yes", "lighthouse@latest", url,
  "--output=json",
  `--output-path=${outFile}`,
  "--quiet",
  `--chrome-flags=--headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage`,
  DESKTOP ? "--preset=desktop" : "--form-factor=mobile",
  "--only-categories=performance,accessibility,best-practices,seo",
];

if (!AS_JSON) {
  console.log(`perf-gate: auditing ${url} (${DESKTOP ? "desktop" : "mobile / 4G"})…`);
}

try {
  execFileSync("npx", lhArgs, {
    stdio: AS_JSON ? "ignore" : "inherit",
    env: { ...process.env, CHROME_PATH: chrome },
    timeout: 180_000,
  });
} catch (err) {
  console.error(
    `perf-gate: Lighthouse failed. Is the server running at ${url}?\n${err.message}`
  );
  rmSync(outDir, { recursive: true, force: true });
  process.exit(2);
}

let lh;
try {
  lh = JSON.parse(readFileSync(outFile, "utf8"));
} finally {
  rmSync(outDir, { recursive: true, force: true });
}

// ── Evaluate ────────────────────────────────────────────────────────────────

const findings = [];

for (const [cat, min] of Object.entries(budget.scores)) {
  const got = Math.round((lh.categories?.[cat]?.score ?? 0) * 100);
  findings.push({
    kind: "score", name: cat, got, budget: min,
    pass: got >= min, unit: "",
  });
}

for (const [audit, max] of Object.entries(budget.metrics)) {
  const raw = lh.audits?.[audit]?.numericValue;
  if (raw == null) continue;
  const isCls = audit === "cumulative-layout-shift";
  const got = isCls ? Number(raw.toFixed(3)) : Math.round(raw);
  findings.push({
    kind: "metric", name: audit, got, budget: max,
    pass: got <= max, unit: isCls ? "" : "ms",
  });
}

// First-load JS from the Next build manifest, when one exists.
const nextDir = join(ROOT, ".next");
if (existsSync(nextDir) && budget.bundleKb?.firstLoadJs) {
  const chunkDir = join(nextDir, "static", "chunks");
  if (existsSync(chunkDir)) {
    let bytes = 0;
    const walk = (d) => {
      for (const e of readdirSync(d)) {
        const p = join(d, e);
        const st = statSync(p);
        if (st.isDirectory()) walk(p);
        else if (e.endsWith(".js") && !e.includes("polyfill")) bytes += st.size;
      }
    };
    walk(chunkDir);
    const kb = Math.round(bytes / 1024);
    findings.push({
      kind: "bundle", name: "static chunks (uncompressed)", got: kb,
      budget: budget.bundleKb.firstLoadJs, pass: kb <= budget.bundleKb.firstLoadJs,
      unit: "KB",
    });
  }
}

const failed = findings.filter((f) => !f.pass);
const result = { url, formFactor: DESKTOP ? "desktop" : "mobile", findings, pass: failed.length === 0 };

// ── Report ──────────────────────────────────────────────────────────────────

if (AS_JSON) {
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.pass ? 0 : 1);
}

const pad = (s, n) => String(s).padEnd(n);
console.log(`\n  ${pad("check", 34)}${pad("actual", 12)}budget`);
console.log(`  ${"─".repeat(56)}`);
for (const f of findings) {
  const mark = f.pass ? "✓" : "✗";
  const cmp = f.kind === "score" ? "≥" : "≤";
  console.log(
    `  ${mark} ${pad(f.name, 32)}${pad(`${f.got}${f.unit}`, 12)}${cmp} ${f.budget}${f.unit}`
  );
}

if (result.pass) {
  console.log(`\n  Within budget.\n`);
  process.exit(0);
}

console.log(`\n  ${failed.length} breach${failed.length === 1 ? "" : "es"}.\n`);
if (failed.some((f) => f.name === "largest-contentful-paint")) {
  console.log("  LCP: check the hero. Preload the LCP image, and make sure no Rive/Lottie/WebGL");
  console.log("  below the fold is loading eagerly and competing for bandwidth.\n");
}
if (failed.some((f) => f.name === "accessibility")) {
  console.log("  Accessibility is 100 or it's a breach — it's 30% of the Awwwards usability score");
  console.log("  and the cheapest points on the board.\n");
}
process.exit(1);
