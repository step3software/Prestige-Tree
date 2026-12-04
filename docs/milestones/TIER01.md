# TIER01 — Trade and Time prestige runs

**Status:** Planning draft; full development cycle requested. D2 lower-layer reset depth is owner-resolved; same-tier details and D3–D5 remain open. No lifecycle enrollment or stage advancement is claimed.
**Repository:** `step3software/Prestige-Tree`.
**Owner origin:** This conversation: the planning request, the separate Money/Time prestige clarification, and the latest correction that milestone 10 offers both branches with another choice on the next milestone 10.
**Initial planning source:** Published `main`, `062f11814f6c7d6fe36721a1a73782f7e4019480`, observed 2026-11-30. Orcha registry, project AGENTS and README selected `main`; the manifest still named `master` at that revision. The current development source is recorded below.
**Companions:** [Structured plan](TIER01.plan.json), [source and standards evidence](TIER01.evidence.json).

The current owner request is “Full development cycle on PR #30. Stack it off the
latest branch.” The existing PR now includes published `main@4dee768` and the
latest open development branch, keyboard-focus PR #31 at `2b83f56`. The manifest
source discrepancy above was resolved by merged PR #32. See the
[preparation findings](TIER01.preparation.md) for the reconciled source, candidate
files, verification map and two consolidated questions covering D2–D5. Full-cycle
authorization is present; the unanswered gameplay decisions block implementation.

The latest owner direction resolves lower-layer reset depth: “New prestiges
initially reset everything in the layers below. Craft/Organization amounts as
well as upgrades and milestones.” This supersedes the earlier recommendation to
retain lower-layer knowledge, milestones and equipment on the new prestiges.

## Objective

Extend the settlement beyond Craft and Organization with two alternative tier-three starts. Trade earns Money through caravans and purchases supplies for the next Money run. Time accumulates automatically from unoccupied workers and funds a Festival for the next Time run. Their own prestige actions activate their respective temporary benefits. Permanent milestones make subsequent runs stronger.

The player reaches Organization milestone 10, which offers both Trade and Time, and chooses which to pursue first. On reaching milestone 10 again in the next applicable run, they can choose the other. The player must be able to distinguish current effects, preparations for the next run and permanent progression.

## Confirmed direction

| Topic | Owner direction |
| --- | --- |
| Tier entry | Organization milestone 10 offers both Money/Trade and Time. Choose which to pursue first; the next milestone-10 opportunity allows choosing the other. There is no increased-price second unlock. |
| Trade identity | The resource is Money; its node is Trade. Caravans return Money during play. |
| Merchants | Provide the requested 1–5 Merchant staffing control. Merchants share settlement workers. Exact dispatch/staffing behavior remains a proposal below. |
| Money spending | Spend Money now on supplies for the next Money run. Buyable-cap increases and worker-speed improvements are initial supply families. |
| Money prestige | **Fund expedition** activates the purchased next-run supplies and replaces the previous Money run's supplies. |
| Trade progression | Permanent expedition milestones use the highest amount funded into one expedition and unlock features/upgrades. |
| Time production | Time is the only resource in this branch. Once its node is unlocked, unoccupied workers automatically accumulate Time. No separately stored Leisure or Interest resource. |
| Time prestige | **Hold festival** spends accumulated Time, activates the next Festival bonus and replaces the previous Festival bonus. The initial effect is Population growth speed. |
| Initial higher-tier reset | Both new prestiges reset every lower layer, including Craft/Organization amounts, upgrades and milestones. Lower-layer equipment, retained huts and unfinished work also reset; there are initially no lower-layer retention exceptions. |
| Time progression | Faster-Festival challenges permanently improve the Festival bonus. Begin with seasons, then Month, Week, Day, Hour, Minute and Second. |
| Later possibility | Luxury rations are a possible future addition, outside the initial implementation. |

The owner's corrections supersede the increased-price second-unlock design and the earlier assistant suggestion that Craft or Organization prestige activates these bonuses. Fund expedition and Hold festival are prestige actions; sending an ordinary income caravan does not implicitly perform either action. Food-consumption-generated Interest belongs to the superseded design.

## Proposed playable rules

These recommendations make the design concrete enough to prepare. They remain proposals where listed as open decisions; no prices, multipliers or challenge lengths have been owner-approved.

### Milestone 10 and branch choice

Owner correction (2026-12-04): remove the general equipment auto-builder and its toggle. Keep manual purchases and finite Food/hut orders. The subsequent owner request implements the first milestone-10 choice now: a saved one-per-run selection reveals Trade or Time and survives lower prestiges/reload. Higher-tier prestige and opportunity renewal remain planned with the unresolved run rules.

