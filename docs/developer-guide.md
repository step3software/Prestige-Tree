# Developing Civ Prestige Tree

Start at [README](../README.md), [AGENTS](../AGENTS.md) and [the design](civilization.md). The owner authorized this content replacement from `main` initially at `0098433b8a18dedbabca8605d96cd40f3e995371`, reconciled with published `d7d260fa66b270aae228dec2183f4df9da508b5f` and its source correction to `main`. No registry, permission, native milestone acceptance or deployment change follows.

## Later tiers

[Playable progression](later-game.md) starts at School. Balance values for governments, gods, ages, axes, breakthroughs and worlds live in `js/progression-data.js`. The session-owned `createProgression` factory in `js/progression.js` owns shared progress, village snapshots and guarded commands. The adapters in `js/civilization.js` call existing settlement rules. The save codec restores each detached economy before activation. Each node has a matching template under `ui/nodes/` and uses `ui/shared/progression.css`.

Run `node --test tests/rules/progression.test.cjs` for reset, automation, income and save checks. After building, run `npx playwright test progression.spec.cjs` for desktop and narrow screens.

## Run and verify

Use Node 24.22.1, npm 11.19.1, Vue 3.5.46 and the locked development dependencies. From this isolated worktree root:

```powershell
npm ci
npm run dev
```

`dev` is a foreground Windows/macOS command using Node 24's native [`--watch-path`](https://nodejs.org/download/release/v24.22.1/docs/api/cli.html#--watch-path). `scripts/dev.cjs` derives its watch paths from the build's `assets`; `scripts/dev-server.cjs` builds before starting the existing loopback server. HTML, nested JavaScript, CSS, licenses, package manifests and build/server tooling trigger a restart and rebuild. `dist/`, `node_modules/` and runtime outputs are excluded to prevent rebuild loops. Refresh the browser after a successful rebuild; there is no automatic browser reload. Build errors remain visible and do not start a server with partial output; fixing a watched input lets watch mode retry. Stop the watcher and server with Ctrl+C.

The server exposes the exact generated `dist/` bytes on `http://127.0.0.1:8000/`. For a one-time build and preview (also usable on Linux), run `npm run build` then `npm run serve`. Dependencies install through npm; the built game needs no CDN or remote fonts. `dist/`, `node_modules/`, `rule-results.xml`, `playwright-report/` and `test-results/` are generated or local and ignored. Never hand-edit them.

Verify dev command configuration and build-before-serve ordering without starting a server or filesystem watcher: `node --test tests/rules/dev-command.test.cjs`. These checks inject an inert server; they do not claim a live watch/restart exercise.

## Manual GitHub Actions

[Game regressions](../.github/workflows/test.yml) runs only through `workflow_dispatch`;
pushes and pull-request activity do not start it. Finish focused local checks and
push the ready branch, then run the existing regression job once for that published
head. From the worktree, with an authenticated GitHub CLI:

```powershell
$branch = git branch --show-current
gh workflow run test.yml --repo step3software/Prestige-Tree --ref $branch
gh run list --repo step3software/Prestige-Tree --workflow test.yml --branch $branch --event workflow_dispatch --limit 5 --json databaseId,headSha,status,conclusion,url
```

Match `headSha` to `git rev-parse HEAD`, then use `gh run watch <run-id> --repo
step3software/Prestige-Tree --exit-status` and record the run URL/result in the PR.
After this change reaches `main`, the Actions page also offers **Run workflow**
with a branch selector. CLI dispatch can validate this existing workflow on the
feature branch before merge. Report any rejected dispatch as blocked, not passed.
Code or workflow changes require a fresh run when the revised branch is ready,
not after each intermediate push. For documentation-only follow-ups, record the
previous tested SHA and verify the executable/workflow files are unchanged
instead of spending another run. Existing job steps, read-only
permissions, timeout and failure artifacts remain unchanged.

## Edit a node layout

Open the node HTML below. It lists the sections in display order. For example, move the Fund expedition block in [money.html](../ui/nodes/money.html) to rearrange Money. Its supply rings and prestige button styles live in [money.css](../ui/nodes/money.css).

| Group | Layouts |
| --- | --- |
| Foundation | [Energy](../ui/nodes/energy.html) · [Food](../ui/nodes/food.html) · [Water](../ui/nodes/water.html) · [Shelter](../ui/nodes/shelter.html) |
| Development | [Craft](../ui/nodes/craft.html) · [Organization](../ui/nodes/organization.html) |
| Runs | [Money](../ui/nodes/money.html) · [Time](../ui/nodes/time.html) (`freeTime`) |
| School | [School](../ui/nodes/school.html) · [Writing](../ui/nodes/writing.html) · [Math](../ui/nodes/math.html) · [Science](../ui/nodes/science.html) |
| Investments | [Education](../ui/nodes/education.html) · [Culture](../ui/nodes/culture.html) |

[Shared markup](../ui/shared/) covers buyables, upgrades, expeditions, prestige and investments. Edit a shared file to change every node that includes it. Node-specific styles sit beside the HTML. [civ.css](../civ.css) owns common rules and the order of CSS includes.

Run `npm run dev` on Windows or macOS and refresh after the rebuild. For a one-time check, run `npm run build` then `npm run test:package`. Edit the source files and serve `dist/`. Opening the source shell directly skips assembly.

[The assembler](../scripts/assemble-ui.cjs) expands whole-line directives in [index.html](../index.html) and `civ.css` at build time. All bindings use the existing Vue root. To add a node, register its filename in `nodeFiles`, add `<!-- @node example -->` inside the appropriate visibility group, and create `ui/nodes/example.html`. Reuse markup with `<!-- @include shared/buyables.html -->`. Include a stylesheet with `/* @include nodes/example.css */` where its rules should enter the cascade. Check registration against the game with `node --test tests/rules/ui-layout.test.cjs`.

## Owning modules

From the README School link, follow `organizationRewards` and `schoolNode()` in
`js/civilization.js` to School and the three subject panels. `resourceVisible()` checks each node independently during rebuilding. School stays visible after founding. Subjects stay visible with Knowledge, owned scrolls or Math investments. `syncResourceAccess()` redirects an open subject that becomes hidden to School. The rules own the
quotes for `foundSchool()`, `buildClassroom()`, `classQuote()`, `semesterPreview()`, and
`startSemester()`. The semester quote blocks starts while any classroom timer is running,
then checks all selected rooms before any charge or reservation. `startClass()` is the single-room command used by the
existing balance policy and delegates to the same semester transaction.
`player.civ.school` owns the shared classrooms, timers, founding flag and Study. Math, Writing and Science each own Knowledge and their subject rewards.
Writing stores pair flags in library, larger combinations in books, and replaced works in rebound. writtenWorks counts unique combinations even after rebinding. writingView excludes replaced works from the shelf. scrollKeep combines editions with ordinary retention and schoolPrestigePreview applies Seasonal Rites.
In `js/civilization.js`, `unlockedFormat` counts distinct works including rebound originals. `libraryValue` counts current works and shared Editions. The Writing node adds this value to the available balance. The old `format` field is removed when paid fees are refunded on load.

Follow `writingView`, `mathView`, `scienceView` and `knowledgeFactors` in
`js/civilization.js`. `mathView` and `investMath` share the same allocation calculation. Each discipline defines an `unlockAt` threshold. `unlockDisciplines` advances `unlockedThrough` from the current total invested across all disciplines. `migrateMath` returns old fees once. The saved Organization remainder is in thousandths. Only a successful Organization prestige updates it. Caravans store the Economics rate at departure.
`awardDiscoveries` checks settled stocks after each tick, reset and load.
`validateKnowledge` checks references on the detached save candidate.
See [Knowledge](milestones/KNOW01.md) and the focused `knowledge.test.cjs`,
`knowledge-schools.spec.cjs` and Knowledge section balance checks.
`js/components.js` owns temporary per-room checkbox selections.
`ui/nodes/school.html` renders two-column cards and one semester action in School. Each subject has a square prestige button. Active cards fill upward in gray from the canonical remaining
time, with an accessible vertical progress bar and no extra text row. `civ.css`
owns the shared 140px centered square resource prestige action and keeps wrapped
shared selections right aligned. The `upgradeGroups` view groups Work songs,
Laborers and Work queue under Work upgrades in Shelter;
other Shelter improvements stay under Shelter upgrades.
`occupiedWorkers()` and `releaseUnavailableWorkers()` keep the paid classroom crews in
the shared labor budget. `advanceClasses()` settles runs through the existing
economy step. `schoolPrestigePreview(id)` and `prestigeSubject(id)` convert all Study into only the selected subject at 1:1 and apply the Tier 4 reset. Run `node --test tests/rules/school.test.cjs` for payment,
save and reset behavior, `npm run test:balance` for progression and timed payout,
and `npx playwright test tests/browser/school.spec.cjs` for both layouts.

