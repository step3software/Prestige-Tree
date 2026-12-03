# Compact gameplay: implementation evidence

Owner request: reduce unnecessary UI text, prioritize vertical space, put all
Population information in one compact desktop row, recheck workflows, and push
separate game/process PRs. This change implements that game scope on isolated
`codex/compact-gameplay-ui`, from main
`44c1814232dd495dec3912af87a710d0c3d65d68`, with verified branch writer protection.
The initial review used `27d2495`; main published permanent milestones and Craft/Fire
content during the task. The branch was reconciled with that owner-authored source
before publication, preserving its v0.9 rules, save behavior and verification.
No merge, deployment, save conversion, new content or balance change is included.

## Before and after

Matched synthetic Chromium fixtures; CSS pixels, at top of page with help closed.
Historical baseline was captured from initial main `27d2495`; candidate uses the unchanged locked
Vue/runtime and real package/commands in a fresh browser context, never a user save.

| Fixture | Before | After |
| --- | ---: | ---: |
| Fresh Food, 1280×800: gameplay top | 238 | 88 |
| Fresh Food after Save: gameplay top | 283 | 88 |
| Fresh Food after Save: Gather control top | 858 | 163 |
| Established Shelter, 1280×800: population height | 202 | 36 |
| Established Shelter: document height | 2372 | 800 |
| Last survivor, 1908×736: gameplay top | 519 | 88 |
| Last survivor, 390×844: gameplay top | 777 | 146 |

Desktop acceptance checks cover 1280×720, 1280×800 and 1920×1080: population row
at most 40 px, masthead at most 44 px, gameplay begins by 96 px, and Gather/Build
fully inside the first viewport. Narrow checks include 390 and 320 CSS px; rows
wrap and the operating panel precedes the resource tree. Hover expansion of large
buttons is disabled because it caused horizontal overflow, retaining theme/glow.

## Copy and added-row review

| Area | Disposition and preserved decisions |
| --- | --- |
| Header | Reuse one Population/capacity/growth/Abundance/worker/shortage row. Delete hero, stock advice and separate shortage panel. Current depleted resources, loss timer/count or protected survivor and Food/Water actions remain. |
| Save feedback | Reuse a fixed existing header slot. Saved/Unsaved/Copied stays visible; full outcome/recovery is attached help, with announcements. Success and failure do not shift gameplay. |
| Temporary worker warning | Reserve a compact feedback slot below the expedition button in all states. Showing and clearing “Needs free workers” cannot shift that button or the neighboring statistics. A regression checks their complete rectangles before/during/after at desktop and narrow widths. |
| Resource/actions | Remove descriptions, decorative eyebrows, duplicated stock labels and permanent mechanic paragraphs. Combine rates and labor; keep actual crew, duration, yield, current worker blocker and action. |
| Staffing/repeats | Reuse their rows beside operating controls; preserve PR #14 names, min/max guards and finite counters. Optional reservation, snapshot and repeat-zero explanations move to hover/focus/tap help. |
| Construction | Relocate the existing active construction row from the footer to the operating panel across resource selections. Existing row shows progress, builder, Cancel and loss of work and paid resources. Recall loss is in the existing action row. No new confirmation step. |
| Purchases | Use existing buttons for short numeric effects/costs/levels/owned state. Original descriptions remain attached help. No permanent construction/upgrades instruction rows. |
| Hearths | Current Fire-scaled Food storage/income modifiers join Food's existing rate row; Shelter retains the owned upgrade and its concise effect. |
| Prestige/milestones | Remove repeated currency lessons; preserve actual derived reset/keep consequences and confirmation. Milestone rows retain requirement/name/active state; detailed rewards use attached help. |
| Footer/settings/settlements | Remove slogans and obvious explanation. Keep actual actions, current save identity and full attribution/version in About. |

