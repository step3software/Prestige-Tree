# TIER01 — Money and Time prestige runs

**Status:** Implemented and verified candidate in PR #30 under the original full-cycle request and clarified owner decisions. The latest owner correction supersedes earlier branch-selection semantics. Native milestone acceptance, merge and deployment are not claimed.
**Repository:** `step3software/Prestige-Tree`; existing PR #30, `docs/trade-time-plan` → `main`.
**Correction source:** `712e1edc29d45449a7ba224719e39cc6e550a8d3`, reconciled from PR head `c77d5ec` and published main `5277932`. Current Orcha main is `efb03acc586c291ae57226ec7806fccfa9239fb2`.
**Companions:** [Structured plan](TIER01.plan.json), [preparation](TIER01.preparation.md), [evidence/history](TIER01.evidence.json).

## Owner decisions and scope

Milestone 10 makes Money and Time available together without selection controls. A branch stays permanently unlocked only after its own prestige; re-earn milestone 10 to access the other until its first prestige. Money comes from Food-provisioned caravans with 1–5 trip-reserved Merchants. Money buys next-Money-run equipment-slot and worker-speed supplies; Fund expedition activates pending supplies and replaces the previous active manifest. **Money funding milestones are deferred**, per the latest owner reply; there is no funding measure or extra fee.

Time accrues from genuinely unoccupied workers. Hold festival spends **all current Time**, replacing the Population-growth bonus with diminishing returns. Both tier-three prestiges preserve the other branch, clear their own remaining currency, recall caravans without payout and restart active challenge clocks. Challenges require a first Festival; starting a challenge also starts a fresh Time run. Offline time counts; qualification uses newly earned Time. Each target has increasing levels, one reward per level, and retries.

Both new prestiges initially reset **everything below**: Population/stores, Craft/Organization amounts and best/total history, all upgrades/material knowledge, milestones, equipment/huts, trips, queues, staffing, automation and paid construction. Reset to valid founding defaults: 5 Population, 10 Food, 10 Water, 8 housing, zero Craft/Organization and no learned lower-layer benefits. No Timber frames or milestone-10 exception applies. Craft/Organization retain their existing lower reset rules. Preview/cancellation and atomic save recovery remain required.

## Initial playable tuning

These are reversible engineering defaults to exercise and calibrate, not owner-approved timing targets. Time units are worker-minutes: one free worker produces one Time per game minute. The single economy update and saved subsecond remainder own all production and challenge clocks.

- Caravan: one active trip, 30 game seconds per Merchant (divided by active worker speed), 100 Food per Merchant paid on departure, 5 Money per Merchant on return. Crew/reward/duration are saved snapshots; changed staffing affects the next trip. Zero selected means off while idle. Shortage recall yields no Money/refund.
- Supplies: Equipment slots cost `10 * 2^pendingLevel` per level, at most 3 pending/active levels; each active level adds one copy to every existing equipment/housing tier. Worker speed costs `5 * 2^pendingLevel`, at most 4; active multiplier is `1 + 0.25 * level`. Quantity controls make no purchase until the explicit Buy action. Pending and active are separate canonical manifests.
- Fund expedition requires at least one paid pending supply, rotates manifests once, clears Money and lower layers; no separate funding debit or milestone counter exists.
- Festival: minimum 1 Time; spend the entire balance. Proposed multiplier is `1 + sqrt(Time / 100) * (1 + 0.1 * total completed challenge levels)`. Before challenge rewards: 25/100/400/900 Time gives 1.5/2/3/4× growth. Multiply eligible growth rate without bypassing supplies or housing.
- Targets in order: Spring 900s, Summer 600s, Autumn 450s, Winter 300s, Month 180s, Week 120s, Day 60s, Hour 30s, Minute 10s, Second 1s. Labels are progression names, not literal real-world waits. Each next target unlocks after one level in its predecessor; prior targets remain repeatable.
- Level requirement: newly earned Time at least `max(0.05, deadline / 30) * 1.5^completedLevelsForTarget`; deadline stays fixed. Each completed level increases the Festival bonus component by 10%. A challenge Festival may use the target minimum below the ordinary 1-Time threshold so the Second target can qualify on the existing one-second integrator.
- Start/retry clears Time and lower layers without awarding a Festival; retain the previous activated Festival until Hold festival replaces it. Attempts begin with zero elapsed/eligible Time. Both tier-three prestiges restart these counters; when Money preserves banked Time, that bank is not new challenge-eligible Time. A successful level ends its attempt; failed Festival can restart the same level. Equality at the deadline succeeds. Lower resets do not restart attempts.

## Canonical architecture and failure invariants

Extend the existing `createCivilizationRules` owner: defaults, shared labor, command guards, snapshots, single-second advancement, derived views, previews, reset and detached validation. Keep `player.freeTime` for the currency; `player.time` remains the runtime timestamp. Use existing layers and storage identity, no new runtime/timer or currency. Only UI quantity/disclosure state may live in the view. Derive access from milestone 10 and existing prestige counts; remove retired choice/discovery fields without inventing prestiges or historical rewards. Current malformed data rejects atomically; dev migration policy remains selected.