Offer both branches at milestone 10 and let the player choose which to pursue in that opportunity. The next applicable run's milestone 10 offers the choice again, including the other branch. Save the current opportunity, its selection and progression history. Do not charge a premium to choose the other branch or allow both selections from the same opportunity. Old settlements already at milestone 10 receive an unchosen opportunity, never a silently selected branch. Existing lower-tier order and hut-retention rules continue on Craft/Organization resets; they do not protect lower layers from a new higher-tier prestige.

Spending, save/reload or recrossing a held-balance threshold within the same run cannot create another choice. Either new prestige resets Organization progress and starts a new lower-layer run; milestone 10 must be earned again. Clear held, best and total Organization so old peak rewards and the lifetime Council gate cannot immediately reactivate. Historical same-run choice records cannot masquerade as another opportunity. No second-unlock price or delay target is needed.

### Trade, caravans and expedition funding

Start with one active income caravan, a visible cargo/provision cost, a fixed trip snapshot and a deterministic Money return. The Merchant control selects 1–5 actual workers. Recommend permitting an off state when no caravan is active; retain the requested active 1–5 range. Do not multiply this limit through Council without a separate design decision.

Recommended starter dispatch model: reserve the selected Merchants for the trip, debit provisions once on launch, and release the crew on return. Lock the active crew snapshot; changing the setting affects the next launch. No workers or provisions means no launch and no charge. Departure/return, shortages, recall and any recall loss need the same truthful preview and shared labor checks as existing actions. Cargo type and the relationship between normal caravans and the funded prestige expedition remain open (D3).

Money returned by caravans is immediately spendable. Supply sliders select purchase quantities/levels, show the total price and require an explicit purchase. Sliding alone spends nothing. A purchase adds to the pending Money-run supply manifest; it has no current-run effect. Initial families are extra purchase slots for named buyable families and worker speed. Proposed later families are carrying capacity, starting reserves and repeat-order capacity; they are optional, not required for the first slice.

**Fund expedition** previews funding, Money spent, outgoing supplies, incoming supplies, milestone progress and reset effects. On successful prestige, the old active supply manifest expires and the paid pending manifest becomes active exactly once. Rejected or cancelled prestige changes nothing. Permanent expedition milestones never disappear when Money is spent. Define the funding unit and payment explicitly before implementation: preferably Money actually committed to this prestige, with no counting of cancelled previews, lifetime sums or the same supply purchase twice (D3).

### Time, Festivals and faster challenges

After unlock, integrate Time from genuinely unoccupied workers through the existing economy update. The starter relationship is `Time gain = unoccupied workers × configured rate × elapsed game time`; the unit/rate are tuning proposals. All existing crews, builders, tenders, cooks, overseers, Council and new Merchants must be counted once before deriving unoccupied workers. Time generation never reserves a second crew and stops when no workers are free.

**Hold festival** spends Time and performs Time prestige. Its preview shows Time spent, old/new growth bonus, any challenge reward and the full reset. It replaces the active Festival bonus rather than adding a permanent growth multiplier every click. The initial bonus improves growth speed while keeping Food/Water eligibility, housing limits and shortages meaningful. Specify whether bonus strength scales with Time spent or uses a fixed threshold before implementation (D4).

Use a sequence of shorter Festival deadlines for the first challenge version. Do not add weather, seasonal production penalties or another season currency. Successful challenges permanently strengthen the Festival bonus. Store completion once per challenge; repeat success must not multiply a one-time reward. Failed targets retain earlier completions and permit another attempt.

Recommended timing model: a fresh Time-prestige run has a saved elapsed-game-time clock; a challenge selected before that run starts measures from its beginning to the next qualifying Festival. First unlock needs an equivalent clean starting rule. Time carried from an earlier run must not bypass the deadline. The calendar labels are progression names until concrete game-time thresholds are authored, not a requirement to wait real months. Define the season order, minimum qualifying Festival, exact deadline boundary, repeat/retry rules and offline treatment in D5. Minute and Second targets need dedicated precision tests because the current economy integrates whole seconds with a saved subsecond remainder.

### Separate prestige lifetimes

The two new prestiges are distinct from Craft and Organization. Only the matching new prestige activates/replaces its branch's prepared bonus. Do not consume pending Trade purchases on Craft/Organization prestige or activate a Festival bonus by caravan return.