No new standing explanatory paragraph remains on Food/Shelter or shortage chrome;
the cleanup exceeds the planned 75% reduction of that prose. Necessary effects,
costs, labels, current state and consequential reset information are retained,
not counted as explanatory clutter. Feedback uses reserved slots, including activity/offline results below the operating controls, so temporary text never pushes permanent elements. No new explanatory text row was needed: helper
content is out of flow; statuses, effects and loss qualifiers reuse existing rows.

## Workflow verification

37 Chromium journeys cover the current source: 27 Civ journeys (presentation
assertions updated), three Fire journeys, two material journeys and five density/help
regressions. They cover fresh
play, actual dispatch/build/purchases and debits, busy/overbooked workers, permanent earned milestones and held-balance
prestige requirements, finite Food/Hut queues, current work finishing after zero,
prestige preview/cancel/confirm, shortage countdown/recovery, save/reload/import
rejection, runtime faults, historical saves, keyboard controls and narrow reflow.
New checks assert viewport placement rather than DOM visibility, no save-status
layout shift, persisted original bytes on write failure, Escape-dismissed help,
and touch help that does not start or modify an order.

Executed commands:

- `npm run build` and `npm run test:static`: real Vue template/package build,
  all authored-script lint and checked boundary contracts passed.
- `npm run test:syntax`, `npm run test:static-sensitivity`,
  `npm run test:sensitivity`: syntax and required negative/mutation checks passed.
- `npm run test:rules`: all 154 rule/save/runtime/balance cases passed.
- `npx playwright test --config .agent-runtime/playwright-density.config.cjs tests/browser/civilization.spec.cjs tests/browser/interface-density.spec.cjs tests/browser/fire.spec.cjs tests/browser/materials.spec.cjs --reporter=line`:
  all 37 passed. The local ignored config changes only test-server cwd/port to
  4193 because 4173 was occupied; the test source, viewport defaults, package and
  browser are the standard ones. Normal CI uses checked-in Playwright config.
- Matched 12-state screenshot/DOM inspection: no page errors or horizontal
  overflow; fresh/progressed panels, settings, settlements and shortage inspected.

Rendered evidence is synthetic, not actual-player acceptance, screen-reader or
cross-browser certification. No native/browser-zoom gate was introduced.

## Source and standards trace

Read current shared Orcha main
`cc45f3cb57df44d1e6d46c1d7c562b9ae49f4b78`: AGENTS, intent routing, preparation,
implementation/review, readable-code, coordination and user-outcome contracts.
Catalog hashes were verified through `standards_resolver`. Governing local AGENTS,
README, developer guide, civilization rules and relevant historical verification
were read at the source above; captured Git-byte hashes remain in the local review
evidence. The new Orcha density contract is a companion proposal until merged to
main, not retroactive authority. The owner's explicit compactness instruction
governs this change.

The retained manifest/registry say master, while current AGENTS/README explicitly
select main and record the retained metadata conflict. The checkout/source above
uses that documented owner main selection; no lifecycle manifest, approvals,
source policy, scheduling state or service activation was changed.

Review accounted for each changed HTML/CSS/view/save/rule-metadata path and its
browser/rule consumers. `effect` fields are display metadata alongside unchanged
descriptions; simulation functions, saved fields, command guards and persistence
semantics are unchanged. Rollback is the prior source/package, with the same save
format. Publish as an unmerged draft PR to this fork's main.

## Reconciled current-source document hashes

Git-byte SHA-256 at `44c1814232dd495dec3912af87a710d0c3d65d68`:

| Document | SHA-256 |
| --- | --- |
| `AGENTS.md` | `aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6` |
| `.orcha/repository.json` | `d697ffc8ff826964f1552479386997e023f2eb5b3de9240715f7b50c4bbc8585` |
| `README.md` | `53bdbb845e0e489538b365f9446d4b49fd13372c4a3a7f099f83b26df4c11551` |
| `docs/developer-guide.md` | `6d24c52487e33d1895ff986d0ea554fc61e31e11834099672fb3243d40fac626` |
| `docs/civilization.md` | `95e641dd047755f00771455e3a907e9375bdbcac8e9cb3c27e9d6a3329c6de01` |

