---
name: rive-types
description: Generates typed React hooks from .riv files so Rive state machine inputs are checked at compile time instead of failing silently in the browser. Use this whenever the user adds, replaces, or renames a .riv file, asks about Rive state machines, wants to wire a Rive animation into React, mentions useRive or useStateMachineInput, or hits a Rive animation that "isn't firing". Also run it after any change in the Rive editor, since renaming an input there breaks the React binding with no error anywhere. Reach for this before hand-writing a useRive call.
---

# Rive → Typed Hooks

Rive addresses state machine inputs by string:

```ts
const trigger = useStateMachineInput(rive, "State Machine 1", "onSuccess");
```

Rename that input in the Rive editor and nothing breaks. No type error, no console warning, no build failure. `useStateMachineInput` returns `null`, the trigger never fires, and you find out when someone watches an animation not happen. On a portfolio whose entire claim is state machines, that's the worst possible bug.

This generator reads the `.riv` files and emits typed hooks, so a rename becomes a compile error.

## Run it

```bash
node .claude/skills/rive-types/scripts/generate-rive-types.mjs
node .claude/skills/rive-types/scripts/generate-rive-types.mjs --in public/rive --out src/rive/generated.ts
```

Defaults: reads `public/rive/*.riv`, writes `src/rive/generated.ts`.

## Two paths, same output

**Runtime introspection (preferred).** If `@rive-app/canvas-advanced` is installed, the script loads each `.riv` headlessly and reads the real artboards, state machines, and inputs. Nothing to maintain by hand.

```bash
npm i -D @rive-app/canvas-advanced
```

**Manifest fallback.** The headless runtime is version-sensitive and doesn't always load in every Node environment. When it can't, describe the files by hand:

```bash
node .claude/skills/rive-types/scripts/generate-rive-types.mjs --manifest   # writes a pre-filled stub
```

Fill in the real names from the Rive editor and re-run. The manifest is checked into the repo, so the generator works on any machine and in CI regardless of whether the runtime loads. It exits `2` if placeholders are still present rather than emitting bindings that quietly don't match.

## What you get

For `public/rive/payment-success.riv` with a state machine `"Success"` carrying `isComplete` (Boolean), `progress` (Number), and `celebrate` (Trigger):

```ts
import { usePaymentSuccessSuccess } from "@/rive/generated";

const { RiveComponent, inputs, fire } = usePaymentSuccessSuccess();

inputs["isComplete"].value = true;   // typed as boolean
inputs["progress"].value = 0.4;      // typed as number
fire["celebrate"]();                 // typed trigger
```

Boolean and Number inputs land in `inputs` (assign to `.value`, per the Rive runtime API). Triggers land in `fire` as callables, because `.fire()` is the only thing you ever do with them and wrapping it removes a class of mistake.

## Wire it into the build

```json
{
  "scripts": {
    "rive:types": "node .claude/skills/rive-types/scripts/generate-rive-types.mjs",
    "prebuild": "npm run rive:types"
  }
}
```

Running it on `prebuild` means a `.riv` swapped without regenerating fails the build rather than shipping a dead animation. Commit `src/rive/generated.ts` — it makes renames visible in the diff, which is exactly where you want to notice them.

## Notes on Rive in production

**Bundle weight is the real cost.** `@rive-app/react-canvas` is roughly 200KB gzipped including the WASM binary. If you're not using Rive Text, Layouts, Scripting, or Audio, `@rive-app/canvas-lite` is meaningfully smaller. Either way, don't load it above the fold unless the hero genuinely needs it — the **perf** skill will flag it when it costs you LCP.

**Lazy-mount below the fold.** A Rive canvas two screens down that mounts on page load competes with the hero for bandwidth on a throttled connection. Gate it behind an `IntersectionObserver`.

**Always ship a poster and a fallback.** Rive won't render in link previews, in email, on very old devices, or under `prefers-reduced-motion`. A static poster frame is the minimum; a short video fallback is better.

**Keep artboard names stable.** They're referenced by string in the generated hooks too. Renaming an artboard is the same class of silent breakage as renaming an input — regenerate after any editor change.
