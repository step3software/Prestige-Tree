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

The owner chose reusable lemmas leading to proofs and craftable, equippable books.
Writing starts with five components with individual effects. Combine two for
**20 Written Knowledge** and equip the scroll to activate both benefits.
Science reveals milestones at a Knowledge threshold and checks held amounts
without spending them. The owner suggested 50 Fire and 1,000 Water.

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
three distinct next decisions: compose a scroll, attempt a proof, or inspect the
resource conditions of a revealed discovery. Study remains visible in the school
panel as the next conversion's input.

Include one small playable catalog per branch, explicit prices/prerequisites,
canonical saved ownership, recoverable attempts, compact UI and proportionate
balance coverage. Start with ten pairings, two proofs sharing a lemma and three
discoveries. Validate a legal route to each target before shipping.

Exclude new paper/ink/printing currencies, a second construction queue, arbitrary
text-proof grading, mandatory external math knowledge, infinite proof scaling,
auto-purchasing buyables, new higher tiers, orchestration/lifecycle changes,
merging and deployment. Do not sell back the existing persistent-worker or queue
fixes as new Knowledge rewards.

## Writing — compose, collect and equip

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

## Math — lemmas lead to proofs

Mathematical Knowledge opens problems. Try a lemma through settlement play,
then cite completed lemmas to finish a proof. No whole-settlement reset or quiz.
The prototype opens partway through Supply with Construction established.

| Lemma | Count after starting | Invalidating event |
| --- | --- | --- |
| Construction | Complete 8 new housing | Assign more than two Laborers |
| Supply | Generate 100 Water from spring and pipes | Dispatch a collection trip |
| Reserves | Add 40 Water capacity from new baskets | Start another kind of Water container |

| Proof | Knowledge gate | Premises | Permanent result |
| --- | --- | --- | --- |
| Sufficiency | 10 | Construction + Supply | +10% housing construction speed |
| Conservation | 30 and Sufficiency | Supply + Reserves | −10% population Water upkeep |

Show one active lemma. Check eligibility before starting, including no active
collection for Supply, no paid construction for building tasks and enough
remaining legal purchases. Preview blockers and allow a retry after rebuilding.
Pending queue entries count only if paid after entry. Evaluate restrictions on
automatic starts too. Fail on violations before awarding progress in that event.
Count gross passive Water actually generated, even above capacity, excluding
old stock, imports, manual returns and starting grants. Include offline ticks.

On failure or cancel, clear only the current attempt. Keep completed lemmas.
At the target, establish the lemma once. **Complete proof** checks both premises
and the Knowledge gate, records the theorem once and consumes neither premise.
Conservation starts half proven because it cites Supply again. Block overlapping
Time challenges and preview the end of an active attempt before prestige.
Save the active ID and counter separately from established and proven IDs.
Apply eligible speed bonuses multiplicatively, so Passion with Sufficiency
gives 1.10 × 1.10 = 1.21 times normal housing Work.

## Science: reveal first, then demonstrate readiness

Each definition has a stable ID, Scientific Knowledge reveal threshold, explicit
held-resource requirements, and a named reward. Before the Knowledge threshold,
hide the entry. Once visible, show the current/required values for its remaining
requirements and its reward. Do not hide a visible discovery merely because its
resource requirements are not ready.

All conditions must hold together in one committed game state. Award once,
automatically, without debiting Knowledge, Fire, Water or other requirements.
Never combine pre-reset Fire/Water with post-reset Knowledge when deciding an
award. Rendering must not mutate ownership; the rules evaluate committed commands,
simulation and loaded state. Once earned, record the milestone explicitly.
Earned discoveries persist with Knowledge.

| Discovery | Scientific Knowledge | Held together | Result |
| --- | --- | --- | --- |
| Controlled Combustion | 10 | 50 Fire | −10% Fire burnout |
| Hydraulics | 20 | 1,000 Water | +20% pipe output |
| Steam Power | 40 | 50 Fire and 1,000 Water | +15% Work rate |

The sample starts at 30. Gain 10 to reveal Steam Power. Raising Fire to 50,
letting it fall, then reaching 1,000 Water earns the individual discoveries
but leaves Steam Power unfinished. Restore Fire while holding the Water to earn
it. Both balances remain intact. Replace completed meters with the earned benefit.
Check every simulation step including offline progression. Apply rewards from
the next step and keep earned IDs unique on load. At first crossing, compare
unrounded values and avoid rounding an incomplete meter up to its target.

### Feasibility before choosing thresholds

These are calculations from the pinned rules, not playtest timing claims:

- At 50 Fire, burnout is `50² / 60 = 41.667 Fire/min`. With full fire fullness,
  three bellows give `2 × 1.75 = 3.5 Fire/min` per tender. Twelve tenders produce
  42/min, enough to cross 50 if the fire fullness reference is at most 50.
  Three Council workers permit fifteen tenders; population, upkeep and other
  staffing still need a legal funded route. Larger hut-based Fire references
  change fullness and must be included in calibration.