Fire remains available across resource selections in the existing tree sidebar;
its progress, rates, tending/Cooking controls and purchases are retained without
pushing gameplay down. Craft retains all three material rows and four equipment
choices each, with current costs, prerequisite guards and upgraded-family names.
Rule differences introduced by main are preserved, including permanently earned
milestones, Fire payments and manual hauling after the spring. New effect fields
are display metadata only; no balance or save logic was changed by this PR.

Final visual review also removed the inherited fixed prestige-button height and
compacted material headers to one operating row. The density regression caps the
Craft action at 40 px. Learned/owned material prices are omitted; repeatable
construction still shows its current work, builder and currency costs.
After those final visual corrections, all ten affected Fire/material/density
journeys passed again, including the new Craft-button height assertion.


## PR #21 stack and forward enforcement (2026-11-28)

The owner requested rebasing #20 onto #21 and extending these rules to its new
content. Parent: `codex/settlement-council` at
`724d4c45584a4406d80dd557d953f343c87f0566`, itself stacked on Energy #19.
Preserved the original #20 head `374a7f4` at local backup ref
`backup/compact-before-pr21-20261128`; rebased the three UI commits onto the parent.
Neither parent branch, game rules, migrations nor the 0.94 save schema is changed.
The only `civilization.js` changes against the parent are display metadata.

Energy owns Fire/Cooks; Craft owns material knowledge; repeatable equipment stays
beside Food/Water/Shelter/Cooking work. Council lives in the existing tree sidebar
so it remains available across resource tabs without expanding the page header.
Its selected scale, staffing state and assignment limit help replace two prose
paragraphs. Cooks/Fire use the parent's shared range control. Prices, levels,
effects, prerequisites, work, crew and actual reset losses remain at commitment.
Staffing errors reserve space below controls; full corrective detail is attached
hover/focus help. Paused-order feedback reuses the existing activity slot.

Added rows: Council's actual scale control and current staffing value are new
decisions/state, placed in the existing sidebar. Denial slots reserve 28 px below
the three affected controls to prevent displacement. No standalone mechanic
explanations remain. Essential construction and prestige consequences remain.
`docs/developer-guide.md#interface-density` applies this to every future content
PR and blocks a clean review for avoidable rows, failed budgets, moved controls,
or missing rendered proof. The normal browser/CI glob includes the density suite;
the new Energy/Council regression checks actual control bounds before/during/after
denial and recovery at 1280/390/320, alongside the existing header/action budgets.
Shared process enforcement remains proposed in unmerged Orcha #440; no claim that
it is already published to main or automatically enforces unrelated repositories.

Refreshed Orcha main is `cc45f3cb57df44d1e6d46c1d7c562b9ae49f4b78`.
`standards_resolver.selected_documents` verified current fix/review selections
against its catalog using canonical Git bytes. Governing hashes:

| Source/path | SHA-256 |
| --- | --- |
| Orcha `docs/pr-development-coordination.md` | `939b59a53584e981798733a2292b3318f00d15ee01f230cb63a87f2eaf22bf0e` |
| Orcha `docs/agent-workflows/intent-routing.md` | `3b79f640a17fcdaa15ace38ee77a8bd7eda611a62ccfc9ac9c336bfd5f9387ed` |
| Orcha `docs/agent-workflows/fix.md` | `5ccd0b047ab4f7afc906e3ab6a77c03eeda76b2f771ceb47322b4386e26c61c6` |
| Orcha `docs/standards/no-legacy-modes.md` | `913c1f945d15457cfcd3579bcef61fbe8f73757b57bc8e92dd9999181a834156` |
| Orcha `docs/standards/readable-code.md` | `fdd9cb4cf7af821d5a3ab5267020b7ce2b8ee93e76cc419ecc436e478655e58e` |
| Orcha `docs/agent-workflows/review.md` | `d0a6df1eb01857876d799cc1997dc3c021ec59e0b377fa207ae4187067d9c05b` |
| Parent #21 `AGENTS.md` | `aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6` |
| Parent #21 `README.md` | `eb2e336e4b764c1b57737964778019d89419fe13a21ec780bf1b88f3f2e81453` |
| Parent #21 `.orcha/repository.json` | `d697ffc8ff826964f1552479386997e023f2eb5b3de9240715f7b50c4bbc8585` |
| Parent #21 `docs/developer-guide.md` | `36aba8ee4f54c994e4266ef0346ff47698e5c5b4d9682206369673bbd55dbf58` |
| Parent #21 `docs/!general-info.md` | `cb43c339d4d4846066e850fabd4e223d3342f64aeb2ad00c5795a001004f80bd` |
| Parent #21 `docs/civilization.md` | `02f9339622fcbf64336e37a58dedbcb47370579e794488ef7f385a0c867c3fce` |
| Parent #21 `index.html` | `70a14df2c336c17c345fba3df1498e3d6ffb8dbc1ed6ded4a3f6e051344fae31` |

Final runtime candidate: `42718681318c6dd15d6432989dd7b00c2cdb84d8`.
All 189 current rule/save/runtime/balance cases and all 48 Chromium journeys pass.
Build/package (five real templates), static contracts, syntax (21 shipped/63
test/config scripts), static sensitivity and real-prestige mutation checks pass.
Rendered review covered desktop/narrow Energy, Council, equipment and shortage
states with fresh synthetic contexts; no real player save/profile was read.

The new geometry check first exposed the 32/36 px native-range/checkbox difference,
then a conditional prestige hint moving Council. Controls now share a 36 px minimum;
hints occupy the existing node gap outside flow. The check compares feedback
before/during/after at the same population; a separate population change may
legitimately wrap actual header facts on narrow screens. It also verifies touch
access to the full Council denial while preserving its rejected selected value.
Desktop Population remains at most 40 px, masthead at most 44 px and gameplay top
at most 96 px, with Gather/Build fully in view. Desktop/narrow denial slots leave
permanent control bounds unchanged. No new mechanic paragraphs remain in Council;
Energy retains one numeric rate row. Shared help is keyboard/Escape/touch accessible.

All 13 changed paths against #21 were inspected: composition/styles and display
metadata; shared view/save feedback; local contract/evidence; six affected browser
suites. Normal CI runs the full browser glob, including density checks. Game rule
decisions and save/migration boundaries remain the parent's bytes apart from the
display metadata fields. Historical checks above apply only to their named refs.

Orcha #440 remains open/unmerged. Its broad CI failed only
`IntegrationServiceTests.test_cancellation_during_push_cannot_remove_publication_protection`
at `entered.wait(timeout=15)`. The same focused test passes locally at its exact
head `8326fcf` (one test, 18.852 s). No unrelated timing-test or runtime changes
were made; this is not a claim that the failed broad CI is green.


## Base purchase styling restored (2026-11-29)

Owner request: keep the compact premise, but return to recognizable Prestige Tree
button types and shapes. Source #20: `fb48f2edc629abfda2d9d4bea5ac0d68eed3fc8c`.
Its active rebase writer remains protected. This isolated follow-up branch stacks
on #20 without changing its branch, main, game decisions, saves or existing scope.

Repeatable construction and equipment now use the original `.buyable` class;
one-time upgrades/material knowledge use `.upg`; prestige retains `.reset`.
`style.css` remains the owner of 25% corners, borders and locked/bought colors.
Available purchases retain their resource color and base hover glow. Compact
144 px upgrades and 180 px buyables preserve the smaller/larger silhouettes;
content may grow without clipping. Wrapping grids replace stretched full-width
cards. Material knowledge groups horizontally. Existing cost, effect, cap,
prerequisite and reset information is preserved; no product text rows were added.
Hover scaling stays disabled on operating buttons to protect adjacent controls.