The owner explicitly selected a full initial reset of every layer below Trade/Time. These are Food, Water, Shelter, Craft and Organization, together with Population and their shared settlement state. Reset their balances/statistics, discoveries, purchased upgrades/material knowledge, earned milestones, equipment, huts, projects, trips, queues, staffing and automation. Fire and its staffing reset too. Reuse valid founding defaults: 5 Population, 10 Food, 10 Water and 8 housing; Craft and Organization start at zero with no learned upgrades or milestones. This is an authorized gameplay reset, not a save migration or a reset of other settlement slots/settings.

No initial higher-tier exception preserves Timber frames huts, milestone-10 hut work, equipment or paid lower-layer construction. Their loss must appear in the same preview used by the command; rejected/cancelled prestige loses nothing. Active snapshots remain stable during ordinary work and the existing lower-tier retention rules still govern Craft/Organization prestige. Do not invent future milestone rewards that soften the new reset.

| Lower-layer state | Craft/Organization prestige | Fund expedition / Hold festival initially |
| --- | --- | --- |
| Population, Food/Water, growth, shortages, Fire and staffing | Existing reset contract | Founding defaults; lower assignments and work cleared |
| Held Craft/Organization | Existing gain/spending rules | Zero |
| Craft/Organization best/total, milestone unlocks and discoveries | Existing retained history | Founding defaults; Council and every Organization reward must be re-earned |
| Material knowledge and purchased lower-layer upgrades | Retained under existing rules | Cleared |
| Equipment, huts and paid construction | Existing exact milestone/Timber frames retention | Cleared; no initial retention exception |
| Lower trips, repeats and automation | Existing snapshot/retention rules | Cleared with no deferred payout or refund |

Trade and Time occupy the same tier. The instruction about lower layers does not
settle their own remaining currency, cross-branch bonus/currency survival, active
caravan contracts or challenge clocks. D2 remains open only for those details;
the previous full lower-layer preservation recommendation is rejected.

## Delivery sequence

These are implementation slices of TIER01, not separately enrolled milestones. Every shipped slice includes its rules, saves, UI, documentation and focused balance coverage.

1. **Resolve run contracts.** Settle D2–D5, produce exact Money/Time/Craft/Organization reset tables and author the initial prices/rewards/deadlines. Include the repeatable milestone-10 choice in the reset contract. Refresh current source, open PRs and exact-file preparation before any implementation.
2. **Add branch entry and bonus lifetimes.** Implement the milestone-10 choice and its next-run opportunity, canonical active/pending bonuses and previews. Prove one selection per opportunity, bonus replacement once, cancellation/no-op behavior and save/reload independently of balancing.
3. **Complete Trade end to end.** Merchant control, real caravan dispatch/return, Money purchasing sliders, Fund expedition prestige and highest-funded milestones. Prove the purchase → pending → prestige → active → next matching prestige expiry journey.
4. **Complete Time end to end.** Automatic unoccupied-worker Time, Hold festival prestige, growth effect and the season-to-Second challenge sequence. Prove zero/partial/free staffing, deadline boundaries, challenge persistence and repeated Time runs.
5. **Exercise both routes and tune.** Reach milestone 10 legally from a fresh game, play Trade-first and Time-first through their first prestige, then reach the next milestone 10 and choose the other branch. Exercise both branches' retained progression under D2. Calibrate each new section rather than extrapolating the opening. Publish implementation evidence in an unmerged PR only after separately authorized implementation.

## Architecture and integration

| Concern | Existing owner to extend during preparation |
| --- | --- |
| Economy, commands, labor, prestige, growth, effects and validation | `js/civilization.js`, `createCivilizationRules`; reuse `occupiedWorkers`, `step`, `prestigePreview`, `prestige`, project/action snapshots and growth guards |
| Layer/node identity | `js/layers/manifest.js`, `js/layers/resources.js`; display Trade while keeping Money as its resource |
| Time balance | Existing `player.freeTime` record; `player.time` remains the runtime timestamp |
| UI and staffing/purchase controls | `index.html`, `js/components.js`, existing shared range control, `civ.css` where required |
| Detached defaults, validation and atomic recovery | `js/civilization.js`, `js/save-codec.js`, `js/saves.js`, `js/save-storage.js`; one current save model |
| Time and offline semantics | `js/game-runtime.js`, `js/game-session.js`, registered Food update; no parallel browser timer for production or challenges |
| Balance reachability and calibration | `scripts/balance/sections.cjs`, `policy.cjs`, `rough.cjs`, `tests/rules/balance-simulation.test.cjs` |

Keep canonical balances, assignments, unlock choice, active caravan contract, highest funded amount, pending/active supplies, Festival benefit and completed challenges in session-owned data. Derive prices, availability and UI summaries from their owning definitions. Save the run/challenge clock needed for deterministic resumption; do not store an independently maintained UI copy.