| Behavior | Entry and owner | Focused check |
| --- | --- | --- |
| Production, upkeep, shared labor, growth, construction, prestige and investments | `js/civilization.js` -> `createCivilizationRules` | `node --test tests/rules/civilization.test.cjs` |
| Resource registration and defaults | `js/layers/manifest.js` -> `js/layers/resources.js`; one Food update advances the whole economy | Same economy suite |
| Mod identity and hooks | `js/mod.js` -> `createModRules` | `node --test tests/rules/civ-saves.test.cjs` |
| Browser composition | `index.html` -> `gameUI.commands.load()` in `js/browser-entry.js` -> `js/saves.js` | `npx playwright test` |
| Player and session ownership | `js/game-session.js` -> `createSaveState`, `createGameSession` | `node --test tests/rules/civ-runtime.test.cjs` |
| Deterministic advancement | `advanceGame(session,seconds)` -> `js/game.js` -> Food layer update -> civilization rules | Economy/runtime suites |
| Saved defaults, validation and hydration | `js/save-codec.js` -> content validation in `civilization.validateData` | Save suite |
| Atomic persistence and recovery | `js/saves.js` -> `js/save-storage.js`; only storage adapter reads/writes | Save suite and Chromium recovery journey |
| Prestige confirmations | Settings in `index.html` → per-settlement `prestigeConfirmations` defaults in `js/save-codec.js` → `needsConfirmation` in `js/components.js`. All derives from the individual flags. Only explicit false skips a warning. | `tests/browser/prestige-confirmations.spec.cjs` |
| Edit current settlement resources | Settings → Save editor in `index.html` and `js/components.js` → `saveResourceEdits` in `js/saves.js` → `editResources` in `js/civilization.js`. Apply edited fields to a detached copy of the latest player, validate, persist and reload. Time edits cannot increase challenge credit. | `tests/rules/save-editor.test.cjs`, `tests/browser/save-editor.spec.cjs` |
| Restart selected settlement at zero/seven Organization milestones | Settings -> `reset(milestones)` in `js/components.js` -> `saveCommands.restartSettlement()` in `js/saves.js`; existing hard reset delegates to zero | `node --test tests/rules/restart-settlement.test.cjs` and `npx playwright test tests/browser/restart-settlement.spec.cjs` |
| Clock, offline bank, timers and disposal | `js/game-runtime.js` | Runtime suite |
| Rendered view and controls | [Node layouts](#edit-a-node-layout), `index.html`, `js/components.js`; unchanged `style.css` / `interface.css` with `civ.css` layout adaptations | `npx playwright test tests/browser/civilization.spec.cjs` |
| Header work progress and growth help | `index.html` / `civ.css` -> inline work status and `growthHelp` in `js/components.js`; canonical values come from `civilization.summary()` | `npx playwright test tests/browser/interface-density.spec.cjs tests/browser/civilization.spec.cjs` |
| Shared integer selections | `ui/nodes/` and `ui/shared/` -> `range-control` / `createRangeControl()` in `js/components.js`; `civ.css` owns its presentation | `npx playwright test tests/browser/range-control.spec.cjs tests/browser/fire.spec.cjs tests/browser/civilization.spec.cjs` |
| Static build and package identity | `scripts/assemble-ui.cjs`, `scripts/build.cjs`, `scripts/check-package.cjs` | `npm run build` then `npm run test:package` |

For the opening economy: `resourceAvailable(id, data)` in `js/civilization.js` gates Money/Time actions and Time earning at earned Organization milestone 10. Higher resets clear access until milestone 10 is re-earned. `protectedMilestones()` selects only named active rewards. Civic Charter carries up to 3 held Organization into the starting balance, best and total on a higher reset. `scrollKeep()` copies purchases only from the named component’s `upgrades` list in `organizationRewards`. `restoreScrollKeep()` restores protected fields before access and staffing checks. See [WRITE01](milestones/WRITE01.md). `resourceVisible()` keeps active caravans, challenges, completed runs, trade upgrades and active or pending supplies inspectable while locked. Balances alone leave the nodes hidden and a hidden selection returns to Food. `syncResourceAccess` updates layer flags on prestige, economy steps and detached validation; selected locked nodes survive reload through the same visibility predicate. There is no selection command or new saved discovery flag. `tests/rules/milestone-ten-unlocks.test.cjs` covers threshold, both prestige orders, re-earning access, retained effects, codec and rejected commands. `tests/browser/money-time-unlock.spec.cjs` checks persistent requirements, active benefits, keyboard/narrow placement and reload; the existing milestone-ten journey checks actual Organization prestige. The same owner migrates pre-0.6 discovery flags and retired home-improvement construction at codec ingress while preserving stored balances. `tests/rules/opening-economy.test.cjs` covers all-person labor and save preservation; the Craft-buyable suite covers scaling costs and denied purchases.

For fishing removal: README -> this guide -> `migrateData()` in `js/civilization.js` -> the detached codec -> `tests/rules/remove-fishing.test.cjs`. In prod, pre-0.92 fishing trips/orders, river-trap levels/construction, discovery and expedition factors are validated then cancelled/removed without compensation. Dev drops those retired records through the generic current-default pruning and removed-project cancellation described under save migration modes. Other progress stays intact; released workers become available. The actual v0.91 codec fixture records its constructed-settlement provenance. Run `node --test tests/rules/remove-fishing.test.cjs` and `npx playwright test tests/browser/remove-fishing.spec.cjs` for command rejection, migration, recovery and rendered absence. Migration is the only remaining fishing reader; no active fishing schema or runtime remains.

For a Food buyable change: README -> this table -> `projects("food")`, `projectViews()`, `canStartProject()` and `actionDefinition()` in `js/civilization.js`. Exploration, bigger game and the material tool stacks share Food. Milestone 2 reveals the routes; each next level requires `2 + route level` held Organization without spending it. Both routes use `equipmentCap()` (3 plus active Money slot levels), and share equipment's level/count and work cost fields. Capped cards remain visible and disable new starts; historical over-cap counts and paid construction survive reload. Hunt is available at milestone 2, independently of Craft; spears multiply new trip speed by 1.2 and yield by 1.5 per copy without changing crews. `tests/rules/food-buyables.test.cjs`, `craft-buyables.test.cjs` and `tests/browser/route-buyables.spec.cjs` cover caps, compounded effects, guarded starts, rendered counts and saved trip contracts.

For first-tier production, [Food quality and fields](civilization.md#food-quality-and-fields) explains the balance. In `js/civilization.js`, follow `deliverFood()` for ingredient shares, `foodQuality()` for bonuses weighted by ingredient share and funded Cooking (zero at 100Q), including growth, Work, efficiency, trade, Time and spoilage bonuses, `changePlots()`, `setFarmers()` and `advanceField()` for crop work, and `fireRisk()` for tender loss. Both nodes include `ui/shared/irrigation.html`. Run `node --test tests/rules/first-tier.test.cjs` and `npx playwright test tests/browser/first-tier.spec.cjs`.

For Fire: `fireStatus()` / `setFireTenders()` / `setCooks()` / `advanceFire()` in `js/civilization.js` own reserves, tenders, Cooks and hut-based capacity. No Fire infrastructure buyables remain. Cooking-vessel buyables in the Fire panel own pot discounts and bonus levels. Run `node --test tests/rules/fire.test.cjs tests/rules/craft-buyables.test.cjs` and `npx playwright test tests/browser/fire.spec.cjs`.

For mobile navigation (up to 900px), the header button opens the existing tree as a dialog. In `js/components.js`, `finishNodeSwipe()` uses the displayed `rows` order and the same `select()` path as a map tap. Left or up advances one position. Right or down goes back one position. Vertical gestures navigate only on the header icon. Touch tracking stays outside the save. Check phone gestures, map focus, controls and desktop behavior in `tests/browser/mobile-navigation.spec.cjs`.

For Energy navigation: `js/layers/manifest.js` registers a non-layer `energy` node, `civilization.node("energy")` derives its amount from `player.civ.fire`, and `summary().nodes` places it before Food only while the Fire milestone is active. A locked Energy selection returns to Food. `ui/nodes/energy.html` renders the existing Fire panel only in the selected Energy tab. The normal codec adds navigation defaults to older saves and accepts the selected tab; it adds no Energy currency. `tests/rules/energy.test.cjs` and `tests/browser/energy.spec.cjs` cover ordering, keyboard/narrow layout, Fire access and save/reload.

For equipment stacks: README -> [material contract](civilization.md#materials-and-equipment) -> `equipmentStacks`, `equipmentProject()` and `equipmentProjects()` in `js/civilization.js`. Food and Water storage each progress through woven, Clay and Copper containers. Copper vessels cost 3 Craft and 3 Fire per copy. The shared family definition selects the earliest tier below three copies; `projects(resource)` owns the next purchase and `projectViews(resource)` selects the displayed button. `canStartProject()` enforces the same cap, material and predecessor checks as the UI. `materialDefinitions[].craftPerCopy` supplies one price per material to both `equipmentProject()` and `housingProject()`: Crafting 1, Clay 2, Copper 3. Stack position never determines price. Housing capacity is independent of price. Water grants +20/+40/+60 carrying on the first completed copy of each tier and the same storage amount on every copy. `housingProject()` shares the construction path, adding 4/5/6 per completed basic/thatched/brick hut. `housingCapacity()` and `prestigePreview()` share exact retained-cohort arithmetic. `startProject()` snapshots tier/work before later material changes; `migrateData()` converts old housing and paid work once at codec ingress. `projectViews()` supplies node buyables and Energy buyables: hide locked unbuilt families, retain the last built tier and counts when its successor is locked, and disable completed tiers using `completed` and one set of `tierCounts`. Unlocked but busy/unaffordable tiers keep their details. `projects()` / `canStartProject()` retain the canonical construction guards; display filtering never grants purchase access. Run `node --test tests/rules/buyable-visibility.test.cjs` for these display boundaries. `tests/rules/food-storage.test.cjs` covers capacity, guards and the actual parent-codec save. Missing Food and Copper storage counters default to zero. The pre-0.94 prod converter fills missing counters before exact inventory validation. Run `node --test tests/rules/food-storage.test.cjs tests/rules/stack-buyables.test.cjs tests/rules/manual-water.test.cjs` and `npx playwright test tests/browser/materials.spec.cjs tests/browser/fire.spec.cjs`.

For Shared hearths: `buyUpgrade("hearth")` spends 3 Fire at Organization 3. `hearthBenefits()` reports 1 extra Fire storage per completed hut. Dancing firelight multiplies growth by 1 + 0.25 × √min(Fire, capacity). See `tests/rules/shared-hearths.test.cjs`.

For manual supply crews, `canDispatch()` checks total workforce and `dispatch()` reserves the crew through `releaseUnavailableWorkers()` when free workers fall short. Automatic orders and balance scripts use `dispatchIfFree()`. See `tests/rules/manual-water.test.cjs` and the expedition controls in `tests/browser/civilization.spec.cjs`.

For repeat jobs: `setRepeat(id, jobs)` and `setHutRepeat(jobs)` set remaining-use counters (0 to `repeatCap`, five per assigned overseer). `automaticOrders()` calls a single-job `dispatch()` / `startProject()` and decrements only when it succeeds; blocked starts do not charge. `orderStaffing()` reserves available supervisors after Fire tenders and active crews; old queues whose supervisors were reassigned wait for crews to return. `occupiedWorkers()` owns those reservations and active crews. Zero stops automatic starts, while saved active snapshots finish normally. Equipment purchases remain manual; the milestone-10 automatic equipment purchase and its toggle have been removed. Dev save loading drops the retired toggle without canceling paid work. See `tests/rules/remove-auto-build.test.cjs` and the corresponding Chromium journey. `node --test tests/rules/work-orders.test.cjs` covers exact five-use exhaustion, busy/full/unstaffed starts, clearing/reload/chunk parity, retained snapshots and the removed Craft production bonus. Shared range controls call these owners through `js/components.js`.

For integer selections: use `<range-control>` with a unique `id`, visible `label`, numeric `value`, allowed `min` (default 0), scale `max`, CSS `color`, optional `disabled`, and `@change` receiving a number. All repeat counts, planner/foreman staffing, Fire tenders and Cooks use this component. A maximum of 1–7 shows native checkboxes styled as round indicators with a subtle glow, filled through the selected value; a maximum of 8 or more shows a native integer slider from zero to that maximum. The allowed `min` never stretches the scale: it constrains emitted choices; Home selects that minimum. Selecting a lower box sets that value; toggling the last filled box lowers the value by one, bounded by `min`. The steps have no visible numbers; accessible names retain each target value. Color comes from the caller (red for Fire). For zero-based ranges, toggle the first indicator off to clear. Values below a dynamic minimum stay filled but disabled. The caller owns state and game validation; rejected commands restore native input state without saving a second UI value. `tests/browser/range-control.spec.cjs` covers the exact 7/8 boundary, keyboard, color, disabled/minimum and rejected-command behavior; game journeys cover labor constraints, countdowns and save/reload.

For Organization requirements: `organizationPopulationRequirement()` -> `prestigeGain()` -> `prestigePreview()` supplies `4 * held Organization` to the node, confirmation and command. `resourceMilestoneAvailable()` owns the current-balance predicate used by rows, automatic benefits, Council, feature/upgrade gates, staffing and Money/Time. Historical `best` and `total` never activate milestones. Retention uses the prospective balance including that prestige's gain. Copy `tests/rules/current-milestones.test.cjs` and `current-coordination.test.cjs` for real spending/re-earning, inactive saved staffing, paid snapshots and codec round trips; `tests/browser/current-milestones.spec.cjs` checks Council at desktop/narrow widths. Saved queues and selections pause when unavailable without losing counts or paid contracts. Upgrades retain ownership after spending. New starts require current access; route buyables also check `organizationRequired` without spending it.

For a Water change: follow `README` -> this table -> `actionDefinition()`, `dispatch()`, `advanceActions()` and `step()` in `js/civilization.js`. The same owner defines Water upgrades and irrigation. Identify the canonical saved action record, advance it through the registered Food update, then inspect the Water panel in `ui/nodes/water.html`. Copy the nearby hauling/flow regression from the economy suite. Avoid maintaining a second UI copy of persistent state.

For pipe balance: `waterFlow()` adds 5 Water/min per `equipment.pipes` and 10 per `equipment.copperPipes` after the spring's base Knowledge/upkeep calculation. The existing Pipes stack owns three clay copies followed by three Copper working copies. Defaults and codec ingress add a missing copper counter as zero, preserving existing pipe counts and paid work; both prestiges reset physical pipes. Run `node --test tests/rules/pipes.test.cjs tests/rules/material-prices.test.cjs`, `npm run test:balance` and the material Chromium journeys. The legal balance policy completes three clay pipes and at least one copper pipe before its opening checkpoint.

For MS1, MS2 and MS4: basic huts stay at 1, and Hunt unlocks at milestone 2 without Craft. Wooden spears improve speed and yield without changing crew size. Both orders unlock at 4. `setOverseers()` and `setExpeditionMultiplier()` retain their shared worker/snapshot/finite queue contracts; `tests/rules/early-milestones.test.cjs` covers those retained boundaries and the Hunt gate. The Hut foreman and Expedition planner staffing controls use the shared range component; the view derives queue-preserving minimums and the full Council-scaled worker limit from session state, while `setOverseers` remains the command guard. The Organization-controls Chromium journey covers keyboard, staffing bounds and reload.

For Council: README -> [Council rules](civilization.md#council-of-elders) -> `councilAvailable()` / `workerLimit()` / `councilScaleProblem()` / `setCouncilScale()` in `js/civilization.js`. The saved integer `player.civ.councilScale` defaults to 0 via typed hydration. `councilWorkerCap()` derives one elder per five held Organization; `workerMultiplier()` owns the 0→1×, 1→1.5×, 2→2×, 3→3× curve for Council and Cooking. `trimStaffing()` reduces assignments and queues when limits fall. `releaseUnavailableWorkers()` handles Population losses and protects the last survivor’s recovery. Paused projects retain progress until `resumeConstruction()`. `workerLimit()` supplies staffing commands, detached validation and summary/UI ranges (the shared range component); Council appears only on the Organization node in `js/components.js` / `ui/nodes/organization.html`. Food/Hut assignments stay independent; repeat caps remain five per assigned overseer. Cooks and Merchants use the same scaled limit. Lower limits reduce Cook and Merchant selections. Paid crews keep their snapshots when Council staffing decreases. Copy `tests/rules/council-of-elders.test.cjs` and `worker-scaling.test.cjs`; the keyboard/reload/rejection journey is `tests/browser/council.spec.cjs`. Balance policy records real scale commands and section tests exhaust 125 repeats with 25 supervisors.

For material unlocks: `materialDefinitions`, `materialRows()` and `buyUpgrade()` own the one-time 10/20/30 Craft knowledge purchases. `player.civ.equipment` owns completed copies by tier. Ordinary stacks keep their active retention floor per tier on both lower prestiges; housing also adds Dry stone walls and Timber frames to its protected cohorts. Version 0.94 converts original housing capacity into current hut cohorts, validates original Fire capacity before potentially increasing hut counts, and snapshots already-paid construction. In prod, historical over-cap copies remain in the same canonical counters but cannot be bought again. Dev drops removed global housing bonuses without inferring replacement huts. The stack, Craft-buyable, material and save suites exercise material gates, cap transitions, exact housing, payment, reset prices, migration, denied starts and chunk/reload behavior.

For Timber frames: `prestigePreview()` first protects up to X completed huts per tier from X active retention levels, then adds the independently rounded Dry stone walls quarter and Timber frames half of the prospective current Organization balance in additional oldest-first huts, capped by actual inventory. `prestige()` applies the same counts and housing. Historical milestones do not cap it. Milestone 10 grants no hut protection, and unfinished hut work always resets. `tests/rules/timber-frames.test.cjs` covers both resets, caps, prospective rewards, spending, denied resets and the pre-0.91 detached housing conversion, preserving historical housing before the new physical equipment reset. The balance suite measures a post-reset hut rebuild; the browser journey checks the exact preview, cancel, confirm and reload.

For Wattle and daub: README → Shelter rules → improvementDefinitions.wattleDaub → buyUpgrade() → housingProject() in js/civilization.js. It reduces base hut work before scaling, while paid projectRequiredWork snapshots stay fixed. The wattle-daub rules and browser journeys check purchases, construction and reload. The balance policy records its work-reduction checkpoint. Historical research and prior growth behavior remain documented in wattle-daub.verification.md.

For prestige retention: follow `organizationRewards` -> `organizationMilestones()` (current held balance, including the prospective gain) -> `prestigePreview()` -> `prestige()`. The node panel and in-game confirmation consume that same plan. Retention keys are exact buyable/project IDs. The economy suite covers exact earning thresholds, spending, the two-person restart, seeded supplies, crew safety and protected/unprotected construction; the browser suite exercises preview, cancellation, confirmation and earned milestone display.

For abundance: automatic milestone-7 benefit in `organizationRewards` -> `milestoneBenefitAvailable()` -> `growthSettings` -> `abundanceCurve()` / `growthAbundance()` -> `supply().abundance` -> `advanceGrowth()` is the shared simulation/UI path. The component ranges, weights and exponents are source settings; the UI derives their live contributions. `tests/rules/abundance-growth.test.cjs` covers boundaries, independence, a source-only 28x tuning experiment, paused growth and chunk/save parity. The legal starvation/repeat-order recovery scenario lives in the balance suite. See [the curve contract](civilization.md#abundance-growth-curves).

For survival, follow `shortageStatus()` → `advanceShortage()` → `releaseUnavailableWorkers()` in `js/civilization.js`. `fireTenderLimit()` keeps a sole survivor available if Food or Water is empty. The assignment command and saved staffing cleanup use the same limit. Run `node --test tests/rules/survival.test.cjs` for shortage deadlines, solo recovery, staffing, and save parity.

Purchase-card layout lives in `civ.css` (`.project-button`) and the templates in `ui/shared/` and `ui/nodes/energy.html`. All purchase cards, including material knowledge, keep names and effects together at the top across purchasable, blocked, maxed and owned states; costs use `.project-cost` at the bottom when present. Reset direct-child margins so inherited automatic margins on tier counts cannot redistribute vertical space. Verify with `npx playwright test tests/browser/buyable-title-alignment.spec.cjs tests/browser/upgrade-title-alignment.spec.cjs` at desktop and narrow widths.

## State and simulation contracts

Population is `player.points` (Decimal). Food, Water, Shelter and the other resource layers have session-owned player records. The reserved Time resource uses the internal ID `freeTime`: root `player.time` remains the runtime clock timestamp. No population or food/water global exists.

`player.civ` owns material/technique flags, equipment levels and Fire reserves/tenders, cook assignments, next-person progress, subsecond simulation remainder, action contracts and repeat orders, purchased improvements, irrigation, active construction and repeat priority. `player.food.routes.gather/hunt` owns the two retained expedition levels; `player.shelter.comfort` preserves historical purchased counts without an active labor effect. `occupiedWorkers()` derives reserved crews, Overseer, foreman, Fire tenders, cooks, Laborers and available whole workers; there is no domestic reservation. `summary()` derives the UI from that canonical state. The UI owns only disclosure state; save commands own collection replacement and browser effects.

All economic rates use game minutes; the runtime passes seconds. The economy persists a subsecond remainder and advances in one-second steps, reevaluating consumption, population support and construction each time. This avoids skipping growth limits during offline advancement. The existing capped offline bank and driver lifecycle are retained. Headless sessions start no timers or browser I/O.

## Game-time balance tests

Build balance coverage alongside each content change. [Balance workflow](balance-testing.md#add-balance-coverage-with-content) owns the procedure. The retained runner uses the actual session and codec. Civ-specific sections, legal policies and bounded coarse scheduling live under `scripts/balance/`. Run `npm run test:balance` for loader parity, active/regular completion, cadence, calibration and isolation. Run `npm run balance -- --hours 4 --calibrate-minutes 240` for a source-hashed report in ignored `balance-results/`. No target duration is accepted yet; synthetic observations are not human pacing or future campaign estimates.

## Save boundaries and recovery

The new game has the distinct mod/storage identity `civ-prestige-tree`; it never reads, migrates, overwrites or clears the prior game's `ptr` value. Those old resources have no meaningful conversion to this new economy. An old save may still be used with the prior game artifact. There is one current Civ runtime and one current Civ save model, without a legacy game mode.

Food composition is sparse. New games start with Berries, Meat and Grain. In dev mode, `dropRemovedFields` leaves `civ.ingredients` to `migrateData` in `js/civilization.js`, which checks the full `foods` catalog. Both modes validate the shares and their total before writing. Run `node --test tests/rules/science.test.cjs` for processed foods, multi-save round trips and failed validation.

### Save migration modes

The owner selected **dev** for the current development phase and explicitly accepts lost content between versions. `saveMigrationMode` in `js/mod.js` is the source setting (`"dev"` or `"prod"`), passed by `js/saves.js` to the detached codec. It applies to startup, import, export and collection saves. It is independent of `npm run dev`, build commands, hosting and saved player data; a save cannot select the policy. Switching to prod is an explicit source/release choice. Both policies produce the same current save model and use the same runtime/storage path.

| Policy | Removed content | Development requirement |
| --- | --- | --- |
| **dev — current** | Drop fields, layers, upgrade/reference IDs, action types and buyable keys absent from current definitions/defaults. Cancel removed construction and release its crew, discarding paid costs and work. Repair references to removed display tabs. No refunds, compensation, substitute purchases or inferred ownership for removed content. | Keep surviving valid state usable; add current defaults for missing fields. Do not build historical preservation machinery or maintain fixtures for every removed feature. Existing structural converters may be reused where useful. Lost development progress is acceptable. |
| **prod** | Use explicit versioned conversions for meaningful progress, paid work and purchases. Unknown/unhandled content rejects instead of being silently discarded. The existing Water keeper → Hut foreman conversion is an example. | Before shipping a schema/content change, define preservation or an explicit compensation policy, test representative historical saves, check balances/references/crews and reload/retry behavior, and keep failed migrations recoverable. Prod is not a promise to automatically refund everything. |

Neither policy accepts foreign-game saves, unsupported newer versions, malformed current fields, negative supplies or overcommitted retained crews. Failed loads/imports preserve original durable bytes and the prior live game; storage failures remain recoverable. Dev's permitted loss concerns removed game content, not bypassing those boundaries. A successfully normalized dev save permanently omits discarded content when saved/exported; switching modes later cannot restore it.

Trace a change through README → this section → `createSaveCodec` (`dropRemovedFields` / `checkReferences`) → `civilization.migrateData` / `validateData` → the existing atomic storage owner. Fixed content dictionaries come from current defaults; domain references use their current definitions. Removed project IDs use the same list as validation. `node --test tests/rules/save-migration-modes.test.cjs` checks both policies, no-refund dropping, retained work/defaults, startup/import/collections and failures. Historical conversion-specific tests select prod explicitly.

### Existing structural conversions

The retained codec hydrates detached Decimals and checks references/types. Version 1.1.4 (save version 1.14) includes two permanent housing spaces; old Civ versions migrate at detached codec ingress. Missing Fire/Cooking fields in older Civ saves acquire zero reserves/tenders, zero Cooks through canonical codec defaults. The actual PR12 codec fixture preserves stocks, hearth ownership, paid jars and active Food work; no retroactive fuel charges occur. Malformed current fields reject atomically. The codec calls `civilization.migrateData` on the detached raw candidate before typed hydration, then `validateData` checks current targets, batch counts, manager/building crews and total commitments. v0.6 and v0.7 fixtures from actual historical codecs exercise startup and reload. Prod validates and removes retired Fishing nets/Well lining flags and converts Water keeper ownership to Hut foreman; dev drops those removed keys before conversion. Old Food repeat Booleans map to 0/1. Remaining job snapshots and stored values survive; orders pause if their new dedicated Overseer would overbook. New hut orders start off. Earlier 0.6 retirement/default migrations remain. Startup/import failures preserve original bytes and prior live state; storage denial preserves durable data and reports unsaved progress. Tick/Vue faults block writes until reload.

For the main/Energy save cutover: README → this guide → `migrateData()` → `migrateStackData()` and retired Cooking conversion → `validateData()` → `tests/rules/energy-main-rebase.test.cjs`. The 0.95 conversion distinguishes both prior 0.94 layouts and remains part of the 0.96 ingress chain. Main paid-work snapshots stay exact; old Energy construction gains its fixed snapshot under the current migration policy. The four real-codec cases verify both policies, retained crews/stocks, no repeat conversion and atomic rejection.

## Interface density

Keep the base Prestige Tree visual language: repeat purchases use `.buyable`,
one-time knowledge/upgrades use `.upg`, and prestige uses `.reset`. Preserve their
base borders and available/locked/bought color cues from `style.css`. Upgrades have
square corners; buyables retain rounded corners. Every purchase button uses the
single `--purchase-height` value (200 CSS px), including locked and owned states;
content must fit without clipping or changing the height. Fit distinct widths in
wrapping grids; do not turn all types
into full-width cards. Keep feedback slots stationary.

Desktop expedition rows keep route name, worker/time/yield stats, repeat checks
and Send/Recall on one line. Do not repeat the route name in a visible repeat
label or add a cooked-yield suffix to the stats. Retain full accessible control
names and a compact exact count when the repeat control becomes a larger slider.
An unavailable Send button stays disabled; its worker requirement is attached
hover/focus/tap help. Recall's unfinished-yield warning uses the same help rather
than a text row. Neither message displaces the controls. Narrow views may wrap. Task names use
content-sized desktop columns; names and stats may wrap instead of overflowing.
Keep at least 12px between columns and 8px between stacked rows. The
interface-density browser test measures rendered text bounds at 320–1920px,
including both sides of the 900px and 1150px breakpoints.

Preserve the base tree/resource panes and clear sections within the selected
resource. Brief headers and small purpose descriptions are permitted when they
help players identify a group or decide where to act. Use readable type, meaningful
spacing and visible resource totals. Density is a constraint, not a reason to
flatten hierarchy or turn every control into an unexplained row. Keep descriptions
to one short sentence; put detailed mechanics in Rules.

The header Rules button opens a searchable dialog. The selected node opens
first. School covers all three subjects. The Organization Rewards shortcut
opens the milestone list. Maintain topics in `rulesAppendix()` in js/civilization.js.
Verify search, keyboard dismissal and narrow layouts with
`npx playwright test tests/browser/rules-appendix.spec.cjs`.

Gameplay is an operating surface. Default to no new text row: omit redundant text,
reuse an existing label/status/action row, or add a searchable entry to Rules.
Reserve hover, focus and touch help for live calculations and manual action previews. A separate description should earn its space through clarity;
reuse the section heading area before adding another explanation. Record that
rationale in the PR. Keep prices, effects, current blockers, and actual losses before commitment.
Do not hide essential actions or reduce readability to pack the screen.

For Craft and Organization prestige, keep the gain, Population requirement and
Develop action visible. Omit redundant numeric examples of the displayed formula.
The Develop tooltip explains the gain. The Reset and Keeps disclosure below
it shows the state-dependent inventory even when confirmations are off.
When enabled, confirmation repeats the same plan. Cancel preserves the settlement.
Current blockers still stay visible. Use `prestigePreview()` as the shared owner
for the disclosure, confirmation and reset. Do not maintain a second inventory in the view.
`tests/browser/interface-density.spec.cjs` checks hidden-at-rest help, hover,
keyboard, touch, disabled access and stationary action bounds; the existing
`civilization.spec.cjs` journeys cover cancellation, reset and reload.

At 1280×720/800 and 1920×1080, keep Population/capacity, growth,
free workers and shortage status in one row (maximum 40 CSS px). Abundance's live
multiplier and breakdown belong in the growth bar's hover/focus/tap help.
Construction uses a stable percentage/bar slot on the Population/Growth row,
after the worker/shortage status, never in the top title/Save row. Growth blockers
(Shelter, Food reserves, Water reserves) appear in `growthHelp` on hover/focus/tap
of Growth paused, without a separate underlined header link. Keep its desktop center aligned with Population and Growth.
Keep worker assignments in Population details and show Resume for paused work. Keep a reachable Cancel control beside
the bar, with the loss explained on that control. Idle, active and paused work
must not displace the header or gameplay. Do not restore a construction text row
inside resource panes. Target
at most 96 px from page top to gameplay, with Gather/Water or Build fully in view.
Save success reuses its header slot without moving play. Narrow views may wrap;
keep the map in the header dialog only and preserve usable controls without horizontal overflow.
Temporary feedback must never displace permanent elements. Expedition worker and
Recall explanations use attached help; other temporary messages use reserved
feedback space or non-obstructing overlays. Compare button/field bounds before,
during and after feedback in both axes; message presence alone is insufficient.

Apply this contract to every new content/control change, including Energy, Cooks,
Council and repeatable equipment. Review each added text row: first omit it, reuse
an existing value/action/status row, or use Rules. Record a reason for any row
that remains. Keep current prices, levels, effects and denial/recovery available.
The normal browser suite includes `interface-density.spec.cjs`; maintain its
progressed/shortage viewport and before/during/after feedback checks when adding
content. A failed budget, avoidable row, displaced control or missing required
rendered proof prevents a clean UI review. No separate owner approval is needed.

`index.html`, `civ.css` and `ui/` own composition; `js/components.js` owns contextual help and
display-only feedback; the rule owner's `effect`/`description` pairs provide short
decision text and detailed help without changing economy state. Test with
`npx playwright test tests/browser/interface-density.spec.cjs` and the existing
`civilization.spec.cjs` journeys. Compare matched fixtures, header height, first-action
position and complete tasks; DOM visibility alone does not prove viewport placement.

Equipment and route buyables show the current count beside the existing title;
`equipmentProject().tierCounts` contains only other built tiers whose effects
remain. Housing keeps its separately named hut cohorts. Concise `effect` values
stay on cards. The Rules appendix uses descriptions from the same definitions.
Money supply rows show active levels with gold rings and selected levels with
white centers. Show prepaid amounts inline when present.
The Water dispatch action reads Collect water, while its running action retains
Recall and the unfinished-yield warning. The density suite covers these placements,
mixed tiers and selection prices; economy commands and saved state are unchanged.
`help-tip` keeps Escape dismissal latched for the current focus interaction so a
delayed pointer entry after scrolling cannot reopen it. New focus from outside,
deliberate pointer movement or a fresh hover after leaving
can open it again. Escape
also dismisses pointer-only help when focus is elsewhere; window listeners are
removed when the component unmounts.

Touch help shares the same live content. A single stationary touch for 450 ms
opens one modal. Movement over 10 CSS pixels cancels the pending hold. Sliders
keep their drag gestures. The header Help menu lists controls in display order
for people who prefer tapping. Consume the opening release and let the native
dialog block underlying actions until a separate tap or Escape dismisses it.

## Final checks and delivery

`npm test` builds before package/syntax/static/sensitivity/rule/browser checks. Chromium tests use fresh contexts, exact package bytes and no external requests; they never read an existing browser profile. Static sensitivity requires the actual compiler to reject invalid boundary calls; gameplay sensitivity mutates the real prestige code in memory to ensure a missing Population reset is detected.

The replaced game-specific tests intentionally no longer compare Civ formulas with old Prestige Tree formulas. Their safety contracts are exercised against the shipped Civ game instead. Earlier milestone verification remains historical evidence for its own immutable revisions.

Publish this dedicated branch as an unmerged draft PR to the owner-selected `main`; never merge or deploy automatically. Keep an exported save with its matching source/package artifact. Earlier artifacts reject the new Fire upgrade keys; preserve the newer export and return to its matching artifact to resume, rather than overwriting it during rollback. Civ's separate storage identity still protects the original game's data. Preserve both upstream licenses and in-game credits.

## Cooking upkeep and reserves (0.96)

README -> `fireStatus()` -> `supply().consumption` -> `step()` / `advanceFire()` in `js/civilization.js` is the complete route for changing Food upkeep. The one-second funded quote owns both the displayed saving and its actual debit. Burnout is reserved before Cooking; Water uses base upkeep. Expeditions only pay their saved reward. `migrateData()` retains the complete parent migration chain and folds historical credits into that reward only under prod policy; dev prunes the retired field. `index.html` displays the divisor and separate burnout/Cooking fuel rates inside Energy. Run `node --test tests/rules/food-upkeep.test.cjs tests/rules/fire.test.cjs tests/rules/cooks-migration.test.cjs` and `npx playwright test tests/browser/food-upkeep.spec.cjs`.

`actionDefinition("water")` grants the carrying bonus once per family; `storageCapacity()` grants capacity per completed copy. `equipmentProject()` and the existing stack prerequisite/cap guards own all new starts. `prestigePreview()` keeps up to X of each hut tier from active retention, then adds `floor(prospective current Organization / 4)` with Dry stone walls and `floor(prospective current Organization / 2)` with Timber frames, without a milestone-count cap or a milestone-10 override. Retained huts keep their oldest tiers and exact capacity; unfinished hut work always resets. The rule, stack, migration, reset and browser checks exercise these consumers together. Canonical formulas and the dev/prod cutover are in [civilization rules](civilization.md#cooking-upkeep-and-water-collection-096).

For Food capacity and material-price changes: run `node --test tests/rules/material-prices.test.cjs tests/rules/food-storage.test.cjs tests/rules/stack-buyables.test.cjs`, then the normal balance suite and material/Fire Chromium journeys. `storageCapacity()` owns every Food capacity contribution; `tests/rules/abundance-growth.test.cjs` checks how the larger capacity changes fullness without changing the growth curve itself.


For automatic milestone benefits: README -> [benefit contract](civilization.md#automatic-benefits-and-worker-selection-097) -> `organizationRewards[].benefits` / `milestoneBenefitAvailable()` in `js/civilization.js`. Runtime effect consumers and `validateData()` share that rule; purchase APIs and defaults omit the four retired flags. `migrateData()` removes validated pre-0.97 flags after the existing stack/fishing converter. Copy `tests/rules/milestone-benefits.test.cjs` for threshold, no-payment, paid-work/reload and atomic rejection checks. Run `node --test tests/rules/milestone-benefits.test.cjs tests/rules/early-milestones.test.cjs` and the `range-control`, `council` and `civilization` Chromium suites for scale geometry, canonical worker values and automatic unlocks. The balance policy reads canonical action/summary availability rather than old improvement flags.


For Organization payment changes: README -> `projects()` / `canStartProject()` / `startProject()` for non-spending buyable requirements, and `improvementDefinitions` / `upgradeView()` / `buyUpgrade()` for upgrade prices. Copy `tests/rules/food-buyables.test.cjs` and `current-coordination.test.cjs`; they exercise exact/below thresholds, saved peak versus held balance, cancellation/reload, multi-currency rejection without side effects and one-time Organization payment. The first Organization journey in `tests/browser/civilization.spec.cjs` verifies both labels, actual debits, retained construction and permanent milestones through the packaged browser/codec.


## Money and Time development (1.0.1)

README → civilization design → `resourceAvailable` / `caravanView` / `sendCaravan` / `supplyPurchase` / `tierThreePreview` / `tierThreePrestige` in `js/civilization.js` is the Money route. The view's `supplyQuantities` holds unpaid selections (zero clears that kind); `expeditionFunding` derives the combined Money/resource costs and incoming manifest from `tierThreePreview("money", quantities)`. Fund expedition passes those same quantities to `prestige`, which revalidates all Money and resource costs before spending or resetting. There are no separate Buy controls. Existing paid `trade.pending` supplies are credited once, with additional levels priced after them. `buySupply` remains the immediate purchase command for headless policies. `festivalView` / `festivalMultiplier` / `startFestivalChallenge` / `advanceTierThree` owns Time and leveled attempts. Commands enter through `js/components.js`; `index.html` reuses node panels, quantities, costs and native confirmation. View state owns purchase quantities and feedback only. `civ.trade` and `civ.festival` own canonical contracts; existing progress keeps nodes visible without bypassing milestone 10. No new layer or timer was added.

`occupiedWorkers` and manager/Council reservations count Merchants. `resetLowerLayers` clears physical work plus lower `best`/`total` so erased milestones and Council cannot revive. `prestigePreview` and actual commands share consequences. Normal trips/construction retain speed-adjusted snapshots. Caravans charge 100 Food per Merchant before Bigger wagons. `caravanView()` divides `caravanBaseSeconds()` by worker speed regardless of crew size. The `disabled` flag on Trade delegation blocks purchases and bonuses for new trips. Save validation still uses `delegationBonus()` to recognize earlier paid trips. Previously paid trips retain their original terms, including linear travel times. Detached migration drops retired choice/discovery fields; defaults add empty manifests and levels. A first Festival and milestone 10 are required before challenge entry. Challenge clocks keep advancing below milestone 10, while Time earning and all start/retry/finish actions wait for the milestone again. Active supplies and the previous Festival bonus continue affecting lower layers while their panels are locked. Save version 1.02 uses the same dev policy and storage path; the supply schema migration runs at detached codec ingress. See the [unlock correction evidence](money-time-unlock.verification.md).

Run `node --test tests/rules/trade.test.cjs tests/rules/festival.test.cjs tests/rules/tier01-saves.test.cjs`, then `npm run test:balance` and `npx playwright test tests/browser/trade-time.spec.cjs`. The tests use actual session/codec/guarded commands. Full required npm-test stages still apply. The browser server needs an unused isolated port; preserve any existing development server. No actual-user or screen-reader acceptance is inferred from Chromium.

`supplyDefinitions` / `supplyMaximum()` / `supplyPurchase()` own five ranges, initially capped at five levels and doubled by Supply depots, with initial prices of 1, 10, 100, 1,000 and 10,000 Money. Food/Water also quote 100 resource per level. `supplyUnlockDefinitions` / `supplyUpgradeView()` / `buyUpgrade()` own one-time 10/100/1,000 Money unlocks for retention/slots/speed; `trade.unlocks` persists them. The summary filters locked selectors and the generic upgrade grid renders those purchases. Bulk selection sums levels after already-paid pending counts. `settlementStart()` is shared by preview and actual lower/higher resets, adding 100 stock per active Food/Water level. `validateTierThreeData()` validates five counters and Boolean unlocks, including paid-level consistency. Pre-1.0 ingress adds zero stock counters and derives unlocks only from paid old manifests, without new charges or refills. Tests use an actual parent-codec export at 88e7251 in both migration modes. Run `node --test tests/rules/supply-unlocks.test.cjs`, the balance suite and `tests/browser/supply-unlocks.spec.cjs`; [verification](supply-unlocks.verification.json) maps requirements, current standards and observations.

The [quantity-control correction evidence](money-expedition-sliders.verification.md) records the original source, current standards hashes, combined-price boundaries and matched desktop/narrow layouts.

Festival challenges use the original Hindrance `.hChallenge` silhouette and six labeled states scoped by `.time-card` in `civ.css`. The `festivalCards` computed property in `js/components.js` derives the state and bottom-up progress fill from `festivalView()`; the ready card calls the existing Festival confirmation/command. The same browser journey checks card completion, cancellation, keyboard use and stationary controls at desktop/narrow widths. See the [design preview and evidence](design/festival-challenges.md).

For the current calendar and seasonal rules: README → [calendar/seasonal contracts](civilization.md#calendar-challenges) → `festivalTargets`, `challengeView`, `festivalView` and `seasonalEffects` in `js/civilization.js` → `tests/rules/festival.test.cjs`, `tier01-saves.test.cjs` and `tests/browser/trade-time.spec.cjs`. Calendar deadlines are literal simulated durations; goal `L²` and finite caps share one rules owner with entry, completion and save validation. Explicit predecessors keep Year independent of Spring and Month dependent on Year. Seasonal production, upkeep, storage and snapshot factors enter the existing economy owners; `step` retains the funded Cooking quote from before fuel is consumed. `migrateCalendarChallenges` runs only at detached codec ingress: dev retires replaced calendar progress, while prod rejects an unhandled preservation conversion. Existing field/version 0.99 and storage identity remain; Year is the additive current-default key. Run `node --test tests/rules/festival.test.cjs tests/rules/tier01-saves.test.cjs tests/rules/food-upkeep.test.cjs`, `npm run test:balance` and the trade/Time Chromium journey. The new balance sections explicitly grant post-entry milestone access; they prove earning/spending and reload/chunk parity under each constraint, not the unplayed rebuild prefix or every late-game level's reachability.

For retention supplies: `trade.active.retention` -> `prestigePreview()` -> `retainedBuyables` / `retainedEquipment` / hut-tier allocation -> `setBuyableLevel()` in the lower prestige command. The preview owns exact survivor counts, modifier-loss recalls, founder staffing and confirmation. Completed route retention uses the larger of milestone protection and the active supply floor; completed huts add the Timber allowance after the per-tier floor. Higher resets use `resetLowerLayers()` and clear all physical copies. Pre-1.01 codec ingress adds zero retention counters and a false unlock, preserving existing paid supplies, learned types and construction. An actual parent 1.0-codec fixture at ab3e830 exercises both migration policies and idempotent reload. Run `tests/rules/retention-supplies.test.cjs`, `tests/browser/retention-supplies.spec.cjs` and the earned-caravan/rebuilding balance continuation. [Retention evidence](retention-supplies.verification.json) records current hashes and results.


For Money caravan upgrades: README → [Money caravan rules](civilization.md#money-caravan-upgrades-102) → `tradeUpgradeDefinitions` / `tradeUpgradeView()` / `buyUpgrade()` → `caravanView()` and paid trip snapshots in `sendCaravan()`. `supplyMaximum()` supplies the same active-depot purchase cap to prices and UI; detached paid-manifest validation separately preserves valid contracts above reduced caps. `setCaravanRepeat()` and the end of `step()` use the existing guarded dispatch; there is no additional timer. `trade.upgrades` and `trade.repeat` persist through resets, with missing historical fields initialized at ingress. The 0–5 repeat queue uses the shared `range-control` in `js/components.js` and the existing Caravan heading in `index.html`; the locked panel retains stop access. Run `node --test tests/rules/caravan-upgrades.test.cjs`, the balance suite, and `tests/browser/caravan-upgrades.spec.cjs`. The actual 1.01-codec fixture checks paid-trip preservation under both save policies. `createCaravanUpgradePolicy()` and the five section predicates exercise earned Money at 5s/20s decision cadence; their explicit starting stock does not establish full-prefix reachability. [Verification](caravan-upgrades.verification.json) records revisions, requirements and checks.

Money upgrade layout: `upgradeGroups` in `js/components.js` derives three groups from the upgrade views in this order. Trade upgrades, Administrative upgrades, and Supply upgrades. `index.html` renders each with the shared purchase grid; narrow screens wrap within a group. Purchase commands and prices remain owned by the civilization rules. `advanceTierThree()` credits `craftingGuildRate()` once per simulated second via `addResource()` using the same `prestigeGain("craft")` as Develop Craft. Check `tests/rules/civic-administration.test.cjs` and `tests/browser/civic-administration.spec.cjs`.

Milestone ordering is owned by `organizationRewards`. Food/Hut queue commands, `orderStaffing()` and prestige unlock flags derive availability from its Work rosters benefit, so moving Overseers moves real staffing as well as the UI. Abundance and exploration retention follow the complete milestone row. Verify the 3/4 and 6/7 boundaries with `tests/rules/milestone-benefits.test.cjs` and the exact-four automatic-benefits journey in `tests/browser/civilization.spec.cjs`. See [swap evidence](milestone-swap.verification.json).

For Time challenge visibility: README → civilization.md (calendar/seasonal challenges) → `challengeStarted()` / `challengeView()` / `startFestivalChallenge()` in `js/civilization.js` → the Time cards in `ui/nodes/time.html`. `challengeView().visible` shows all seasons and reveals calendar challenges on predecessor entry. Both `unlocked`/`canStart` require one completed predecessor level plus Organization 10. Spring has no predecessor. Its first completion enables standalone Festivals. Active attempts keep Time visible while rebuilding. `festival.started` persists successful entries independently of completed levels; `migrateData()` initializes missing history from completed levels and the active attempt at detached codec ingress. Winter gates Year with the same reveal/start rules. Retained calendar history does not fabricate seasonal completions. The rule and `trade-time` browser suites cover the full chain, denied/cancelled starts, immediate reveal while rebuilding Organization, and save/reload. See [visibility verification](time-challenge-visibility.verification.json) for source hashes and check results.

For Shelter upgrades and Dancing firelight (1.03): README → civilization rules → `improvementDefinitions`, `housingProject`, `hutGrowth`, `firelightGrowth`, `prestigePreview` and `migrateData` in `js/civilization.js`. Growth help reads both live multipliers. The Shelter row follows the currency-ranked price order: Wattle, Dry stone, Chimneys, Timber; Fire owns Dancing firelight. Focused rules are `wattle-daub`, `chimneys`, `dancing-firelight` and `timber-frames`; the Wattle browser journey covers buying, building, growth help and reload. The actual 1.02 parent codec fixture preserves paid work and checks removed Mutual aid under both save policies.

Seasonal caps and Spring growth (1.03): `festivalTargets` caps each season at one, while `seasonalEffects().growth` feeds actual growth and its help. Deadline presence distinguishes calendar rewards from seasons; a finite cap alone must not grant calendar bonus or hide seasonal constraints. Pre-1.03 ingress clamps valid historical seasonal completions to one and retires capped retries without spending banked Time or rewriting the stored Festival multiplier. Current over-cap saves reject.

Upgrade order: `compareUpgradeCosts()` in `js/civilization.js` owns ascending price order for resource upgrades, Energy/Fire, Craft material knowledge and Money upgrades. Currency rank from cheap to expensive is Food, Water, Fire, Craft, Organization, Money, Time, Education. Compare the highest-ranked currency amount first (missing means zero), then each lower-ranked amount. Equal prices retain authored order. Ownership and affordability never change the sort key. Money sorts each of its three upgrade groups independently.

Water upgrade payments: Gravity-fed spring costs 2 Craft only; Emergency cistern costs 100 Water + 2 Craft + 1 Organization. Both unlock at held Organization 5. Buying the cistern can deactivate that milestone; learned upgrades remain owned. The current-coordination rules check exact/rejected debits and reload, and the upgrade-alignment browser journey checks price text and resulting order. The balance policy prioritizes the passive spring purchase before the cistern.

Fire burnout comes from `fireStatus()`. Each Fire above capacity adds 1 Fire/min to the existing quadratic loss and the high-heat penalty. Firebrick lining moves only the high-heat threshold. Sun still prevents all burnout. Tending gains increase with fullness up to capacity. `advanceFire()` reserves the quoted loss before Cooking. Energy shows the same total. The Fire and upkeep tests cover capacity crossings, decay, Cooking and reload parity. At 30 Fire with capacity 28, the Energy browser test checks 17 Fire/min of burnout and a one-second debit of 17/60 without tenders or Cooks.

Water collection: `setWaterWorkers()` owns the saved next-trip selection from 1 to `workerLimit()`; `actionDefinition()` multiplies each worker’s load (including containers and Carrying yokes), while `dispatch()` snapshots crew, duration and total reward. `index.html` uses the shared range control. Save 1.04 adds the selection through codec defaults (1); old in-flight Water snapshots and purchased yokes remain intact. `equipmentProject()` hides first-copy carrying text after completion. Run `node --test tests/rules/manual-water.test.cjs` and `npx playwright test tests/browser/manual-water.spec.cjs`.

Container balance. `storageCapacity()` grants 40/80/120 Food storage and 20/40/60 Water storage per completed basket, jar, or Copper vessel. `actionDefinition()` adds the matching Water carrying bonus once per tier, before yokes and crew multipliers. Existing counts immediately use these bonuses; saved stock and in-flight rewards stay intact. Base capacity, container storage and supply starting stock are separate. Focused checks: `node --test tests/rules/food-storage.test.cjs tests/rules/manual-water.test.cjs`.

Food tools: `equipmentStacks` advances Wooden spears to Copper knives and Digging sticks to Copper sickles at the current slot cap with Copper working. Sickles also require Cultivated fields. Existing copper counts and paid work remain valid even when the first tier is below that cap. Verify with `tests/rules/stack-buyables.test.cjs` and `tests/browser/materials.spec.cjs`.

Hunt balance: `actionDefinition()` applies Wooden spears to duration (÷1.1 per level) and the bigger-game crew (÷1.2 per level, rounded up once, minimum one), Hunt bigger game to reward (×2 per level) and rounded crew size (×1.5 per level), and Copper knives to reward (×1.5 per copy). Dispatch snapshots are immutable; save validation retains the unreduced route crew ceiling so previously dispatched larger crews remain valid. `tests/rules/food-buyables.test.cjs` covers individual effects, composition and active-trip preservation.


Expedition route selection (1.05): yellow controls select 0 through the purchased Explore farther afield or Hunt bigger game levels. Maximum follows future purchases; lower choices stay fixed, capped by retained ownership. `civ.routeLevels` stores null for maximum, otherwise the chosen integer. `setRouteLevel()` and `actionDefinition()` own next-trip quotes. The independent 1–5× Length mechanic and its Organization reward are retired; detached migration validates and removes old settings, preserving paid active snapshots. Hunt starts at 40 seconds before speed bonuses. Spear levels divide duration by 1.1 and the successively rounded bigger-game crew by 1.2, with one final round-up and a minimum of one worker. Bigger-game levels double Food yield. The left action stats show Current > Next separately for crew, total duration and yield only when changed; progress tracks the active countdown. Repeats dispatch the latest quote. Tests: route-selection rules/browser and food-buyables rules.

Separate purchase effects render on separate block lines through `effectLines()` in `js/components.js` and `.effect-line` in `civ.css`. Resource and Energy buyables/upgrades plus Craft knowledge share this presentation. Only effect separators are split; multiplication signs inside formulas, names, counts and costs are preserved. Names/effects stay at the top and costs at the bottom in every ownership state.

Food expeditions, Water collection and Money caravans render through the shared `job-row` registered in `js/components.js`. The component owns name, Current > Next stats, finite repeats, Send/Recall and progress. Callers provide canonical quotes and domain commands; a controls slot adds route levels or collector/Merchant selection. `caravanAction` adapts the caravan quote to the same row shape without changing its saved trip or duplicating dispatch logic. `tests/browser/shared-jobs.spec.cjs` verifies all three consumers and live next-trip changes at desktop/mobile widths.

Civil administration and Supply depots (1.07): `tradeUpgradeDefinitions` owns the permanent 500-Money Civic purchase; `prestigeGain` retains the canonical `organizationPopulationRequirement` and computes extra gain only when owned. `prestigePreview` applies that entire gain to retention and milestones. `supplyUnlockDefinitions` owns the 10,000-Money depot unlock; `emptySupplies`, `supplyMaximum`, `supplyPurchase` and `tierThreePreview` own the sixth type and atomic manifest replacement. Only active depots expand caps. Paid manifests validate against finite-price feasibility independently of purchase limits. `migrateData` introduces zero depot fields, retires the old fixed-cap flag under dev policy and preserves paid supplies/trips; prod rejects an unspecified conversion for an owned removed purchase. The actual 1.06 fixture is `tests/fixtures/civic-parent-v106.json`. Run `node --test tests/rules/civic-administration.test.cjs` and `npx playwright test civic-administration`; the balance suite compares Civic rebuilding and depot funding curves. Money groups Civil administration separately from Trade and Supply upgrades, with mechanics in attached help.

For bellows and base housing (1.14): `equipmentIds`, `equipmentStacks`, `materialDefinitions` and `equipmentProject()` register bellows in the ordinary Basic crafting path; `fireStatus()` applies its additive multiplier only to gross tender generation. `startingSettlement.shelter`, the resource defaults, `housingCapacity()` and reset previews include two permanent spaces. Building counts exclude the base. New settlements and prestiges start with two people. Starvation stops at one. `growthSettings` gives each Abundance curve a maximum +1. Existing `growthHelp` displays the effective Festival multiplier. Tests: `tests/rules/bellows-shelter-growth.test.cjs`, `abundance-growth.test.cjs` and `tests/browser/bellows-shelter-growth.spec.cjs`. The owner waived additional older-save compatibility work; existing ingress normalization remains bounded and current saves must round-trip.

`createJobRow()` owns queue-first DOM/keyboard order and white queue color before the caller's controls slot. Expedition level controls bind to the selected Food node color; Merchants retains its yellow color. Water has no repeat queue. Verify all consumers and checkbox/slider boundaries with `tests/browser/shared-jobs.spec.cjs`. Civil administration's description is “Gain the maximum available Organization on each prestige.” Its 500 Money price and canonical bulk-gain formula are unchanged.

Passive storage: `step()` credits spring and pipe production without a
storage clamp. `advanceFire()` likewise keeps continuous tender output above
displayed capacity. `canDispatch()` blocks manual and queued departures only
when the corresponding stock exceeds capacity or another requirement fails.
`advanceActions()` credits each full saved yield before consumption and losses. `trackerFacts()` reports these actual passive
rates; spoilage, seepage and burnout remain active. `storage-overflow.test.cjs`
and `storage-overflow.spec.cjs` cover dispatch limits, full returns, continuing passive production,
Fire overflow, save/reload and timing parity.

Persistent construction (1.09): `laborers` remains assigned and reserved
with the Laborers upgrade, even without `civ.project`. `setLaborers()`
works while idle. Reassignment, lower Council limits, workforce loss and
prestige can release Laborers. `buyProject()` owns start-or-queue card behavior;
`projectViews()` exposes `canBuild`/`willQueue`, while `startProject()` and
`queueProject()` remain explicit commands. `remainingProjectLevels()` limits reservations and lets `automaticOrders()` discard capped entries before dispatch. The existing FIFO keeps its five
unpaid pending entries and pays only at job start. `staffQueueHead()` reserves one available worker for an unstaffed head. `queueHeadPaused` remembers a manual zero until reassignment, head removal or reset. Active projects pause directly at zero. Targeted checks:
`node --test tests/rules/communal-work.test.cjs tests/rules/work-orders.test.cjs`
and `npx playwright test tests/browser/persistent-construction.spec.cjs`.

### Laborers and Water collectors (1.12)

Both use `workerLimit()`. `trimStaffing()` caps idle and active Laborers and the next Water selection. A dispatched trip keeps its crew and yield. Check total Population on reload. The header Work bar in `index.html` opens the queue on hover, tap or keyboard activation. Shelter owns the Laborer control and the Work queue upgrade. The Work queue and hut batches each keep their own five-job limit. Classrooms retain one teacher and five students. `renameSaveFields()` transfers staffing and upgrade ownership before either migration mode cleans up old keys.

Calculation tooltips use the smaller of 320px, 45% of the viewport height and the space beside the control. Wheel, touch, arrow keys, Page Up/Down and Home/End scroll overflowing text. The prestige help anchor follows the square button so short viewports can place details alongside it.