Apply the corrected branch-access semantics; retain manual equipment purchases (auto-buy stays removed), finite orders, Fire/Cooking/current Organization prices, all unaffected save recovery and original attribution. On Population loss, release Merchant crews before they overcommit shared labor. On any lower reset, recall a caravan if needed for the founding worker budget, without payout; tier-three resets always recall it. Active construction/trips retain paid snapshots until an explicitly destructive reset.

## User journeys and verification

From a legally reached milestone-10 settlement: access Money; dispatch/return; buy pending supplies; preview/cancel/confirm Fund expedition; verify active effects and full lower reset; re-earn milestone 10 to access Time. Reverse the route from a fresh game. Exercise free/busy labor, unaffordable/repeated/stale commands, zero Time, entire-balance Festival, challenge start/retry/deadline boundaries/level rewards, both cross resets, reload/offline and failed storage/import.

Reuse the existing resource panels, range controls, action/cost/status rows and native confirmations. Show current/pending manifests and all consequential losses before commitment; optional formulas use attached keyboard/touch help. Desktop 1280×800: first useful node action without scroll; narrow 390×844 and 320px reflow: action within one viewport of intentional scrolling, no horizontal overflow. Reserve warning/status geometry in both axes. Verify complete rendered states and keyboard paths, not only DOM presence. No separate native zoom gate or actual-user acceptance claim.

## Acceptance criteria

- **TIER01-AC01:** Milestone 10 makes both branches available without selection. Each branch stays unlocked after its own prestige; the unprestiged branch needs milestone 10 again. Either higher prestige clears all lower balances, history, upgrades, milestones, equipment and work. Spending, lower resets and reload preserve earned access.
- **TIER01-AC02:** Food-provisioned caravans reserve the selected 1–5 Merchants for a fixed trip snapshot, return Money once and release crews. Locked/busy/unaffordable/overstaffed/invalid starts do nothing. Recall, shortages and either tier-three prestige release crews without payout or refund.
- **TIER01-AC03:** Money supply quantities show total price; moving controls spends nothing. Confirmed affordable purchases add pending equipment slots or worker speed with no current effect; invalid purchases preserve state.
- **TIER01-AC04:** Fund expedition activates the paid pending manifest once, replaces the previous active manifest, clears remaining Money and fully resets lower layers. Shared preview/command and confirmation disclose loss; cancellation/failure preserves state.
- **TIER01-AC05:** Money expedition funding milestones are deferred by owner; no funding counter, threshold reward or extra funding charge is implemented.
- **TIER01-AC06:** Only active supplies increase the per-tier equipment/housing cap and future worker speed. Pending supplies have no effect. Existing trip/construction snapshots are not repriced; higher prestiges clear lower inventory/work. Commands, UI and saves agree.
- **TIER01-AC07:** Unlocked Time accrues only from genuinely free whole workers; all crews including Merchants, construction, tenders, cooks, managers and Council count once. No Leisure or Interest currency is added.
- **TIER01-AC08:** Hold festival spends all held Time and replaces growth bonus using diminishing returns plus earned challenge-level rewards; food/water and housing gates still apply. Lower prestiges do not activate/replace the bonus.
- **TIER01-AC09:** Seasons then Month/Week/Day/Hour/Minute/Second have explicit deadlines and increasing level requirements. A first Festival is required. Starting/retrying resets Time/lower layers, offline time counts, only newly earned Time qualifies, deadline equality succeeds, and each completed level rewards once.
- **TIER01-AC10:** Either tier-three prestige recalls caravans and restarts active challenge elapsed/new-Time counters. Preserve the other branch currency/bonuses/progression; clear only own currency. Lower prestiges retain higher state and challenge clock. Retries cannot bank eligibility or duplicate rewards.
- **TIER01-AC11:** One current save model defaults new fields, preserves valid branch-entry progress without fabricated rewards and rejects malformed manifests, crews, clocks and level state atomically. Storage failure and cancelled imports preserve original data and other settlements/ptr isolation.
- **TIER01-AC12:** Legal active/regular fresh policies exercise Money-first and Time-first through a new prestige, re-earn milestone 10 and access the other; section fixed/rough tests expose stop reasons and calibrate affected transitions without resource grants.
- **TIER01-AC13:** Desktop/narrow real journeys exercise purchases, pending/current distinction, preview/cancel/confirm, challenge entry/retry, keyboard/touch, disabled reasons, stationary feedback and useful first-action placement. Retained economy/save/recovery checks remain valid.
- **TIER01-AC14:** Focused new rule/save/browser/balance cases and full npm-test stages pass on the reconciled candidate; canonical design/developer navigation and exact-source checks/evidence are updated without merge or deployment.

## Delivery, dependencies and limits

Use the current merged Fire/main behavior and remove the superseded selection slice. Finish exact-file preparation before coding; validate plan and handoff, implement useful slices, run focused regressions and full npm-test stages, inspect complete diff and rendered journeys, fix in scope and push coherent commits to the existing PR. Preserve private writer fencing and remote outcomes. No owner answers remain open. Education/Culture, Money milestones, luxury rations, weather, new services, lifecycle enrollment, merge and deployment are excluded.
