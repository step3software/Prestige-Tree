# TIER01 preparation findings

## Milestone-10 choice slice (2026-12-04)

The owner's new request authorizes the choice itself at `b598c414251be07219d0b6eacd17e7bb4ccf2acf`, independently of the unresolved caravan/Festival mechanics below. Add one saved `civ.tierThreeChoice` (`""`, `money` or `freeTime`), offer both buttons only after earned milestone 10, reveal the selected node and reject further selection. Keep the selection through lower-tier resets and spending. Older saves receive an unchosen opportunity; hidden balances/flags never select a branch. Validate detached candidate visibility and reject malformed choices without replacing live/durable saves. This slice does not renew opportunities or implement higher prestige.

Exact implementation owners: `js/civilization.js`, `js/components.js`, `js/layers/resources.js`, `index.html`, `civ.css`; verification owners: `tests/rules/milestone-ten-choice.test.cjs`, affected existing rule/browser tests and `tests/browser/milestone-ten-choice.spec.cjs`; documentation owners: `README.md`, `docs/civilization.md`, `docs/developer-guide.md`, and the existing `TIER01` plan/preparation/evidence files. Reuse the node/command/help patterns. Place the compact choice controls above the Organization prestige panel, with the one-per-run consequence visible. At 1280×844 and 390×844, require both choices in the initial viewport with no horizontal overflow; verify keyboard selection, stale/repeated rejection, reload, historical saves and lower resets. Focused regressions, legal milestone reachability, build/static checks, full rules and Chromium journeys verify this slice. Full TIER01 remains incomplete.

Status: incomplete; D2 lower-layer reset depth is resolved; same-tier details and D3–D5 remain open. This is a source assessment, not a
validated executable handoff. The owner's current request authorizes the full
development cycle on PR #30; no further stage permission is needed after the
gameplay decisions and artifact validation are complete.

## Source and stack