This is not an exact-file implementation handoff. Preparation must reconcile validator assumptions about three-copy equipment caps, later-resource visibility and existing equipment/hut retention. Use the current dev migration policy: defaults for new fields and removal of retired content without compensation; no invented historical Trade/Time rewards. Existing later-resource balances require an explicit treatment because those records already exist while hidden. Malformed current state and failed loads preserve original live/durable data. Prod requires its own explicit tested preservation rules; do not switch policy here.

## Interface and player journeys

Reuse the node panel, native button treatments, range control, existing status row and prestige preview. Keep current balance/rate, staffing or cargo, price/affordability, current bonus and incoming bonus visible at their decision points. Put optional formula explanations in attached hover/focus/tap help. No permanent paragraph per mechanic. Merchant indicators may reuse the shared 1–5 control; a literal native slider versus that existing treatment is a routine preparation choice if its active values remain 1–5.

Proposed rendered checks: 1280×800 desktop and 390×844 narrow. At desktop, the first useful action for each selected node should be visible without scrolling; at narrow width, keep it after at most one viewport of intentional scrolling with no nested scroll trap. Record actual header/first-action geometry and text-row rationale during implementation. Temporary success, rejection or shortage feedback must not displace controls.

Journeys cover both milestone-10 choices, one selection per opportunity and choosing the other at the next milestone 10; no available workers; caravan in flight; unaffordable supply purchase; pending versus active effects; prestige preview/cancel/confirm; empty Time; Festival deadline success/failure; save/reload/offline; and storage failure. Verify keyboard/touch access, visible disabled reasons, recoverable failure, desktop/narrow layouts and recognizable grouping. These are proposed checks, not claimed usability results.

## Acceptance criteria

- **TIER01-AC01:** Milestone 10 offers both Trade and Time, with one saved selection per opportunity. Either new prestige fully resets the lower layers, including Craft/Organization balances, upgrades, milestones and historical counters; milestone 10 must be earned again to choose the other without an increased unlock price. Reload, spending or recrossing the threshold within the same run cannot duplicate the opportunity. Existing lower-tier order and hut-retention rules remain for Craft/Organization resets only.
- **TIER01-AC02:** Trade exposes Money and a 1–5 Merchant control. Legal caravans reserve actual workers, pay the resolved provision cost once and return the contracted Money once. Busy, locked, unaffordable and overstaffed starts mutate nothing; return/reload/offline do not duplicate income.
- **TIER01-AC03:** Money supply sliders show quantity, total price and next-run effect. Only confirmed affordable purchases spend Money; they alter pending supplies without improving the current run.
- **TIER01-AC04:** Fund expedition is Money prestige. It rotates only the matching supply lifecycle: old active supplies expire and paid pending supplies activate once. Its preview and command share the resolved D2 reset contract; cancel/failure preserves current state.
- **TIER01-AC05:** The highest successfully funded single expedition controls permanent Trade milestones. Spending, smaller expeditions and reload cannot reduce it; rejected/cancelled funding never advances it. Each initial milestone unlock has an observable implemented feature or upgrade.
- **TIER01-AC06:** Extra buyable slots and worker-speed supplies have measurable effects only during their Money-run lifetime. Ordinary active work is not retroactively repriced. Both new prestiges explicitly clear all lower-layer equipment, huts and paid work, even if lower-tier retention would protect them; preview and confirmation disclose this and cancel/failure loses nothing. Saves and commands agree on valid counts.
- **TIER01-AC07:** Only unlocked Time accumulates from actual unoccupied labor. Assigned workers contribute zero; reassignment and crew return change the rate without double counting. There is one Time balance and no separate Leisure or Interest balance.
- **TIER01-AC08:** Hold festival is Time prestige, spends the resolved Time amount and replaces its own Festival benefit once. The initial effect increases Population growth speed without bypassing housing/supply eligibility. Craft/Organization prestige never activates a pending Festival benefit.
- **TIER01-AC09:** The initial challenge sequence contains seasons followed by Month, Week, Day, Hour, Minute and Second. Each has an explicit game-time deadline, qualifying Festival rule and permanent improvement. Completion is idempotent; failure/retry and exact deadline behavior follow D5.
- **TIER01-AC10:** Both branches, their prestige boundaries, challenge clocks and active/pending effects obey the resolved D2 matrix through lower-tier prestige, cross-branch prestige, reload and offline advancement. Pending purchases cannot be spent or activated twice.
- **TIER01-AC11:** Current and newly extended saves use one validated model. Missing new fields acquire truthful defaults without fabricated choice/rewards; malformed balances, assignments, manifests or clock state fail atomically. Existing settlement slots and original `ptr` saves remain isolated.
- **TIER01-AC12:** Both Trade-first and Time-first routes legally reach their first new prestige, then reach the next milestone 10 and choose the other branch. Active/regular section policies exercise the new commands, include stalls/stop reasons and compare rough/fixed timing through each affected transition. No arbitrary grant proves fresh-game reachability.
- **TIER01-AC13:** Rendered journeys prove labels, costs, pending/current distinction, keyboard/touch use, stable feedback and useful first-action placement at the proposed viewports. Existing Food/Water/Craft/Organization, Council, material, retention and recovery checks remain valid.
- **TIER01-AC14:** An implementation candidate passes focused new rules/save/browser/balance checks, repository-required `npm test`, and updated canonical design/developer navigation. Evidence names exact source/candidate, commands, results and unverified claims. Planning checks cannot satisfy implementation acceptance.

