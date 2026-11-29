# Craft equipment stacks: implementation and verification

The final owner direction replaces the earlier independent, exponentially priced equipment proposal with future-only stacks: three copies per tier, a work-only first tier, and permanent material purchases unlocking later tiers or new families. The owner confirmed housing → thatch → brick, basket → jar, and clay-pot → copper-pot stacks. Materials remain on Craft; physical purchases remain on resource tabs. This follow-up starts at b7942d5257e74d7dab449a8b743938caaf78d15d on draft PR 25 against current main e0b37887a06e7c19d83f42ccb8fb3208ae8090f3. Earlier observations in the evidence JSON describe historical proposals.

## Behavior and evidence mapping

| Requirement | Implementation and verification |
| --- | --- |
| Three copies per tier, first tier work only | equipmentStacks, equipmentProject() and housingProject() select the earliest unfinished tier. The same material, predecessor and cap guard controls UI and commands. Starter equipment has no Craft or Fire payment; advanced jars retain firing costs. Rules cover free, paid, capped, locked and denied starts. |
| Future-only housing | Basic/thatched/brick cohorts add 4/5/6 each: 20/35/53 capacity and 5/12/21 Craft at full Population. Copy payments total 0/3/9 Craft, excluding material knowledge. Learning materials does not alter completed capacity. A keyboard browser journey buys all nine, checks the cap, reloads and checks 390px reflow. |
| Consolidated resource stacks | Food has four tool stacks; Water has containers and pipes; Shelter has housing and axes; the Fire panel has cooking vessels. Each button shows tier counts and the next requirement. Craft has exactly three material buttons. Browser checks verify placement and vessel transitions. |
| Earlier copies keep their tier | Three baskets remain +30 carrying when jars unlock. Three jars add +60 carrying and +60 storage, giving a 104-Water base trip and 110 storage. Copper pots add their own fuel discount and cooking bonus without converting the three clay pots. Actual delivery, saved trips and Fire consumption are checked. |
| Paid work cannot change tier or charge again | startProject() saves projectTier for huts and projectRequiredWork for every active job. Material learning, reload and online/offline chunks preserve the purchased job. Canceling or losing work on prestige does not refund paid recipes. |
| Prestige resets slots and prices | Both prestiges reset ordinary equipment to empty work-only first tiers, even with all materials and Organization 10. Timber frames retains oldest hut tiers up to its cap; milestone 10 retains all huts. Preview and command share exact cohort arithmetic. Retained huts still occupy their slots. |
| Original exclusions remain | Exploration and bigger game still unlock at Organization 2 and require 2 + route level current Organization. Basic huts unlock at Organization 1. Removed Provisioning, Food baskets, wells, Farming tools and the three Fire infrastructure buyables stay unavailable. Fishing retains cancellation without compensation. |
| One recoverable save model | Version 0.94 converts actual 0.91/0.92 fixtures and intermediate 0.93 saves. Stocks, exact housing, non-housing counts, active trips and paid work survive. Historical over-cap copies remain owned but cannot be purchased again. Original housing/materials/Fire bounds validate before conversion can increase hut counts. Malformed ingress preserves original and live bytes; old retirement refunds cannot repeat. |
| Legal pacing and finite queues | The real-command policy banks Craft at reachable housing, including the 20-person starter cap, and completes predecessor triples. The opening requires every family. Fixed/rough and active/regular checks remain. Food queues drain; hut orders stop at nine huts without consuming blocked repeats. Actual-starvation recovery uses legal staffed orders. |

## Old well diagnosis

The removed well used the same water-site level for its effect and 16 * 1.35^level work price. Organization milestone 6 retained that level. A level-2 well reset to level 0 / 16 work below the milestone but remained level 2 / 29.16 work at 6. The obsolete purchase and retention rule were removed; no well repair was shipped. Current ordinary stack prices derive from completed tier counts, so retained material knowledge cannot preserve an elevated price after those counts reset.

## Verification

All 175 rule/save/runtime/balance cases and all 35 Chromium journeys passed on the final build. Build/package/template, syntax, checked-JavaScript/static, negative sensitivity and real Population-reset mutation checks passed. The completed-housing 390px screenshot was visually inspected. Legal active/regular openings complete at 8040s/8785s; starvation recovery reaches 47 people in 94s/93s. These are synthetic observations, not pacing targets. Exact results are recorded in the companion evidence JSON. The stack suite covers housing stages, resource families, free recipes, caps, additive Water effects, copper fuel consumption, snapshots, retention, conversion and malformed ingress. Broader rules retain staffing, shortage, save/runtime recovery, trip contracts and balance comparisons. Browser evidence is synthetic Chromium automation with keyboard and narrow layouts. Other browsers, assistive-technology acceptance and actual-player pacing are unmeasured.

Build, package identity, actual Vue-template compilation, syntax, checked-JavaScript/static boundaries, negative static sensitivity and the real Population-reset mutation check are required. Browser tests use the existing isolated port-4185 harness to avoid an unrelated occupied default port. No application invariant, tolerance or wall-budget threshold is relaxed.

## Standards and review trace

Current Orcha main cc45f3cb57df44d1e6d46c1d7c562b9ae49f4b78, resolver-verified document hashes, governing project hashes and earlier source/fixture provenance are recorded in [craft-buyables.evidence.json](craft-buyables.evidence.json). The owner's explicit main selection overrides stale master registry/manifest entries. No lifecycle authority, service, permission or coordinator is activated.

RC-01/05/06/08: README → developer guide → stack contract → shared housing/equipment decisions → construction → prestige preview/command → focused rules and rendered journeys. Prices, effects, caps and migration are traceable without chat history. RC-02/03/04/07: one counter model, additive housing, explicit guards, detached migration and shared snapshot/reset owners; boundary, denial, adverse-order and malformed-data checks cover the changed decisions. Engine I/O, storage adapters, clocks, dependencies and attribution remain unchanged. TypeScript/React/performance supplements are not applicable.

The isolated branch retains its fenced writer through verified publication. Publish as the same unmerged draft PR; no merge or deployment is included.
