# Wattle and daub verification

Owner-requested small feature on `codex/wattle-daub-growth`, based on
`docs/trade-time-plan` at `5264e315efa94b2654844a7b12b56cdc8c210026`.
The final owner direction is **1 Craft; linear +20% per completed hut**. The existing
Organization milestone 1 is a game reward, not a delivery-milestone acceptance.
The requested parent overrides the canonical-main default for this stacked PR.

## Behavior and research

Shelter sells Wattle and daub once for 1 Craft after milestone 1.
`1 + 0.20 * completedHuts` multiplies eligible growth: 1x at zero huts,
1.2x at one, 1.4x at two and 2.8x at nine. Every hut adds the same 20%;
starting housing, hut tier/capacity, unfinished construction and Population
provide no extra bonus. Abundance and Festivals multiply it. Food, Water and
housing gates remain authoritative. The existing upgrade/default/codec path
owns purchases, missing-field defaults, reload and reset behavior. Existing
owners remain owned without retroactive charges or refunds.

[English Heritage's Neolithic Ingenuity](https://www.english-heritage.org.uk/visit/inspire-me/ingenious/neolithic-ingenuity/)
describes Durrington Walls houses with interwoven stakes and chalk plaster.
This provides an early-housing theme without requiring fired bricks or metal.
The numerical growth curve is a game-design choice, not historical evidence of
population growth. Research was read during the owner's December 4 session.

## Initial delivery verification (historical; see follow-up below)

- Passed: five new rule tests cover locked/underfunded/duplicate purchase,
  exact payment and retained milestone access, hut counts and equal linear
  gains, actual growth/stacking, shortages/cap, both lower and higher resets,
  older missing defaults, codec reload and exact chunk parity.
- Passed after base synchronization: 47 focused rule tests covering the new
  upgrade, Abundance, Organization, Timber frames, early milestones, tier-three
  saves and the incoming milestone-ten gates.
- Passed: build, package integrity/template compilation, syntax and static
  lexical/type boundaries. Static sensitivity and real prestige-mutation
  sensitivity also passed; those contracts were unaffected by coefficient edits.
- Passed after base synchronization: 16 Chromium tests. The upgrade, existing
  interface-density and incoming Money/Time gate journeys check
  keyboard purchase, denied price, real hut completion, live Growth help,
  reload, empty-Food feedback and recovery, stable feedback and 200px purchases.
  The temporary runner changes only the loopback port to 4187 because another
  task already uses 4173; the committed Playwright configuration is unchanged.
- Passed: all 20 balance scenarios (`npm run test:balance`). The policy purchases the upgrade through `buyUpgrade` and records
  `wattle-daub`. The constructed MS1 section grants one basic hut, five people,
  100 Food/50 Water, MS1 and one Craft; it skips prefix reachability. A real
  purchase at the first 5s/20s check gives exactly 2.4 people of growth over 24
  game seconds, versus 2 unbuffed. 1s/5s/20s outer chunks produce identical
  codec results. Intended human pacing remains undecided. Full campaigns use
  legal active/regular commands and compare fixed/rough coverage and timings.
  The hearth scenario now checks its exact benefit at the observed Population,
  since faster growth may cross another ten-person threshold between checks.

Earlier square-root-candidate tier-three campaign times (fixed = rough, zero observed drift):
active Money-first 8440s, regular Money-first 10380s, active Time-first 8515s,
regular Time-first 10620s. These are synthetic observations, not timing targets.
The full `npm test` aggregate was not rerun; focused rules, complete balance and
the affected browser suites/checks above define the verified scope.

The human code-navigation exercise followed README -> developer guide ->
Shelter rules -> `improvementDefinitions`/`organizationRewards` -> `buyUpgrade`
-> `hutGrowth`/`supply` -> `advanceGrowth`, then the focused test above.
RC-01 through RC-08 are addressed by the existing owners, named derived state,
shared guards/defaults and behavior tests; no new I/O or saved multiplier exists.
The shared no-legacy-modes rule uses the current codec's additive false default,
without adding a parallel reader, writer or migration mode.

## Rendered user outcome and text placement

Start: fresh settlement, then earned MS1, held 1 Craft and sufficient
Food/Water. Outcome: purchase in Shelter, build a hut, observe 1.2x in Growth
help, save/reload and recover after a supply shortage. Evidence is synthetic
Chromium rendering and deterministic simulation; no installed/live-provider,
real-user usability or performance claim is made.

ID-01/02: the new purchase needs its own existing-grid button to make the
choice. Name, effect, price/Owned reuse its existing rows and fixed 200px height;
omission would remove the decision. Detailed mechanics and live multiplier
reuse the existing attached help, not a new header/status paragraph. The MS1
reward reuses its existing row. ID-03/05: keyboard/touch help and transient
feedback retain the shared component and reserved slot. ID-04: matched baseline
and candidate screenshots were inspected; no clipping or horizontal overflow.

Matched MS1 layout before/after and during purchase feedback:

| Viewport | Population-row height | Resource pane top | Build top/bottom | Change |
| --- | --- | --- | --- | --- |
| 1280x800 | 36px | 89px | 246.83 / 446.83px | 0px |
| 1920x1080 | 36px | 89px | 246.83 / 446.83px | 0px |
| 390x800 | 64px (wrap) | 131px | 286.83 / 486.83px | 0px |

The new button fits beside Timber frames even at 390px, so the task gains no
scrolling or navigation step. Fresh, progressed, working, shortage and recovery
states also use the existing density-suite fixtures. Raw local PNGs and matched
measurements remain in ignored `balance-results/wattle-*`; Playwright artifacts
remain in ignored `test-results/`. No build or personal-save artifacts are committed.

## Provenance

Current Orcha main was freshly fetched at
`efb03acc586c291ae57226ec7806fccfa9239fb2`; `standards_resolver.resolve` verified
the selected feature-workflow/catalog document hashes against that observation.
The explicit branch and new isolated worktree were created atomically; existing
worktrees and PR #30 were preserved. No duplicate PR existed. The default-off
coordinator was not activated. Publication is a new draft to the requested
parent, leaving merge, deployment and activation to their existing gates.

The following SHA-256 values record loaded documents. `project:` rows refer to
the exact selected project source above; other rows refer to the Orcha revision.

| Document | SHA-256 |
| --- | --- |
| `docs/agent-workflows/intent-routing.md` | `c4ff18bc2384906226de0221efeeb738eb7328ff288e8e87e1bb79ac0728ebc0` |
| `docs/agent-workflows/feature.md` | `52279cc4869aa56c9a40efe7c2e136177feb807053783039c3c4e7dfa95170b3` |
| `docs/standards/no-legacy-modes.md` | `913c1f945d15457cfcd3579bcef61fbe8f73757b57bc8e92dd9999181a834156` |
| `docs/standards/readable-code.md` | `fdd9cb4cf7af821d5a3ab5267020b7ce2b8ee93e76cc419ecc436e478655e58e` |
| `docs/standards/interface-density.md` | `7c5f172c947a6d1fd8f7e27627c6f4d96623f6727c7cb10089d1c5984739e31a` |
| `AGENTS.md` | `5ef1430ad42630c2168de888130d9b79c52de6238266d24a65567f6932fd927c` |
| `README.md` | `c0dee1151e0b9cdbd261d50a8bcfe7e1cba01051617bb99a0eaccc9c60930648` |
| `config/repositories.json` | `0b4072673f5de829c2d40336e4bae46c36bf11e9840fb47fca37a2c50dc19d82` |
| `standards/catalog.json` | `074b938595538af07e7d0e2f09f78c30719e924202ffea3433c37ce9006b03cd` |
| `docs/pr-development-coordination.md` | `348729670d7a9ee4b4e536dc6f4a4a4273fb29f0c3e91c5cfc363d73e4c2a849` |
| `docs/development-workflow.md` | `d2d74aea00b3ee1f6393ffe427732b0df19292772cacec0fb652285b746964a3` |
| `project:AGENTS.md` | `aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6` |
| `project:.orcha/repository.json` | `3ee3e026db97482932b422acf5278addb088063db4d1793144203ee970181236` |
| `project:README.md` | `66b5504011130ddb997dfc5f93c672c99908c1e9df6e90048294af672089de28` |
| `project:docs/developer-guide.md` | `eb28c03a4a9ec32b89c39b0fce888556c40c8ad308f8e583fb13b34790703b39` |
| `project:docs/!general-info.md` | `c533a40c8e2a7b7bd916c2a36ffd51756386e49ede5b07976c594156dfbb9662` |
| `project:docs/civilization.md` | `3f909975dc01eced92556432a9f3df180adca2c2a0317f14174d56f67b3c680e` |
| `project:docs/balance-testing.md` | `6763ae380975e7fc3647c9e74baf3dcf70bb606355a861a348694133816a71fe` |

Runtime source hashes after base synchronization:

- `js/civilization.js`: `b9234bab97f0ef65cee06419763ce7911a5b8e681590c2cc4f7ebdf2cabaaf9e`
- `js/components.js`: `7e88584afc949244bc1430283ebbb86199781fe9d625d5a1537b2a1a83c01f34`

## Base synchronization

The required post-commit fetch observed parent advancement to
`442c721e57cb8d66db368a3aac1e1645fc6c9d37` (PRs #36 and #37). The owned feature
was rebased cleanly onto it, preserving the original source above and incoming
Money/Time action gates. The effective root instructions/manifest are unchanged.
The incoming developer-guide contract was read; the augmented focused command
passed all 47 rules; all 16 affected Chromium journeys passed. Build, package
identity, syntax/static and the complete balance suite were rerun on the combined
source. The original local candidate was `d909971d8bae869bf47a611967a3411b0382099f`
before the clean rebase; the final PR records the published head/base pair.

Updated project-document SHA-256 values at this synchronized base:

| Document | SHA-256 |
| --- | --- |
| `AGENTS.md` | `aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6` |
| `.orcha/repository.json` | `3ee3e026db97482932b422acf5278addb088063db4d1793144203ee970181236` |
| `README.md` | `4d1f1c5339a4a6d255d8fa9b82f66aa2104824b1ef0d8a8a14550b7dd00b9aaf` |
| `docs/developer-guide.md` | `c2689342d87a8dc6ae37b20c519b13b196de49fbad3b2a30d36882d895eea60e` |
| `docs/civilization.md` | `b65688d2020ce1a1885c7f3ff318f932d7f0280b23a3120aa9ed15d529beec9f` |

## Owner follow-up: Craft price and linear hut scaling

Starting PR head: `b61994634fc6238206c157a0ffcff01c5abcc2f7`. The owner changed
the purchase to 1 Craft and the formula to `1 + 0.20 * completedHuts`. No new
saved state or migration path was added. The same dedicated branch/worktree
remains owned by this session; freshly fetched remote head and parent matched.
Orcha main was fetched again and remained
`efb03acc586c291ae57226ec7806fccfa9239fb2`; the feature resolver reverified the
same catalog document hashes recorded above. Root instructions, manifest, topic
index, readable-code/interface contracts and the relevant developer/Shelter
owners remain applicable. The existing milestone gate and upper reset rules
remain in effect. Earlier timing observations above belong to the previous curve.

Follow-up checks: 40 focused rules passed, including locked/underfunded Craft,
exact one-time Craft debit with Organization unchanged, equal hut increments,
tier-independent counts, actual growth, shortages, resets and codec/chunk parity.
Build, package/template integrity, syntax/static boundaries and diff checks passed.
The full balance suite and the two upgrade/eleven density browser journeys were
rerun; their final results are recorded below. The existing grid/help was reused
with shorter effect text and the Craft price in the same row. No new text row
or purchase-height change was introduced.

Loaded local document hashes for the follow-up's starting head:

| Document | SHA-256 |
| --- | --- |
| `AGENTS.md` | `aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6` |
| `.orcha/repository.json` | `3ee3e026db97482932b422acf5278addb088063db4d1793144203ee970181236` |
| `README.md` | `c4fff7d239776e362815da1ebd04b9224f34adabc66fe3ae8a29d5b42cd6d7fb` |
| `docs/developer-guide.md` | `385d5bb0feb408f3a775421093dbf027e9943be8d3cdf7a2f0abf2ddf5b6652a` |
| `docs/!general-info.md` | `c533a40c8e2a7b7bd916c2a36ffd51756386e49ede5b07976c594156dfbb9662` |
| `docs/civilization.md` | `e93b52dce2051122fd10825fd708642869e4c251636625889c8bd61b916872a4` |
| `docs/balance-testing.md` | `6763ae380975e7fc3647c9e74baf3dcf70bb606355a861a348694133816a71fe` |

Follow-up runtime source hashes:

- `js/civilization.js`: `db2bbacb8cca63e9d715cf6fdbb10189f990c6442fae1b3e34cda0ba3fd68f21`
- `js/components.js`: `cf57e97ca46fb997aa04a495c349f01476dc00e9869bbca7bb7f6073fe0d3a03`

Final follow-up results: all 40 focused rules, all 20 balance scenarios and all
13 Chromium journeys passed. The one-hut section gives exactly 2.4 people of
growth over 24 seconds (baseline 2), with identical codec state across 5s/20s
checks and 1s/5s/20s chunks. Legal fixed/rough campaign times match exactly:
Money-first active 8615s / regular 10460s; Time-first active 8515s / regular
10400s. These remain observations rather than accepted pacing targets. The
rendered narrow/desktop upgrade frames were inspected; purchase text fits the
existing height, keyboard purchase spends Craft, reload keeps ownership and
shortage recovery restores growth. No full `npm test` aggregate rerun is claimed.


## Parent-branch CI integration correction — 2026-12-04

The owner requested CI repair on `docs/trade-time-plan`, observed at
`9016522be918115636e89ae778c63a4c1b8d5539` (PR30 base `main@527793268cef254e55c91ac704bb41532d589319`).
[Run 47469520240](https://github.com/step3software/Prestige-Tree/actions/runs/47469520240)
failed its rules stage: `organization-progression.test.cjs` still expected only
`joinery` at milestone 1. The documented Wattle and daub feature correctly adds
`wattleDaub` to that milestone's upgrade list; its purchase remains in Shelter.

Reproduced the exact failure locally, then updated the strict expected list to
`['joinery', 'wattleDaub']`. The second milestone's empty list and all automation,
material, threshold, no-spend and duplicate-purchase assertions stay intact.
All nine Organization-progression and Wattle-and-daub tests pass together.
Only the stale expectation and this evidence changed; production behavior,
workflow gates and timeouts were not altered. The full rules/browser result is
verified on the published exact head and recorded in PR30 metadata.

Current Orcha `main` was resolved afresh to `efb03acc586c291ae57226ec7806fccfa9239fb2`;
its catalog resolver verified the applicable fix/readability contracts. Source
trace: developer guide -> civilization `organizationRewards` / `upgradeView` ->
Organization progression and Wattle-and-daub tests. No rendered implementation
changed, so local new layout evidence is not applicable. The actual PR base is
fetched again after the development commit and before publication.

| Governing document | Canonical Git SHA-256 |
| --- | --- |
| `AGENTS.md` | `5ef1430ad42630c2168de888130d9b79c52de6238266d24a65567f6932fd927c` |
| `README.md` | `c0dee1151e0b9cdbd261d50a8bcfe7e1cba01051617bb99a0eaccc9c60930648` |
| `config/repositories.json` | `0b4072673f5de829c2d40336e4bae46c36bf11e9840fb47fca37a2c50dc19d82` |
| `standards/catalog.json` | `074b938595538af07e7d0e2f09f78c30719e924202ffea3433c37ce9006b03cd` |
| `docs/pr-development-coordination.md` | `348729670d7a9ee4b4e536dc6f4a4a4273fb29f0c3e91c5cfc363d73e4c2a849` |
| `docs/agent-workflows/intent-routing.md` | `c4ff18bc2384906226de0221efeeb738eb7328ff288e8e87e1bb79ac0728ebc0` |
| `docs/agent-workflows/fix.md` | `5ccd0b047ab4f7afc906e3ab6a77c03eeda76b2f771ceb47322b4386e26c61c6` |
| `docs/standards/no-legacy-modes.md` | `913c1f945d15457cfcd3579bcef61fbe8f73757b57bc8e92dd9999181a834156` |
| `docs/standards/readable-code.md` | `fdd9cb4cf7af821d5a3ab5267020b7ce2b8ee93e76cc419ecc436e478655e58e` |
| `docs/standards/interface-density.md` | `7c5f172c947a6d1fd8f7e27627c6f4d96623f6727c7cb10089d1c5984739e31a` |


### Browser follow-up on the integrated head

After `43498b64875fa022c7c622d28464b814251a3160`, the complete rules stage
passed. [Run 47469986379](https://github.com/step3software/Prestige-Tree/actions/runs/47469986379)
then exposed one narrow Wattle journey failure (76 other browser journeys passed).
The test measured viewport bounds before focusing the purchase button. The CI
trace records HTML scrollTop 17 after native focus, exactly explaining the
banner's y-coordinate change from 62 to 45; the document layout did not move.

Focus and assert keyboard focus before taking the baseline, then retain the exact
before/after-purchase bounds comparison. No tolerance, skipped assertion, retry,
viewport change or production workaround was added. The ordinary 1280x800 and
390x800 journeys pass. An ignored diagnostic copy at 390x758 forces 18px of
native focus scrolling and also passes the complete purchase/build/reload/recovery
journey, establishing the adverse path that varies with platform font metrics.
The same current Orcha revision/hashes above govern this follow-up. Changed paths
are the browser test and this evidence; the final full-run result is in PR30.