- With three of each Water container, storage is 410. Three clay and three copper
  pipes add 45 Water/min. At 20 Organization, 20 people and no old Education bonus,
  spring output is `8 / 2.2 + 45 = 48.636/min`; upkeep is `20 / 2.2 = 9.091/min`.
  At 1,000 Water, seepage is 590/min, giving a negative net rate. Waiting with
  ordinary storage cannot reach that goal from below.
- Eight of each container tier provide `50 + 8 × (20 + 40 + 60) = 1,010` storage.
  That requires five active equipment-slot supply levels above the base three,
  plus the actual materials, paid work and legal supply funding. Sufficient legal
  Water starting supplies are another possible route. Neither a console grant
  nor an assumption that overflow has no seepage proves reachability.

Preparation must run bounded legal scenarios around each chosen goal and verify
that the reward does not require itself. Preserve ordinary actions' storage cap
and the recently requested uncapped passive production.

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
| 1 — first Knowledge catalog | Define stable book/proof/discovery IDs and one authoritative effect model | `js/civilization.js`, current save codec, `docs/progression-ideas.md`; rule/save tests |
| 2 — Writing and Science | Implement ten scrolls and three discoveries with clear ownership, costs and reveal/earn states | Same rules owner; `js/components.js`, `index.html`, `civ.css`; resource boundary and atomic purchase tests |
| 3 — Math proofs | Implement three lemmas and two proofs with shared Supply | Rules-owned run/attempt state; complete/fail/retry/reset/offline/reload checks |
| 4 — balance and finish | Run legal seeded entry scenarios and a compact end-to-end Knowledge loop | `scripts/balance/` and focused balance/browser tests; keep CI paused until owner changes that instruction |

Knowledge-use state belongs to the existing schools, not Vue state or the old
Education currency. Purchases and completion commands validate on the canonical
owner, grant effects once, and leave state unchanged on rejection. The current codec defaults older saves to no books/proofs/milestones without discarding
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
- **KNOW01-AC04:** Science reveal depends on its Knowledge requirement; below that threshold it is hidden, and above it all other requirements and progress are visible.
- **KNOW01-AC05:** Each Science milestone earns only when Knowledge and all extra conditions coexist; neither Knowledge nor required resources are consumed, and awards occur once outside rendering.
- **KNOW01-AC06:** One lemma attempt tracks eligible events and supports explicit entry, failure, cancellation and retry without a settlement reset.
- **KNOW01-AC07:** Only new qualifying production counts. Both proofs cite Supply without consuming it. Each proof grants its effect once.
- **KNOW01-AC08:** Books, earned Science records, Math results and active attempts follow the explicitly chosen reset/persistence contract, including offline advancement and cancellation.
- **KNOW01-AC09:** Current and migrated saves retain currencies, paid classroom crews and progress, queues and owned effects; malformed/duplicate grants fail safely without replacing good state.
- **KNOW01-AC10:** Requirements/rewards cannot create self-unlocking loops or silently change held Organization/currency semantics. Every initial resource goal has a documented legal route.
- **KNOW01-AC11:** At 1280/390/320px the next eligible action and its cost/blocker are discoverable, controls have keyboard/touch labels, no horizontal clipping occurs, and temporary feedback does not displace controls.
- **KNOW01-AC12:** Focused rules, save, browser and bounded balance checks cover the chosen catalog. Plans do not claim unperformed checks or current CI results; CI stays paused until the owner says otherwise.

Reuse the existing school balance row and square prestige action. Add one compact
Library, Proofs, or Discoveries section below school operation, with short cards
and contextual help. Do not add a second hero currency header or a paragraph per
mechanic. Completed shelves/lemmas can collapse; current prices, goals, blockers
and failure consequences must remain visible before commitment. Current first
school actions remain reachable without an additional landing page.

## Implementation defaults and verification

Free swaps apply one scroll at a time. Mathematical Knowledge gates each proof
without spending. A prestige ends the active attempt. All earned results persist.
The live Math panel adds cancellation and shows all outstanding lemmas.
The standalone mockups remain an earlier design reference.

The Knowledge section in `tests/rules/balance-simulation.test.cjs` uses the
normal codec after seeding a rebuilt settlement with 20 Organization, 20 people,
40 Knowledge per subject, materials, a spring and pipes. Science starts with
funded extra slots, completed containers, 49 Fire and 990 Water. The policy
equips Passion and Sun, staffs the Council and Fire, builds huts and baskets,
and proves both theorems. No manual Water trips supply proof progress.

| Goal | Decision interval | Fixed observation | Rough observation |
| --- | --- | --- | --- |
| Conservation | 5 seconds | 70s | 70s |
| Conservation | 20 seconds | 140s | 140s |
| Steam Power | 5 or 20 seconds | 6s | 10s |

The four-second discovery observation difference is within one decision interval.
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