The developer guide now requires these class/type distinctions for future content.
The density suite compares real purchase corners/borders and settled owned color
against a base stylesheet reference, checks locked state and relative type size,
and captures text fit/reflow at 1280/768/390/320. Existing viewport and feedback
checks remain unchanged. The original theme journey now expects a repeatable
exploration purchase to be a buyable. No unrelated styling or mechanics rewrite.

Current Orcha main: `cc45f3cb57df44d1e6d46c1d7c562b9ae49f4b78`.
`standards_resolver.selected_documents` verified current fix contracts against that
exact catalog. Shared hashes and selected source document hashes (Git bytes):

| Source/path | SHA-256 |
| --- | --- |
| Orcha `docs/pr-development-coordination.md` | `939b59a53584e981798733a2292b3318f00d15ee01f230cb63a87f2eaf22bf0e` |
| Orcha `docs/agent-workflows/intent-routing.md` | `3b79f640a17fcdaa15ace38ee77a8bd7eda611a62ccfc9ac9c336bfd5f9387ed` |
| Orcha `docs/agent-workflows/fix.md` | `5ccd0b047ab4f7afc906e3ab6a77c03eeda76b2f771ceb47322b4386e26c61c6` |
| Orcha `docs/standards/no-legacy-modes.md` | `913c1f945d15457cfcd3579bcef61fbe8f73757b57bc8e92dd9999181a834156` |
| Orcha `docs/standards/readable-code.md` | `fdd9cb4cf7af821d5a3ab5267020b7ce2b8ee93e76cc419ecc436e478655e58e` |
| #20 `AGENTS.md` | `aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6` |
| #20 `.orcha/repository.json` | `d697ffc8ff826964f1552479386997e023f2eb5b3de9240715f7b50c4bbc8585` |
| #20 `README.md` | `a6a39f86e5d71433eef4699db13e2d4674636fcb795881cb842221bd21c01ed9` |
| #20 `docs/developer-guide.md` | `55a5c68ccb8def5468a0e5ffca8eec5e4b3aa720741cb8808868361fb3e16ae7` |
| #20 `docs/!general-info.md` | `b1bdbc84c5ebd31252a5ecbaea92d9f05fc4e852e043fce9d0fc8c433bb12f36` |
| #20 `style.css` | `c3066ee514007f885333d4bdaf3f49c8351a1bfc216b8e957a1fc5c72706f113` |
| #20 `interface.css` | `a0cd050e14dc480339afb868dd696e7e7e5ea7a9624b887edff2c3605ee8b125` |
| #20 `civ.css` | `9856fac064cc319de3405900000909f2a4ab2badb0a49c248dc244e0a5aa067b` |
| #20 `index.html` | `d2c0e94d5824e52c2716da961bf8bda6484f2750edf40fcd9e97c1053f518d60` |

The retained registry/manifest `master` conflict remains disclosed in README;
AGENTS/README select main, and the owner-requested existing UI is pinned to #20.

Validation on runtime commit `64b19e23c624cde7895d27de4037009ad7584cee`:
all **52 Chromium journeys pass**, including the base-style comparison, purchase
commands, earned states, costs, saves, keyboard/touch help, viewport budgets and
unchanged feedback bounds. Build/package (five real templates), syntax and static
boundary checks pass. Inspected upgrade and buyable renders at 1280 and 320 CSS px;
the fit check also covers 768/390. Locked, available and bought states stay distinct.
The color assertion waits for the base transition to settle before comparing.
All six changed files were inspected. Rule suites were not rerun: there are no
rule/save/JS changes, and affected purchases execute in the real browser journeys.
These are synthetic Chromium checks, not human-player or cross-browser validation.


## Layout clarity restored (2026-11-29)