- Delivery PR: [#30](https://github.com/step3software/Prestige-Tree/pull/30),
  branch `docs/trade-time-plan`, final target `main`.
- Published source: `main@4dee768dd216040bc267ad9988d3e3378ad0c3ad`.
- Requested latest development parent: [#31](https://github.com/step3software/Prestige-Tree/pull/31),
  `codex/keyboard-focus-fix@2b83f5685f4d6ff3e73928a7171d2195534e94a1`.
- Reconciled candidate: `fd78c02c02c0dfcae90f5ccfdfbc114a71360d3c`;
  contains both parents and the original plan head `261991a` without rewriting
  their history. The isolated integration worktree uses `codex/trade-time-cycle`;
  publication fast-forwards the existing PR branch. No replacement PR is needed.
- Current Orcha main: `586790248887386372f7d1562de25c13df8be9f5`.
  Catalog documents were verified through `standards_resolver.workflow_context`.
  Revisions and document hashes are retained in [the evidence](TIER01.evidence.json).

The published manifest now selects `main`, following merged PR #32. The earlier
plan's `master` discrepancy is resolved. PRs #20 and #28 remain independent
unmerged proposals; their gameplay/layout changes are not part of this stack.

## Decisions that block an executable handoff

The [plan](TIER01.md#decisions-still-needed) owns the remaining decisions. The
owner answered the lower-layer reset question on 2026-12-01: new prestiges
initially reset everything below, explicitly including Craft/Organization
amounts, upgrades and milestones.

For D2, clear every lower-layer upgrade, milestone, equipment/hut, paid job and
assignment as well as held Craft/Organization. Reset their `best` and `total`
statistics too: `organizationProgress()` uses `best`, while `councilAvailable()`
uses `total`. Keeping either would immediately restore supposedly erased rewards.
Both new prestiges begin a fresh lower-layer run in which milestone 10 must be
earned again. Founding Population/stores/housing use valid current defaults.
The previous recommendation to preserve lower-layer knowledge/milestones/huts
is superseded; add no initial higher-tier retention exception.

For D3–D5, the proposed mechanics are Food-provisioned trip crews, separate
Money-funded prestige, selected-Time Festivals with diminishing returns, and
fresh-run challenge clocks including offline advancement. Exact prices, supply
families/caps, reward tables, Festival minimum/curve, season order/deadlines and
retry rules must be written into the plan before implementation. Permission to
tune those numbers through playable section tests was requested, not assumed.

D2 still needs same-tier active caravan handling, remaining same-branch currency
and cross-branch Time/bonus/challenge survival. Lower-layer paid construction
unconditionally clears on either new prestige; it is no longer an open choice.
Existing hidden Money/Time balances must not fabricate unlocks or rewards.

## Verified owners and candidate file scope

The following table identifies candidate owners from the inspected session,
economy, controls, save boundary and balance entry points. Complete affected-file
review remains part of preparation. Each operation is conditional on a resolved
plan and a later validated `TIER01.preparation.json` with its exact hash. These
findings do not authorize changes outside that eventual contract.

| Exact path | Candidate change and retained invariant | Planned verification |
| --- | --- | --- |
| `js/civilization.js` | Extend `defaults`, `occupiedWorkers`, `step`, commands, previews, growth and detached validation. Save branch opportunity separately from Organization rewards; new prestiges clear all lower-layer history, upgrades and work. Keep one shared labor ledger and one simulation clock; ordinary jobs retain their snapshots until an explicitly destructive reset. | Both higher resets clear points/best/total, materials, Council, milestones, equipment and protected hut work; lower reset behavior and cancel/failure remain correct; chunk/reload parity. |
| `js/layers/resources.js` | Use the existing `money` and `freeTime` records; name the Money node Trade. Retain the single Food update owner. | Registration/defaults and locked/unlocked node checks. |
| `js/mod.js` | Advance save version only with truthful new defaults and explicit current-model validation. Retain source-selected dev migration policy and storage identity. | Old-current codec input, current malformed state, round trip and retry. |
| `js/components.js` | Add branch, Merchant, purchase, funding, Festival and challenge commands using existing guarded effects and confirmation. UI selections must not spend or own duplicate persistent state. | Keyboard actions; cancellation and stale/denied command behavior. |
| `index.html` | Reuse resource panels, range controls, cost/action rows and reset previews. Show current versus pending supplies and actual consequences before commitment. | Desktop/narrow task journeys and first-action geometry; no hidden essential costs. |
| `civ.css` | Extend existing layout only where new panels require it; retain inherited focus rings and recognizable controls. Reserve transient feedback space. | Matched bounds before/during/after warnings; no horizontal overflow. |
| `scripts/balance/sections.cjs` | Add first-choice, first-prestige, next-choice and second-branch checkpoints for each order. | Unselected/unfinished state cannot count as completion. |
| `scripts/balance/policy.cjs` | Play both orders with legal commands and retained active/regular decision cadence. | Action counts prove real dispatch/purchase/prestige and next choice. |
| `scripts/balance/rough.cjs` | Bound advancement at caravan/challenge/reset boundaries. Preserve one-second internal integration. | Matched fixed/rough section coverage and justified observation drift. |
| `tests/rules/balance-simulation.test.cjs` | Extend section, legal-prefix and calibration evidence without arbitrary progress grants. | Both fresh-game branch orders; stop reason must be expected completion. |
| `tests/rules/opening-economy.test.cjs` | Preserve locked opening behavior while allowing explicit earned tier entry. | No automatic discovery or hidden-currency production before a choice. |
| `tests/rules/stack-buyables.test.cjs` | Extend temporary cap and lower/higher reset distinctions once supply families are resolved. | Exact cap boundaries, material predecessors, ordinary paid snapshots, and complete higher-tier equipment/hut/work loss despite lower-tier protection. |
| `README.md` | Update the player entry and feature route when the game actually changes. | Links and claims agree with the candidate. |
| `docs/civilization.md` | Record resolved formulas and the complete four-reset matrix in the existing owner. | Requirement-to-rule comparison; retained lower-tier contracts remain explicit. |
| `docs/developer-guide.md` | Trace one Trade and one Time command from view to rules, saves and focused tests. | RC-01/08 discoverability exercise. |
| `docs/balance-testing.md` | Document the new section evidence and its limitations. | Actual measured outcomes, source/fixture identity, no synthetic enjoyment claim. |

Candidate new files are `tests/rules/trade.test.cjs`,
`tests/rules/festival.test.cjs`, `tests/rules/tier01-saves.test.cjs` and
`tests/browser/trade-time.spec.cjs`. Reuse `tests/support/game-runtime.cjs` and
the existing browser/server infrastructure. The normal codec already hydrates
missing defaults; no codec/storage/runtime rewrite is established as necessary.
`js/layers/manifest.js` already registers both IDs and needs no new layer.

## Criterion-to-outcome verification plan

| Criteria | Observable journey and material failure/recovery | Exact planned check |
| --- | --- | --- |
| AC01 | Choose once at milestone 10, reload/spend/recross without another choice, then earn the next opportunity and choose the other. | `trade.test.cjs`, `festival.test.cjs`, `trade-time.spec.cjs` |
| AC02 | Dispatch provisioned 1–5 Merchant caravan; busy/poor/overstaffed starts spend nothing; return releases actual crew and pays once. | `trade.test.cjs`, `tier01-saves.test.cjs` |
| AC03 | Move purchase control without payment; explicit affordable purchase changes pending supplies only. | `trade.test.cjs`, `trade-time.spec.cjs` |
| AC04–06 | Preview/cancel/confirm funding; activate supplies once, replace previous manifest, retain Trade high-water milestones; clear all lower-layer inventory, upgrades, milestones and paid work only on successful higher prestige. | `trade.test.cjs`, `stack-buyables.test.cjs`, `tier01-saves.test.cjs` |
| AC07 | Unlock Time, allocate/free each worker type and observe only genuinely free labor contributing. | `festival.test.cjs`, `tier01-saves.test.cjs` |
| AC08–09 | Preview/cancel/confirm Festival, observe growth with supply/housing limits; deadline below/equal/above, retries and idempotent rewards. | `festival.test.cjs`, `trade-time.spec.cjs` |
| AC10–11 | All four resets, cross-branch clocks/benefits, reload/offline, malformed import and storage denial preserve the resolved rules and atomic recovery. | `tier01-saves.test.cjs`, existing `civ-saves.test.cjs`, `trade-time.spec.cjs` |
| AC12 | Legal fresh Trade-first and Time-first campaigns reach first prestige, next milestone 10 and the other branch. | `balance-simulation.test.cjs`; active/regular fixed/rough reports |
| AC13 | Node → action → result at 1280×800 and 390×844; keyboard/touch, costs, disabled reasons and stationary feedback. | `trade-time.spec.cjs`; matched rendered screenshots/bounds |
| AC14 | Full candidate plus retained economy/session/save checks pass; canonical navigation matches behavior. | `npm test`, focused balance reports, complete diff review |

All Trade/Time checks in this table are **planned, not run**. Each new visible row
must be justified by a decision, current state or material consequence that cannot
fit an existing row. Optional formulas belong in attached hover/focus/tap help.
Desktop first useful action should need no scroll; narrow should need at most one
viewport of intentional scrolling. Existing whole-screen clutter must also be
reviewed; no native zoom or actual-user acceptance is implied.

## Continuation

The 2026-12-04 owner correction removes the general equipment auto-builder independently of TIER01 implementation. Manual equipment purchases, finite Food/hut orders and milestone-10 hut retention remain. The first milestone-10 selection is implemented by the separately scoped choice slice above. Higher-tier resets, opportunity renewal and outstanding D2–D5 rules remain unfinished. The correction and verification are recorded in `TIER01.evidence.json`.

Record actual D2–D5 answers and their provenance in the existing plan; author and
validate the reset/pricing/challenge tables. Then validate the plan, create and
validate the exact-file JSON handoff pinned to the reconciled source and plan
hash, implement, run focused checks and `npm test`, review and fix in scope, and
push each coherent commit to the existing PR branch. Recheck remote heads and
writer protection on resumption. Leave PR #30 unmerged and undeployed.