## Decisions still needed

Recommendations below do not prevent delivery of this draft. They prevent claiming a resolved implementation plan for the affected mechanics. Exact tuning is to be proposed with section evidence before implementation, not invented as an owner-approved target.

| ID | Decision and alternatives | Recommended starting point |
| --- | --- | --- |
| D2 (remaining) | Full lower-layer reset is owner-resolved above. What remains of each new prestige's own currency, the other same-tier branch's currency/bonus, active caravans and challenge clocks? | Separate matching bonus lifetimes and preserve the other same-tier branch's progression, with explicit crew/clock rules. This recommendation does not preserve any lower-layer progress. |
| D3 | What funds a prestige expedition, how is highest funding measured, and how does it relate to income caravans? Are Merchants staffed continuously or reserved per trip? | Income caravans use Food provisions and trip crews; Fund expedition is a distinct Money-funded prestige with a Money-denominated high-water mark. Do not count supplies twice. |
| D4 | Is a Festival fixed-cost/fixed-benefit or does Time spent scale its growth benefit? Can the player fund more than one preparation before prestige? | One Hold festival action spends a selected affordable Time amount and immediately prestiges; diminishing returns determine the new run's growth bonus. No pending Festival stockpile. |
| D5 | Which seasons/deadlines, clock origin, minimum Festival, retry and offline rules define the faster challenges? Does unspent Time survive Time prestige? | Select a target for a fresh Time run, count simulated elapsed time including offline progression, require newly earned Time, reset the challenge clock at Time prestige, and reward each target once. Set concrete thresholds from playable section runs. |

## Verification, dependencies and limits

Use focused new rule cases for tier choice, caravan snapshots, Money purchases/prestige, Time accounting/Festival and challenge boundaries. Extend the existing save suite with current defaults, pending/active manifests, in-flight return, idempotent milestones, independent settlements and rejection recovery. Add real Chromium journeys using the repository's existing test structure. Integrate balance coverage with each new content slice and run the normal final package/static/rules/browser checks; no application tests are required merely to validate this docs-only draft.

The hard technical baseline is the published session/economy/save/control/balance architecture at the source above, already present. Open PR 28 (`codex/fire-burnout`, head `9d34f8260a856b658c2d62b8d56363c608b7625c`) proposes Fire/Cooking/settlement changes; PR 20 (`codex/compact-gameplay-ui`, head `888cea6205fd28374415bb31d436ad0d291cbfb2`) proposes UI changes. Both target `main`. They are soft integration dependencies and review material, not adopted contracts. Refresh their outcomes before preparation and preserve their writers. No cross-repository implementation dependency is required.

Exclude Education/Culture unlocks, a replacement survival economy, Interest, separate Leisure, weather simulation, luxury rations, new paid services, orchestration activation, native milestone enrollment, permission changes, merging and deployment. The two named new prestige actions are required; do not reduce this work to bonuses attached to the existing two prestiges.

Documentation navigation is usable through README → civilization design/developer guide. The engine index is supplemental. PR #32 resolved the manifest and historical README branch references; balance prose still mentions removed Fire buyables. This plan adds one README link and one canonical proposal rather than rewriting live gameplay documentation or reopening unrelated historical milestones.

The original task delivered docs-only planning commits and a draft PR. The current
request authorizes preparation, implementation, review and in-scope fixes on that
PR, stopping before merge or deployment. Draft structural validation remains
distinct from advancement to Planned: D1 and D2 lower-layer reset depth are resolved; D2 same-tier details and D3–D5 remain open and a
validated executable handoff is still absent. No unanswered recommendation is an
owner decision, and no model result or publication creates a native stage receipt.
