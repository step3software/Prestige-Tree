# KNOW01 — Give Knowledge three distinct uses

Draft implementation plan, 2026-12-14. Repository: `step3software/Prestige-Tree`.
Source: `ca01960352f4687bccf178e68ebe3b45008662ce`, the unmerged classroom/work
branch in [PR #52](https://github.com/step3software/Prestige-Tree/pull/52), itself
stacked on PR #33. This is a design draft, not milestone enrollment or approval.
The requested node display correction is an authorized small implementation;
the new Knowledge mechanics remain planning-only. CI remains paused; use targeted
local checks. Machine-readable companion: [KNOW01.plan.json](KNOW01.plan.json).
Source pins and document hashes: [KNOW01.evidence.json](KNOW01.evidence.json).

## Owner direction and current behavior

The owner requested uses for the three existing Knowledge currencies: Science as
milestones, Math as proof-themed challenges (with alternatives invited), and
Writing as purchases that feel like writing books or building a library.
Science entries reveal when their Scientific Knowledge requirement is met, then
need their other requirements to be obtained. The owner explicitly confirmed
that resource requirements **check held amounts without spending them**.
50 Fire and 1,000 Water are owner examples, not approved Knowledge thresholds,
reward values, or a demand that both conditions belong to the same milestone.

The owner asked for more detail about proof projects, not to adopt that alternative.
Math challenges remain the baseline; the proof portfolio below is a recommendation.
Prices, effects, reset behavior of new rewards, and specific objectives below are
proposals unless explicitly identified as owner decisions.

Current rules already provide three founded schools, classroom Study, and a shared
Tier 4 conversion to Mathematical/Written/Scientific Knowledge. Their saved owners
are `player.civ.school.{math,writing,science}`; Knowledge is a nonnegative safe
integer. Study and Knowledge are separate. Current prestiges preserve founded
schools, paid classrooms and Knowledge; Tier 4 clears lower-layer progress.
The resource-tree footer currently shows Study, which the owner wants corrected.
The older hidden `education` resource and `knowledgeEffect()` are a different
mechanic: do not silently map the new currencies onto them.

## Outcome and boundaries

A player returns from a Tier 4 conversion, sees Knowledge on each node, and has
three distinct next decisions: publish a volume, attempt a proof, or inspect the
resource conditions of a revealed discovery. Study remains visible in the school
panel as the next conversion's input.

Include one small playable catalog per branch, explicit prices/prerequisites,
canonical saved ownership, recoverable attempts, compact UI and proportionate
balance coverage. Start with two books, one theorem/proof, and the two owner-example
Science goals after checking their legal progression paths. Expand only after
that vertical slice is understood.

Exclude new paper/ink/printing currencies, a second construction queue, arbitrary
text-proof grading, mandatory external math knowledge, infinite proof scaling,
auto-purchasing buyables, new higher tiers, orchestration/lifecycle changes,
merging and deployment. Do not sell back the existing persistent-worker or queue
fixes as new Knowledge rewards. No new reward or tuning value is implemented by
this planning task.

## Writing: published books become a library

Recommendation: finite, individually named volumes rather than an endless upgrade
with a changing level number. Spend **Written Knowledge** on **Publish**. The
unwritten cover becomes a permanent spine on the collected shelf. Select/focus a
spine to inspect its benefit; the operating view needs title, price, prerequisite,
benefit and ownership, not paragraphs of fictional text.

Organize volumes into small collections such as Practical Manuals, Civic Records
and Scholarly Works. A sequel can require an earlier volume; the player chooses
which collection to develop first. Completing a collection binds an indexed set,
with a visible `2 / 3 volumes` summary and a separately specified benefit.
Do not render a second full copy of owned upgrade cards beside the shelf.

Illustrative titles and reward directions, **not accepted prices/effects**:

| Volume | How it feels like a book | Candidate use |
| --- | --- | --- |
| The Builder's Handbook | First practical manual; opens later technical volumes | A modest permanent construction benefit that helps rebuild after Tier 4 |
| Registers of the Settlement | A civic record, followed by later chronicles | The earlier owner idea of retaining Organization milestone benefits, with exact benefits and reset boundaries decided first |
| A Grammar of Instruction | A teaching text collected by the schools | A discount on future classroom Money/Time costs, without repricing paid classes |

First editions would be one-time purchases. A later edition can be an explicitly
named sequel with its own effect, not a silent exponential repeatable.
Repeatable editions are an alternative for D2. No manuscript timers or new Work
queue are needed for the first purchase-based slice.

The earlier Writing/milestone-retention idea is real source direction, but its
details are unresolved. Keeping a named milestone benefit is not the same as
granting held Organization. Existing purchases and thresholds must still use
actual currency unless a separate rule explicitly changes them. D4 chooses the
first reward family; preparation must name every retained benefit and reset.

## Math: proofs through play

### Baseline: challenge runs

Use named propositions rather than generic challenge numbers. Knowledge reveals
an attempt; entering presents the exact lower-layer reset and constraints, the
goal, and the permanent theorem benefit. A candidate Proof by Construction asks
the player to build enough housing with a small builder budget. One finite
completion per proposition is a suitable first slice; deadlines and escalating
repeats are not implied. Failure/cancel must release the active constraint and
never award a partial theorem. The existing Time challenge engine offers patterns,
but its Time spending, Festival deadline and reward model are not Math rules.

### Recommended alternative: a proof portfolio

A proof project is a small graph of reusable lemmas. Explicitly start a lemma,
demonstrate its claim through settlement play, then combine established lemmas
into a theorem. Knowledge gates which problems can be attempted; the recommended
first version checks Mathematical Knowledge rather than spending it. This gate
and any fee still need final tuning/confirmation before implementation.

Example **Theorem of Sufficiency**, with candidate goals:

1. **Construction lemma:** create eight new housing while assigning at most two
   builders. Start with no paid construction already active; only new completed
   housing after the attempt starts counts.
2. **Supply lemma:** produce 100 new Water without collection trips. Start with no
   active collection; spring and pipes can supply the evidence. Count credited
   production, not starting stocks, imports, or prestige supply grants.
3. With both lemmas established, **Establish theorem** records the theorem and
   grants its specified benefit once. Lemmas are cited, not consumed.

The recommended portfolio lets a player keep established lemmas across attempts
and reuse them in later theorems. One active lemma at a time gives a clear task.
Starting a lemma does not reset the whole settlement. Breaking its visible
constraint fails that lemma attempt; retry clears only that attempt's counters.
Previously established results remain. A later Proportions theorem could reuse
the Supply lemma and add a new ratio obligation; this is future content, not a
commitment to an unbounded graph.

This is an in-game proof of a claim, not a request to type a mathematical proof
or answer a quiz. The graph, named premises and reusable conclusions give it the
proof identity. A text/algebra puzzle format would need curated puzzles and an
additional design decision; no LLM grader is proposed.

Proof projects reduce repeated rebuilding and distinguish Math from existing Time
reset challenges. Challenge runs provide a stronger clean-start test. D1 records
that tradeoff; the owner has not chosen between them yet. If a lower/higher reset
occurs during a project, recommend ending the current attempt while preserving
established results; preview that consequence before reset. Do not combine active
Time and Math run constraints silently. D3 covers persistence of earned rewards.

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
Permanent retention with Knowledge is recommended, but remains D3.

| Draft discovery | Required Knowledge | Additional held requirement | Candidate reward direction |
| --- | --- | --- | --- |
| Controlled Combustion | To tune; reveal gate only | 50 Fire | A new Fire efficiency or output benefit |
| Hydraulics | To tune; reveal gate only | 1,000 Water | A pipe/Water benefit or a later technical unlock |

No exact Knowledge cost or reward magnitude is invented here. Requirements may
later be combined, but the first catalog need not require 50 Fire and 1,000 Water
simultaneously. Existing held-resource definitions should be shared between the
visible counters and the authoritative award check.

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
| 1 — first Knowledge catalog | After D1–D4/effects are resolved, define stable book/proof/discovery IDs and one authoritative effect model | `js/civilization.js`, current save codec, `docs/progression-ideas.md`; rule/save tests |
| 2 — Writing and Science | Implement two books and two discoveries with clear ownership, costs and reveal/earn states | Same rules owner; `js/components.js`, `index.html`, `civ.css`; resource boundary and atomic purchase tests |
| 3 — selected Math format | Implement one proof or one two-lemma theorem, not both formats | Rules-owned run/attempt state; complete/fail/retry/reset/offline/reload checks |
| 4 — balance and finish | Run legal seeded entry scenarios and a compact end-to-end Knowledge loop | `scripts/balance/` and focused balance/browser tests; keep CI paused until owner changes that instruction |

Knowledge-use state belongs to the existing schools, not Vue state or the old
Education currency. Purchases and completion commands validate on the canonical
owner, grant effects once, and leave state unchanged on rejection. A future save
revision must default older saves to no books/proofs/milestones without discarding
Knowledge, classrooms, paid work or queues. Follow the current dev/prod policy.

Important preparation finding: current active classroom `study` also determines
student crew size, and UI duration comes from the current class quote. Any reward
that changes Study payout or semester duration needs separate immutable paid
crew/reward/duration snapshots and migration tests first. Prefer no classroom
payout/speed reward in the first catalog rather than silently changing active
classes. A next-class cost discount does not reprice classes already paid for.

## Acceptance and verification

- **KNOW01-AC01:** Math/Writing/Science node amounts are their matching Knowledge balances before/after conversion and reload; school panels still show Study and Knowledge separately.
- **KNOW01-AC02:** A Writing purchase quotes Written Knowledge and its exact effect; locked/unaffordable/repeated requests make no changes, and a valid purchase spends once and adds one named volume.
- **KNOW01-AC03:** Published books remain inspectable as a library; series prerequisites and any collection effect use canonical ownership and do not duplicate a full owned-card grid.
- **KNOW01-AC04:** Science reveal depends on its Knowledge requirement; below that threshold it is hidden, and above it all other requirements and progress are visible.
- **KNOW01-AC05:** Each Science milestone earns only when Knowledge and all extra conditions coexist; neither Knowledge nor required resources are consumed, and awards occur once outside rendering.
- **KNOW01-AC06:** The chosen Math format has explicit entry, progress, constraint, success, failure, retry and reset semantics. The other format is not implemented incidentally.
- **KNOW01-AC07:** If portfolio is chosen, only new eligible actions/production count after starting a lemma; starting grants no stale credit, failed attempts grant no theorem, and established lemmas can be reused without consumption.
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

## Decisions still needed

- **D1 — Math:** retain baseline constrained challenge runs, or adopt proof projects with reusable lemmas? Recommend the portfolio; the owner requested explanation but has not selected it.
- **D2 — Writing form:** one-time named volumes/collections, or repeatable editions from the beginning? Recommend one-time volumes first.
- **D3 — Persistence:** keep books, established Math results and earned Science records with Knowledge through every current prestige, or clear some on Tier 4? Recommend keeping earned results; current attempts can end on reset.
- **D4 — First Writing benefits:** define the earlier Organization-milestone-retention idea as the first book family, or start with narrower construction/class-cost benefits and defer that retention design? Recommend explicitly designed civic records, without granting fake Organization or reopening existing baseline worker/queue behavior.

Science's held-resource/no-spend answer is settled and must not be re-asked.
Knowledge thresholds, book prices and exact reward values remain tuning work,
not owner answers inferred from these examples. Complete preparation only for
the resolved slice; this planning request does not implement the three catalogs.

## Documentation/navigation assessment

The README School route and `docs/progression-ideas.md` are the useful entry points;
the developer guide maps current commands and state ownership. Existing TIER01
artifacts are historical Money/Time evidence, not the current Knowledge spec.
No Knowledge-use plan existed at this source. Link this single spec from the
existing School route and topic document, with this JSON as its companion.

The main risks are confusing old Education with school Knowledge, treating earlier
Writing ideas as fully specified, and reading old reset/tuning artifacts as current
rules. Keep those distinctions explicit rather than reorganizing unrelated docs.
This is a qualitative source assessment; no navigation-time measurement is claimed.