Owner clarification: the compact premise is sound, but compression removed useful
visual structure. Brief headers and small descriptions are permitted. Source #20:
`27799f03dad4e3f8ddba9c8beae603a0d7655ce9` (includes merged button-styling #29).
The bounded correction retains the compact Population row and stationary feedback.

Restored a divided tree/resource composition, larger resource titles and totals,
short resource descriptions, distinct expedition/work-order/build/upgrade/material
sections, and spacing between different decisions. Staffing and hut-repeat controls
share a Work orders section after primary expeditions. Cooking vessels are named
as their own group. Base purchase classes/shapes/colors remain intact. Shortened
only display descriptions in the rule owner; no command, calculation, save field,
price, work snapshot or migration changes. Existing prestige consequences remain.

New row rationale: tree heading identifies navigation; each resource's short purpose
line identifies the panel; expedition purpose distinguishes dispatch/return work;
Work orders groups supervisors with queues; Buyables explains one active paid
construction; Upgrades distinguishes permanent one-time purchases; Materials
explains knowledge unlocks; Staffing and Cooking vessels identify Energy groups.
These are brief orientation and grouping, not reinstated rule paragraphs. They
reuse section heading areas. Detailed mechanics stay attached to controls. No
Population/masthead explainer rows were added. Body spacing supports recognition
while existing first-action/header budgets and denial/recovery checks still apply.

The developer guide now explicitly protects hierarchy and permits useful short
descriptions. Companion Orcha #440 applies the same correction to shared ID-01,
ID-02 and review/ID-04: inspect over-compression as well as excess copy; a passing
height budget alone does not prove a clear interface. This remains a proposed
shared amendment until published to main, not already adopted shared authority.

Refreshed Orcha main is `cc45f3cb57df44d1e6d46c1d7c562b9ae49f4b78`.
The existing resolver verified current fix documents against its exact catalog.
Selected shared hashes are captured in preparation; source-document Git hashes:

| Source #20 path | SHA-256 |
| --- | --- |
| `AGENTS.md` | `aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6` |
| `README.md` | `a6a39f86e5d71433eef4699db13e2d4674636fcb795881cb842221bd21c01ed9` |
| `.orcha/repository.json` | `d697ffc8ff826964f1552479386997e023f2eb5b3de9240715f7b50c4bbc8585` |
| `docs/developer-guide.md` | `9b3f55277eac789aa56ed2e88d6d9dc78735c36deb61ac545aee950e37786d11` |
| `docs/!general-info.md` | `b1bdbc84c5ebd31252a5ecbaea92d9f05fc4e852e043fce9d0fc8c433bb12f36` |
| `index.html` | `a8903ab54b9489e0a1a905a620957157343571fbe57264ea726881b08622ee6e` |
| `civ.css` | `19a1de38a2adc75a01dca60727cb2d77fd31ad63629b6dbe49647ddc45d3b895` |
| `js/civilization.js` | `1eb3ba379a0f4275b8993eeccb506e3e03f1f64f395c9cf08ea1ea6d2ddc6696` |

Validation: all 53 Chromium journeys passed after the layout changes, including
three desktop header/first-action viewports, 320/390 reflow, purchase/save journeys,
keyboard/touch help and before/during/after warning geometry. Build/package (five
real templates), static contracts and syntax passed. A new journey visits six
resource panels at 1280/390/320, checking visible short orientation, readable type
and section ordering. Rendered Food/Shelter/Craft/Energy fixtures were inspected.
No game-rule suite rerun was required for display-only metadata and composition.
All six changed product paths were inspected; synthetic Chromium evidence does
not claim human-player or cross-browser validation. Screenshots normalize scroll
to avoid full-page capture artifacts from the off-screen fixed skip link.


## Square upgrades and fixed purchase height

Owner requested square upgrade corners and standardized height. All purchase
buttons now use one --purchase-height value: 200 CSS px. Upgrade and material
knowledge buttons have square corners; buyables retain their base rounded corners.
Widths, prices, effects, caps and purchase behavior remain unchanged. Twelve-pixel
padding leaves room for the longest current labels without shrinking type or
clipping costs. The developer guide records this as the current UI contract.

Eight focused Chromium journeys pass. The expanded geometry/text-fit check visits
six resource panels at 1280/390/320 with Clay, Copper and Farming unlocked; every
visible purchase must be exactly 200 px high, have its correct corner style, and
keep all text inside its bounds. Locked and owned colors, header/first-action
budgets, save/denial recovery and stable worker-warning placement still pass.
Build/package (five real templates) and syntax checks pass. Full rule/browser
suites were not rerun for this CSS-only change; no game state or mechanics changed.

Source #20: 888cea6205fd28374415bb31d436ad0d291cbfb2. Fresh shared Orcha main:
586790248887386372f7d1562de25c13df8be9f5; the resolver verified these selected
current catalog documents using exact Git bytes:

| Document | SHA-256 |
| --- | --- |
| docs/pr-development-coordination.md | 348729670d7a9ee4b4e536dc6f4a4a4273fb29f0c3e91c5cfc363d73e4c2a849 |
| docs/agent-workflows/intent-routing.md | c4ff18bc2384906226de0221efeeb738eb7328ff288e8e87e1bb79ac0728ebc0 |
| docs/agent-workflows/fix.md | 5ccd0b047ab4f7afc906e3ab6a77c03eeda76b2f771ceb47322b4386e26c61c6 |
| docs/standards/no-legacy-modes.md | 913c1f945d15457cfcd3579bcef61fbe8f73757b57bc8e92dd9999181a834156 |
| docs/standards/readable-code.md | fdd9cb4cf7af821d5a3ab5267020b7ce2b8ee93e76cc419ecc436e478655e58e |
| docs/standards/interface-density.md | 7c5f172c947a6d1fd8f7e27627c6f4d96623f6727c7cb10089d1c5984739e31a |


## Single-line expedition controls

Owner request: put expedition names, stats, repeat checks and Send on one desktop
line; remove cooked-yield suffixes and repeated route/repeat labels. Later steering
places Recall's lost-yield and unavailable-worker explanations in hover text,
with Send disabled. This supersedes the earlier inline worker-warning treatment
for expedition buttons only. Other reserved feedback slots remain intact.

The route controls now precede the action in both visual and keyboard order.
Full repeat names remain available to assistive technology; native sliders above
five repeats retain a compact exact count. Progress occupies existing bottom
spacing without changing row height. Narrow screens wrap readable groups. No
new permanent text rows were added, and game rules, costs and saves are unchanged.
Mouse/focus/tap help explains disabled Send and Recall; touch help has a reserved
horizontal slot so appearing help cannot shrink or move the button.

Source #20: `f6dc5777dc008497bde828f8c43c3d8de19abde1`. Fresh Orcha main remains
`586790248887386372f7d1562de25c13df8be9f5`; the same six current fix contracts and
hashes listed in the preceding section were reverified through the resolver.
Exact local source-document hashes are captured in the run preparation.

Validation: the full Chromium run passed 53 cases; the remaining touch-geometry
fixture compared an off-screen button with its position after Playwright scrolled
to the help control. The fixture now brings that button into view before measuring.
The affected worker/Recall and touch journeys then both passed, including actual
mouse hover, keyboard focus, disabled-state recovery, no accidental dispatch, and
unchanged touch button bounds. Product code did not change between those runs.
All 54 current journeys are covered by the full run and focused rerun. Build/package,
static contracts and syntax pass. No game-rule suite rerun was needed for these
template/styles-only changes. Inspected a fresh 1280px synthetic fixture matching
the supplied screenshot: five repeat checks share each row with name/stats/Send,
Hunt is natively disabled, and its requirement appears only in attached help.

## Header work progress and growth help

Owner request: move the construction percentage/bar into the header, put its
other facts in hover help, and move the abundance multiplier into growth-bar help.
Source #20: `ad58835f726a131e09b906887249daee29308b1e`. Current Orcha main was
resolved afresh to `586790248887386372f7d1562de25c13df8be9f5`; all six fix-contract
hashes in [the square-upgrade evidence](#square-upgrades-and-fixed-purchase-height)
were reverified through `standards_resolver`. The preparation records exact local
source-document hashes. No economy, save, permission, merge or deployment change.

- ID-01/02: no new text row. Construction reuses a stable masthead slot with a
  percentage/bar and a small Cancel action. The resource-pane workbench is removed.
  Project name, builder/paused status and work totals are contextual help. Abundance
  and its live Food/Water/Shelter breakdown join the existing growth help; its
  separate summary is removed. Growth status and shortage recovery stay visible.
- ID-03: mouse hover, keyboard focus/Escape and deliberate touch toggling are
  exercised. Cancel remains reachable beside the bar, with its loss described on
  that action and in work help. Native disabled Cancel identifies idle work.
  Touch `pointerleave` no longer clears help before the same tap can toggle it;
  tapping again now dismisses the tooltip. No assistive-technology audit claimed.
- ID-05: the work value has a fixed width. Actual header/nav/population/gameplay
  and bar bounds match before, during and after work, including pause, cancellation
  and completion, at 1920/1280/1024/640/390/320px. Touch help does not move bars.
- RC-01/08: README -> developer-guide ownership table -> `index.html`/`civ.css`
  and display-only `workHelp`/`growthHelp` in `js/components.js` -> the density and
  civilization journeys. Values and commands still use `civilization.summary()`
  and the existing construction/growth owners; no second game state was added.

Matched synthetic screenshots were inspected at 1280x800 and 320x800. At 1280,
the masthead remains 32px, gameplay remains at y=88, and Gather moves from y=338.8
to y=291.8 (47px earlier). At 320, the masthead grows from 48 to 66px to retain
usable controls, while removing the workbench moves Gather from y=474.0 to y=379.0
(95px earlier). Neither frame overflows horizontally. The desktop population,
header-height, first-action and purchase-size budgets still pass.

Validation: all 25 civilization journeys passed on the final JavaScript behavior;
all 11 density journeys passed after the fixed-width layout correction. This
includes live abundance and paused growth, keyboard cancellation, completion,
resource switching, native disabled actions, narrow/touch help, and purchase
geometry. Build, package identity/template compilation, static boundaries and
syntax pass. Earlier iterations exposed a floating-point string assertion
(corrected to a numeric comparison), touch dismissal, and a real 3.3px idle/active
bar shift; the final focused run is clean. No rule-suite rerun was needed for this
display/help-only change. The existing PR stays unmerged and undeployed.

## Work placement corrected to the Population row

Owner correction supersedes the masthead placement above: Work belongs on the
Population/Growth status row immediately after Shelter when that blocker is
present. The top title/Save row contains no work tracker. Source #20:
`7107e485336085f7dc70277114862c517225b6aa`. Orcha main was freshly rechecked at
`586790248887386372f7d1562de25c13df8be9f5`; the six selected fix-contract hashes
remain those verified above. The new preparation records local source hashes.

The existing tracker/help/Cancel controls move together; no text row is added.
Masthead-specific responsive packing is removed. Growth percentages reserve
their numeric width so advancing growth does not push the Work bar sideways.
The developer contract now names the exact row and ordering, and the regression
checks actual rendered Population/Growth/Shelter/Work centers and horizontal
order, including absence from the title row. This corrects the earlier review's
failure to verify the requested location rather than just its height.

All 11 density journeys pass, including desktop/narrow geometry, idle/active/
paused/completed/canceled work, keyboard and touch help. Build and package/template
compilation pass; no JavaScript or game-rule changes were made. Inspected the
1280px Shelter-blocked fixture: Work follows Shelter on the same line, the
masthead is 32px and gameplay starts at y=88. At 320px the title row returns to
its former 48px height and the status row wraps without horizontal overflow.
Unmerged and undeployed.
