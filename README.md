# Civ Prestige Tree

Civ Prestige Tree is a settlement incremental game about allocating people to Food, Water, construction and Fire. Start with 5 people and housing for 8. Organization 1 unlocks basic huts; Craft starts at 12 people. Food and hut overseers unlock at Organization 3. Craft and Organization restart Population at five while preserving learned techniques and the exact physical buyables protected by earned milestones.

Council of Elders unlocks automatically at **nine lifetime Organization**. Its **Worker scale** on the **Organization node** selects 1–5× and reserves 1–5 actual Council workers. Food/Hut overseers and Fire tenders can then be assigned up to 5–25 workers separately; each overseer supports five repeats (125 at 25 workers). Work rosters activates automatically at milestone 3. Unsafe scale reductions explain what to lower first. Council staffing suspends to protect existing work and a recovery worker; the scale and queues remain saved. See [Council rules](docs/civilization.md#council-of-elders).

Equipment uses **three-copy tiers** on its relevant resource tabs. Crafting-tier copies require work only; every Clay copy costs 2 Craft and every Copper copy costs 3, including initial buyables in a family. Material knowledge, purchased once in Craft for 10/20/30 Craft, unlocks the next tiers or introduces new families. Three basic huts (+4 each), three thatched huts (+5, work only) and three brick huts (+6, 2 Craft each) provide 53 total housing. Improvements affect future purchases only: completed huts, baskets and cooking vessels keep their tier. Food storage, Water containers and Cooking vessels each share one stack button; other tool families have three copies priced by their material when it unlocks. Food capacity starts at 100. Woven food baskets add 20 each; earthenware food jars add 40 each. Shared hearths adds 50 storage per ten current people. Locked next tiers show a disabled requirement-only button. See [material and stack rules](docs/civilization.md#materials-and-equipment).

The yellow **Energy (E)** node sits left of Food. Open it for Fire, tenders, Cooks and cooking-vessel stacks. Fire unlocks at Organization 4. Cooks reserve 0–5 shared workers for up to 5× less Food upkeep (0 is off), pause first after Population loss and reset to 0 on prestige. The old Cooking purchase is removed without refund; Shared hearths costs 3 Fire. Fuel stores, Improved hearths, Charcoal clamps and wells remain removed. Cooking vessels reduce fuel costs and improve the Food-upkeep divisor. The spring supplements manual hauling; pipes improve its passive flow. [Fire and Water rules](docs/civilization.md#fire-capacity-tending-and-cooking) define the formulas.

The game retains the session-bound Modding Tree engine, Vue 3, Decimal arithmetic, dark theme and upstream attribution/licenses. Empty Food or Water causes accelerating losses after a grace period; one survivor can rebuild. Older Civ saves migrate into the current model without retroactive charges. Reaching Organization milestone 10 makes Money and Time available together. After either higher prestige or a challenge start, re-earn milestone 10 for both branches' actions and Time earning. Progressed nodes stay visible with their unlock requirement, retained supplies and Festival bonus. There are no branch-selection controls. Caravans cost 100 Food and 30 base seconds per Merchant, with 1–5 reserved Merchants earning Money. Active worker speed shortens travel. Select supplies and their total Money price, then Fund expedition to activate them. Time comes from free workers; Hold festival spends all Time for a replacement growth bonus. Both new prestiges reset every lower-layer upgrade, milestone, hut and job; the other branch’s currency/bonus remains. After the first Festival, challenges start fresh Time runs and have repeatable, increasingly costly levels. Their deadlines continue while Organization is rebuilt. Education/Culture stay hidden.

Timber frames is available in Shelter after Organization 1 for 2 Craft. It keeps up to one completed hut per two earned Organization milestones, rounded down on Craft and Organization resets, replacing its former housing bonus. Newly earned milestones count immediately; milestone 10 still keeps all huts and hut work. Version 0.9.1 converts old Timber frames housing while preserving counts, Population and paid work; retained huts keep their purchased tiers and exact capacity.

Fishing has been removed. Version 0.9.2 cancels old fishing trips/orders and river-trap construction, releases their workers and removes trap levels without compensation. Other saved progress is preserved. See [save migration](docs/civilization.md) and the [developer route](docs/developer-guide.md).

Route buyables require held Organization without spending it; paid upgrades spend their listed Organization cost. Prepared materials, Extended expeditions and Work rosters activate automatically at Organization 3. Abundance activates automatically at Organization 5. The spring unlocks at 6 and Farming at 7; milestones 8–10 stay in place. Baskets and jars each have three levels: only the first adds +10/+20 manual collection, while every level adds +10/+20 Water storage. Together they provide a 44-Water base load and up to 140 storage. Fire burns out at `0.1 + 0.9 * fullness²` per game minute while nonempty, with Cooking charged separately. See [verification](docs/fire.verification.md#cooking-upkeep-and-reserves-096).

## Play locally

From a dedicated worktree, use Node 24.22.1 and npm 11.19.1:

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:8000/. On Windows/macOS, `dev` builds once, watches the packaged HTML/JS/CSS and build tooling, then rebuilds and restarts the local server on changes. Refresh the browser after a rebuild. Stop with Ctrl+C. Generated `dist/` changes do not trigger another build. For a one-time build and preview, use `npm run build` followed by `npm run serve`. The static package contains its own Vue runtime; gameplay makes no external requests.

Run `npm test` for package integrity, syntax, lexical/type boundaries, sensitivity checks, deterministic economy/save/runtime/balance rules and Chromium journeys. Run `npm run balance -- --hours 4 --calibrate-minutes 240` for active and regular pacing observations: regular checks every 20 seconds throughout for manual equipment purchases and hauling. See the [balance guide](docs/balance-testing.md). Playwright requires its matching Chromium installation (`npx playwright install chromium`).

## Find and change the rules

- [Money and Time plan](docs/milestones/TIER01.md): the Money/Time loops, full resets, initial Festival curve and repeatable challenge levels; Money expedition milestones are deferred.
- [Craft materials and Water implementation plan](docs/milestones/MAT01.md): material rows, costs, research and migration; see the verification companion for implementation evidence.
- [Civilization design](docs/civilization.md): resource relationships, pacing coefficients, reset consequences and save isolation.
- [Developer guide](docs/developer-guide.md): actual owners, commands and focused checks.
- [CIV01 delivery scope](docs/milestones/CIV01.md), [preparation](docs/milestones/CIV01.preparation.json) and [verification](docs/milestones/CIV01.verification.md).
- [Agent instructions](AGENTS.md), [Orcha manifest](.orcha/repository.json) and [engine feature reference](docs/!general-info.md).

Civ uses `civ-prestige-tree` browser storage. The previous game's `ptr` saves are neither read nor changed. Export Civ saves through Settings to back them up. **Save migration is currently in dev mode**: keep content that still exists, drop removed content and unfinished removed projects, and give no refunds or replacement purchases. Loss between development versions is acceptable. Prod mode requires explicit, tested migrations to preserve meaningful progress and rejects unhandled content. Both modes reject malformed current data and protect failed loads. See [save migration policy and configuration](docs/developer-guide.md#save-migration-modes).

The canonical project source and PR target are `main` in `step3software/Prestige-Tree`, as selected by the owner, the manifest and Orcha's registry. The replacement was reconciled with `d7d260f`, including its AGENTS source correction and balance-testing workflow. Earlier milestone plans, preparations and verification/evidence files retain the branch names, revisions and hashes observed during those runs; their former source selections are historical, not current routing instructions. This source correction does not change native lifecycle authority. See the [branch correction evidence](docs/main-branch.verification.json).

Based on [The Prestige Tree](https://github.com/Jacorb90/Prestige-Tree) by Jacorb and Aarex and The Modding Tree by Acamaeda; original idea by papyrus. See [LICENSE](LICENSE) and [Prestige-tree-license](Prestige-tree-license).
