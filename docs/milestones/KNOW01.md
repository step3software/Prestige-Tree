# KNOW01 — Give Knowledge three distinct uses

Implementation notes, 2026-12-14. Repository: `step3software/Prestige-Tree`.
Source: `ca01960352f4687bccf178e68ebe3b45008662ce`, the unmerged classroom/work
branch in [PR #52](https://github.com/step3software/Prestige-Tree/pull/52), itself
stacked on PR #33. The first catalog is implemented in PR #53.
CI remains paused. See [the structured plan](KNOW01.plan.json) and
[verification evidence](KNOW01.evidence.json).

The [shared School rules](../progression-ideas.md#school-tier) supersede the original separate schools and simultaneous conversion below. Current panels at 492 px with seeded progress include
[School](../mockups/knowledge/live-School.png),
[Writing](../mockups/knowledge/live-Writing.png),
[Math](../mockups/knowledge/live-Math.png),
[Science](../mockups/knowledge/live-Science.png).

## Owner direction and current behavior

Math uses reversible investments and permanent unlocks. The linked prototypes show the earlier design.
Writing starts with five components with individual effects. Combine two for
**20 Written Knowledge** and equip the scroll to activate both benefits.
Science checks cumulative production within a Tier 4 run and completed calendar challenges.

[Open the prototype from the checkout](../mockups/knowledge/index.html) or see
the [three panels together](../mockups/knowledge/schools.png). The comparison uses the game's style.css, interface.css and civ.css directly.
Keep the HTML in the checkout. Each preview includes the school header and
balances and omits the classroom grid for space. Expand Demo controls to simulate
events. Reload to restore the sample.
No live saves, timers or game economy are connected.

![Writing, Math and Science mockups](../mockups/knowledge/schools.png)

The first implementation uses the prototype's names, effects, thresholds and
single free-swap slot. These are tuning defaults. Bookbinding is future work.

Current rules already provide three founded schools, classroom Study, and a shared
Tier 4 conversion to Mathematical/Written/Scientific Knowledge. Their saved owners
are `player.civ.school.{math,writing,science}`; Knowledge is a nonnegative safe
integer. Study and Knowledge are separate. Current prestiges preserve founded
schools, paid classrooms and Knowledge; Tier 4 clears lower-layer progress.
PR #53 now displays Knowledge in the resource-tree footer.
The older hidden `education` resource and `knowledgeEffect()` are a different
mechanic: do not silently map the new currencies onto them.

## Outcome and boundaries

A player returns from a Tier 4 conversion, sees Knowledge on each node, and has
three distinct next decisions: compose a scroll, invest in Math, or inspect the
resource conditions of a revealed discovery. Study remains visible in the school
panel as the next conversion's input.

Include one small playable catalog per branch, explicit prices/prerequisites,
canonical saved ownership, permanent investments, compact UI and proportionate
balance coverage. Start with ten pairings, ten Math disciplines and three
discoveries. Validate a legal route to each target before shipping.

Exclude new paper/ink/printing currencies, a second construction queue, arbitrary
quizzes, mandatory external math knowledge,
auto-purchasing buyables, new higher tiers, orchestration/lifecycle changes,
merging and deployment. Do not sell back the existing persistent-worker or queue
fixes as new Knowledge rewards.

## Writing — compose, collect and equip

See [Writing formats and editions](../progression-ideas.md#writing-formats-and-editions) for current progression, costs and Keep effects. The original prototype below records the first design.

### Original scroll prototype

Start with all five components. Each is a reusable idea. Select any two distinct
ideas in either order. Preview the exact title, both bonuses and cost together.
Composing deducts 20 Written Knowledge once and shelves the scroll **unequipped**.
The player can inspect an owned pair without paying again.

| Component | Equipped effect | Applies to |
| --- | --- | --- |
| Passion | +10% Work rate | Construction work per tick |
| Sun | +15% Fire tending | Tender output before burnout |
| Recipe | −15% cooking fuel | Fire consumed by active cooking |
| Lamb | −10% Food upkeep | Population consumption after cooking |
| Tradition | Keep Organization milestones | All prestiges while equipped |

| Pair | Scroll |
| --- | --- |
| Passion + Sun | Passionate Entreaty to the Sun |
| Recipe + Lamb | Recipe for Roast Lamb |
| Passion + Recipe | A Feast for Two |
| Passion + Lamb | The Shepherd’s Love Song |
| Sun + Recipe | The Sundial Cookbook |
| Sun + Lamb | The Lamb of Dawn |
| Passion + Tradition | Oath of the Elders |
| Sun + Tradition | Rites of Sunrise |
| Recipe + Tradition | Family Recipes |
| Lamb + Tradition | The First Flock |

While a scroll containing **Tradition** is equipped, all Organization milestones
through 20 stay active across every prestige and Festival challenge start.
Writing required milestone 20 to found. Equipping restores those unlocks immediately.
Removing Tradition returns to held-balance gates and releases unsupported staffing.
Organization itself, Council capacity, payment checks and scaling follow ordinary rules.

One slot makes the library a choice. Equip *Recipe for Roast Lamb* while growing
the population. Swap to *Passionate Entreaty to the Sun* to rebuild and reach
50 Fire. The old scroll stays on the shelf. Its effects end at the swap.
Settle elapsed time under the old equipment first. Never recalculate earlier
production or change paid costs. Reject unknown, duplicate or unaffordable pairs
atomically. Save a sorted pair ID per scroll and validate the equipped ID against
ownership. Derive modifiers from the active ID on every rate calculation.

**Later books.** After collecting all ten (200 Knowledge total), unlock binding.
Select three distinct ideas to bind a book with three effects in the same slot.
Require all three corresponding scrolls as references and keep them on the shelf.
For example, Passion, Sun and Recipe become *The Hearthkeeper’s Almanac*.
Ten possible books give the library a second goal without adding inventory
management. Binding price and availability are outside the first release.

## Applied Mathematics

Start with Arithmetic. The highest total invested at once permanently unlocks
disciplines. For example, 10 points in Arithmetic unlock Geometry. Adding 15
in Geometry unlocks Algebra. Withdrawing all 25 leaves both available.
Moving the same 10 points repeatedly never counts as 25.

Investments are uncapped and refundable. Toggle **+** to
**−** on any discipline to withdraw. **1** moves one point. **10%**, **25%**,
**50%** and **All** use the unassigned balance for investments and that discipline's
balance for withdrawals, rounded down.

Each threshold activates at the listed investment and uses the entire balance.
Falling below that level switches it off. Each percentage is per invested point.
Separate multipliers multiply. A divisor of 0.5% means divide by 1 + 0.005 × points.

| Discipline | Total invested | Effects by threshold |
| --- | ---: | --- |
| Arithmetic | 0 | 1 Food and Water yield +1%, 20 expedition base +0.25, 50 expedition yield +0.5%, 150 upkeep divisor 0.5% |
| Geometry | 10 | 1 construction speed +1%, 25 Food and Water storage +0.5%, 75 housing +0.25%, 200 construction Work divisor 0.2%, 500 buyable capacity +1 per 100 |
| Algebra | 25 | 1 growth +0.5%, 30 worker speed +0.25%, 100 available workers +1 per 50 |
| Statistics | 50 | 1 Craft prestige +1%, 50 Crafting Guild cap +0.5%, 125 Guild income +0.25% |
| Economics | 75 | 1 Merchant payouts +0.5%, 75 caravan speed +0.25%, 150 provision cost divisor 0.1% |
| Calculus | 150 | 1 passive production +0.5%, 100 harvest speed +0.25%, 250 Time production +0.2% |
| Number Theory | 250 | 1 Organization prestige +0.1%, 150 Population requirement divisor 0.05%, 300 Study production +0.1% |
| Engineering | 400 | 1 construction speed +0.5%, 200 housing +0.2% |
| Probability | 600 | 1 expedition yield +0.5%, 250 Merchant payouts +0.25% |
| Applied Mathematics | 1000 | 1 worker speed +0.2%, 500 Study production +0.1% |

Paid trips and construction retain their starting quotes. Free any occupied bonus
workers before withdrawing the Algebra points that support them. Fractional
Organization carries between successful prestiges and fractional Study between
completed classes. Old saves receive previously paid discovery fees as unassigned
Knowledge once and retain access through their highest previously purchased discipline.

## Science discovery chains

See [the current discovery table](../progression-ideas.md#science-discovery-chains) for the six families, Tier 4 goals and rewards. The linked prototype predates these chains.

## Mario fork review and what to reuse

Reviewed `AngryStar6K/The-Mario-Maker-2-Tree`, default branch `0.7update`, at
`4dc77ee4df381b7c247681172f25abacca5bca2b`; `js/layers.js` Git blob
`0eb732fd8867e43d10c338f9e787e9f6cc2b7080`, verified against downloaded bytes.
This is read-only reference material, not authority to change this project.

- [Coin buyables](https://github.com/AngryStar6K/The-Mario-Maker-2-Tree/blob/4dc77ee4df381b7c247681172f25abacca5bca2b/js/layers.js#L2362): distinct purchases unlock through other layers and scale by owned count. Reuse dependency-driven catalog progression; named finite volumes will feel more like a library than copying its exponential buyable formulas.
- [Goombas challenge](https://github.com/AngryStar6K/The-Mario-Maker-2-Tree/blob/4dc77ee4df381b7c247681172f25abacca5bca2b/js/layers.js#L2672): a gain restriction, scaling goal, three-completion limit and cross-layer reward. This supports finite proof progression, but the portfolio is our proposed alternative, not a feature found in that fork.
- [Invincible Star challenges](https://github.com/AngryStar6K/The-Mario-Maker-2-Tree/blob/4dc77ee4df381b7c247681172f25abacca5bca2b/js/layers.js#L3231): one completion can unlock the next challenge; entry can reset a specific resource. Reuse explicit prerequisites and clear entry consequences, not hidden resets.
- [Fire Flower milestones](https://github.com/AngryStar6K/The-Mario-Maker-2-Tree/blob/4dc77ee4df381b7c247681172f25abacca5bca2b/js/layers.js#L2934): milestone rewards affect earlier purchases/unlocks. Cross-branch rewards can make Science consequential. Do not import auto-buying, which conflicts with this project's manual-buyable direction.

Avoid the fork's giant-number scaling, sprawling dependency web and unrelated
currencies. No fork code is copied or executed. These observations are source
review, not a claim of a live Mario playthrough or a pacing evaluation.

## Implementation order and technical owners

| Slice | Work | Owners and checks |
| --- | --- | --- |
| 0 — requested node fix | Show each school's Knowledge on its node; keep panel Study unchanged | `index.html`; targeted three-school display/conversion/reload journey |
| 1 — first Knowledge catalog | Define stable book/discipline/discovery IDs and one authoritative effect model | `js/civilization.js`, current save codec, `docs/progression-ideas.md`; rule/save tests |
| 2 — Writing and Science | Implement scrolls and discovery chains with clear ownership, costs and reveal/earn states | Same rules owner; `js/components.js`, `index.html`, `civ.css`; resource boundary and atomic purchase tests |
| 3 — Math | Allocate Knowledge across ten disciplines | Check quotes, payments, effects, reset and reload |
| 4 — balance and finish | Run legal seeded entry scenarios and a compact end-to-end Knowledge loop | `scripts/balance/` and focused balance/browser tests; keep CI paused until owner changes that instruction |

Knowledge-use state belongs to the existing schools, not Vue state or the old
Education currency. Purchases and completion commands validate on the canonical
owner, grant effects once, and leave state unchanged on rejection. The current codec defaults older saves to no books/investments/milestones without discarding
Knowledge, classrooms, paid work or queues. Follow the current dev/prod policy.

Important preparation finding: current active classroom `study` also determines
student crew size, and UI duration comes from the current class quote. Any reward
that changes Study payout or semester duration needs separate immutable paid
crew/reward/duration snapshots and migration tests first. Prefer no classroom
payout/speed reward in the first catalog rather than silently changing active
classes. A next-class cost discount does not reprice classes already paid for.

## Acceptance and verification

- **KNOW01-AC01:** Math/Writing/Science node amounts are their matching Knowledge balances before/after conversion and reload; school panels still show Study and Knowledge separately.
- **KNOW01-AC02:** Five reusable components form ten distinct pairs. Compose charges 20 Written Knowledge once per new pair. Invalid, reversed duplicate and unaffordable purchases leave state unchanged.
- **KNOW01-AC03:** A crafted scroll stays in the library. Only equipped effects apply. Swapping removes both old effects and preserves progress already earned.
- **KNOW01-AC04:** Held Knowledge plus Study previews a discovery only after its parent in the same family is earned. The first discovery in each family has no parent. Reaching the threshold with Knowledge reveals the additional requirements and progress.
- **KNOW01-AC05:** Each Science milestone earns only when Knowledge and all extra conditions coexist; neither Knowledge nor required resources are consumed, and awards occur once outside rendering.
- **KNOW01-AC06:** Disciplines unlock automatically at total investment milestones and stay available after withdrawals and reloads.
- **KNOW01-AC07:** Investing and withdrawing change bonuses immediately. Paid trips keep their original rewards.
- **KNOW01-AC08:** Books, Science records, Math investments and fractional Organization survive resets and reloads.
- **KNOW01-AC09:** Current and migrated saves retain currencies, paid classroom crews and progress, queues and owned effects; malformed/duplicate grants fail safely without replacing good state.
- **KNOW01-AC10:** Requirements/rewards cannot create self-unlocking loops or silently change held Organization/currency semantics. Every initial resource goal has a documented legal route.
- **KNOW01-AC11:** At 1280/390/320px the next eligible action and its cost/blocker are discoverable, controls have keyboard/touch labels, no horizontal clipping occurs, and temporary feedback does not displace controls.
- **KNOW01-AC12:** Focused rules, save, browser and bounded balance checks cover the chosen catalog. Plans do not claim unperformed checks or current CI results; CI stays paused until the owner says otherwise.

Reuse the existing school balance row and square prestige action. Add one compact
Library, Applied Mathematics, or Discoveries section below school operation, with short cards
and contextual help. Do not add a second hero currency header or a paragraph per
mechanic. Completed shelves can collapse; current prices, goals, blockers
and failure consequences must remain visible before commitment. Current first
school actions remain reachable without an additional landing page.

## Implementation defaults and verification

Free swaps apply one scroll at a time. Math investments persist across prestiges.
The standalone mockups remain an earlier design reference.

The Knowledge section in `tests/rules/balance-simulation.test.cjs` uses the
normal codec after seeding a rebuilt settlement with 20 Organization, 20 people,
40 Knowledge per subject, materials, a spring and pipes. Science starts with 4,999 Fire generated this run. The simulation checks Charcoal at both decision cadences. The Science rules tests separately cover all six families, reset boundaries, processing, herd growth and calendar entry.

These scenarios isolate late-game transitions. The path from a fresh settlement
to the fixtures and a target pacing range remain unmeasured.

## Documentation/navigation assessment

The README School route and `docs/progression-ideas.md` are the useful entry points;
the developer guide maps current commands and state ownership. Existing TIER01
artifacts are historical Money/Time evidence, not the current Knowledge spec.
The School topic links to this spec and its structured companion.

The main risks are confusing old Education with school Knowledge, treating earlier
Writing ideas as fully specified, and reading old reset/tuning artifacts as current
rules. Keep those distinctions explicit rather than reorganizing unrelated docs.
This is a qualitative source assessment; no navigation-time measurement is claimed.
