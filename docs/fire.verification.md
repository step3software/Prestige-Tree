# Fire implementation and verification

The owner requested a branch from PR12 and implementation of the supplied Fire design and revised gameplay order. Source is `step3software/Prestige-Tree` PR12, `codex/v08-upgrades` at **8032e9122b85b2832bb587a4c87153ba328e3fe5**. This dedicated worktree is `C:\Users\PhillipCurry\projects\codex\games\prestige-fire-ms4`, branch `codex/fire-ms4`, protected by the installed verified Orcha writer protocol (fence 2723). Parent ownership is untouched. This is a gameplay feature, not a native delivery-milestone acceptance or service activation. Publication follows the project requirement for a draft PR to fork `main`, with an explicit dependency on PR12. The Fire-only review comparison starts at `8032e91`; the main-based PR also includes its still-unmerged parent. Parent ownership is preserved and no integration is performed.

## Scope and evidence

| Requirement / standard | Canonical owners and evidence | Result |
| --- | --- | --- |
| MS4 Fire, MS5 spring, MS6 buyables, MS7 Farming, MS8 Abundance, MS9 Farming-only irrigation | `organizationRewards`, feature and purchase guards; progression/Fire rules and rendered milestone previews | Verified |
| Capacity `10 + 2*huts`, 0–5 shared tenders, nonlinear refill, no reserve loss at zero tenders | `fireStatus`, `setFireTenders`, `occupiedWorkers`; gain table, labor denial and zero-release tests | Verified |
| Independent 1–5× Cooking; production-scaled ongoing costs; base yield on depletion | `advanceFire` before `advanceActions`, raw reward snapshots plus accrued `cookingBonus`; table, depletion, changing level, recall, 25× yield over 5× time tests | Verified |
| Exact Fire upgrade prices, jar capacity/costs, hearth storage/income | `buyUpgrade`, `projects`, `startProject`, `storageCapacity`, `hearthBenefits`; exact payment, atomic denial, no refund, immediate MS4 benefit and actual income tests | Verified |
| Reset Fire/tenders, keep upgrades | Common prestige preview/command; both prestige branches tested, native Organization confirmation rendered | Verified |
| One current model and preservation (no-legacy-modes, RC-04) | Canonical defaults/validation and codec; actual PR12 writer fixture, v0.6/v0.7/pre-MS123 fixtures, paid jar work, active raw Food snapshots, invalid state atomicity, save/chunk parity | Verified |
| Product outcome, keyboard, error/recovery and context | `index.html`, `js/components.js`, `civ.css`; actual Chromium purchases, independent sliders, reload, exhausted fuel/base completion, unavailable staffing restoration, desktop/320px bounds and screenshots | Rendered automated evidence; actual users/AT unverified |
| RC-01/02/03/05/06/07/08 | README -> developer guide -> `fireStatus`/`advanceFire`/`startProject` -> controls -> focused Fire/hearth tests. State and decisions remain in the existing civilization owner, persistence in the codec; new fields have named owners and units | Verified by source trace and checks |
| Balance coverage with content | Legal policy earns Fire and all three upgrades; existing full campaign, finite exhaustion, recovery, jar investment, rough/fixed parity and idle scenarios; focused numerical timing | Verified; synthetic, no optimality/enjoyment claim |
| Branch ownership and provenance | Exact parent, separate checkout, verified installed writer module/registry, only owned fence used | Verified; no coordinator activation or parent edits |
| TypeScript/React supplements, paid providers, deployment/acceptance | Plain JS and existing Vue; no provider or operational change | Not applicable |

Cooking uses fractional fuel within a one-second step: newly tended Fire can fund part of the work at zero reserve. Already earned bonus survives a slider change; recall loses it. Shared hearths keep their stable ownership key, so existing purchases gain the new storage effect and use Fire fullness for income. Existing exact buyable-retention IDs/thresholds remain unchanged independently of feature order. Rations/Mutual aid follow Abundance at MS8; Emergency cistern follows spring at MS5. Fishing keeps its prior discovered-save behavior.

The current release stays v0.8. New fields are added by the existing detached canonical hydration/default path; malformed present values reject before live/durable replacement. The immutable PR12 codec fixture records source hashes and contains active Gather, paid jars and purchased hearths. Migration does not charge fuel or award retroactive Cooking. New saves need a matching Fire-capable artifact; earlier artifacts reject the new upgrade keys and should not overwrite them. No personal save or browser profile was accessed.

## Validation

Final `npm test` covers build/package, actual Vue template compilation, syntax, lexical/type boundaries, static negative sensitivity, **133 rule/save/runtime/balance tests**, prestige mutation sensitivity and **29 Chromium journeys**. All pass. Final screenshots at 1280×900 and 320×900 were inspected; Fire upgrade states use readable colors and bounded controls. UTF-8 decoding, changed-document links and `git diff --check` pass. No generated package/dependencies/browser artifacts are committed.

Focused command: `node --test tests/rules/fire.test.cjs tests/rules/shared-hearths.test.cjs`. The actual Food update remains the entry for all economic advancement; unchanged save/runtime/storage owners are exercised by full rules and rendered save/recovery journeys.

Two huts and three tenders fill in 340s; buying all three upgrades immediately takes 234s with Cooking at 1×. Current legal campaign completion is 3025s active / 3660s regular. Actual-starvation recovery is 130s/93s from 1 to 44 people, with peaks 5.64×/7.55×. The larger Food capacity changes fullness, so the historical peak-floor assertion was replaced with the authored 1–10× invariant while retaining the strict recovery-time comparison. Details and historical baselines live in [balance testing](balance-testing.md#fire-and-revised-ms49-progression).

## Source and standards hashes

Current published Orcha main was freshly verified by Git fetch and the GitHub branch API at **cc45f3cb57df44d1e6d46c1d7c562b9ae49f4b78**. `standards_resolver` checked current feature and review catalog hashes from that observation; the coordination contract was read and verified too. No project standards pin or adoption was introduced. The retained registry/manifest still name historical `master`; effective project AGENTS selects `main`, and the owner's explicit PR12 source takes precedence for this branch. Root AGENTS is the only nested instruction found.

Read documents and SHA-256 over their exact Git bytes:

```json
{
  "revision": "cc45f3cb57df44d1e6d46c1d7c562b9ae49f4b78",
  "documents": {
    "docs/agent-workflows/intent-routing.md": "3b79f640a17fcdaa15ace38ee77a8bd7eda611a62ccfc9ac9c336bfd5f9387ed",
    "docs/agent-workflows/feature.md": "52279cc4869aa56c9a40efe7c2e136177feb807053783039c3c4e7dfa95170b3",
    "docs/standards/no-legacy-modes.md": "913c1f945d15457cfcd3579bcef61fbe8f73757b57bc8e92dd9999181a834156",
    "docs/standards/readable-code.md": "fdd9cb4cf7af821d5a3ab5267020b7ce2b8ee93e76cc419ecc436e478655e58e",
    "AGENTS.md": "6f832fe94b7a9b1a77560bf811bf6aef76da2567009db5e9d815a33f720d1888",
    "README.md": "847dab7c34dcee9a575ca90d5b50ac383b4fde239d97145fa79dd562be6d28e5",
    "config/repositories.json": "18cf54987abcdec4b58089eaa6091fc636e94e2f18bfeec149fb836e9a782e86",
    "standards/catalog.json": "5850f5eb70397db5dccede9b9dbbf5de27861a8cfcb8676cda6337b608532651",
    "docs/pr-development-coordination.md": "939b59a53584e981798733a2292b3318f00d15ee01f230cb63a87f2eaf22bf0e",
    "docs/agent-workflows/review.md": "d0a6df1eb01857876d799cc1997dc3c021ec59e0b377fa207ae4187067d9c05b"
  },
  "project_revision": "8032e9122b85b2832bb587a4c87153ba328e3fe5",
  "project_documents": {
    "AGENTS.md": "aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6",
    ".orcha/repository.json": "d697ffc8ff826964f1552479386997e023f2eb5b3de9240715f7b50c4bbc8585",
    "README.md": "3667bb8f2b3a7aa02f0b7fb21f7ad3dc13755abd897eec6e279e401634d6802e",
    "docs/developer-guide.md": "d67a2425a5367cfc421e8d108bb30c9aa7de96cc975a3482eee6a2048fd84ce4",
    "docs/!general-info.md": "06420ab8ce5eb231928fd93aa17552580840128039f6e6d1fe5a4614ecf1570e",
    "docs/civilization.md": "df013bb44d4ca713ea7b825c15ce022583188849c6e392e3b5afac1ac0c5f713",
    "docs/balance-testing.md": "1b33c64a4360e689bd9096d3ac2e7594ff7aa16693bcd977aa7721c4210eeb68"
  }
}
```

Changed-path review accounts for `js/civilization.js`, `js/components.js`, `index.html`, `civ.css`, the balance policy, all changed/new rule and browser tests, the historical fixture and README/design/developer/balance/verification documentation. The full checks mechanically verify shipped sources and unchanged codec/runtime/storage consumers; direct diff/source inspection covers the changed behavior and assertions. Human usability, assistive technology, other browser engines and deployment are not claimed. No native approval, merge or deployment follows this evidence.

## Cooking upkeep and reserves (0.96)

The owner requested Fire burnout, Cooking that lowers Food consumption instead of increasing production, Abundance at 5/spring at 6/Farming at 7 (later milestones unchanged), Timber frames retaining one hut per two earned milestones, and three-copy Water families with the manual bonus only on the first copy. `codex/fire-burnout` starts at PR 20's original `b1f1f327d25933445a8bf3fe191b86b05d0c1d25`. Tested checkpoint `3c7c9da` was pushed, then the branch reconciled with PR 20's rewritten `0214c67f7b614364a06ba855b625d42ad209230e`. PR 20 subsequently published `5c5a55756ca1cf0cbe68ad5b4b86a3818711154c`; its fixed Fire rate cells and 14px geometry regression are also reconciled. The feature-only author comparison is against that latest parent; publication targets fork `main` with an explicit dependency on PR 20. Its tier stacks, Food storage, exact hut cohorts, fixed payments, paid work, migration modes and zero/seven restart controls are preserved. No parent branch was written or rewritten. This is an unmerged feature; no deployment or lifecycle acceptance follows.

### Requirement and author-review evidence

| Requirement / shared standard | Implementation and executed evidence | Result |
| --- | --- | --- |
| Faster high-stock burnout, finite extinction, no negative fuel | `fireStatus` reserves `0.1 + 0.9*fill²` per minute while nonempty; `advanceFire` clamps consumed fuel exactly. Full/half/low rates, extinction and restart checks | Passed |
| Cooking lowers consumption; base trip yields and Water stay intact | `supply().consumption`, the funded tick quote in `step`, no current Cooking bonus field/payout path; partial/no fuel, idle Cooking, vessels, actual payouts, shortage, live readouts and reload | Passed |
| Milestones 5/6/7 and Timber half-retention | Canonical progression table and guards, `prestigePreview`/actual reset; both prestige kinds, denied resets, odd/even caps, spending, prospective milestones, inherited hut tiers and native confirmation | Passed |
| Water first-copy carrying and per-copy storage | `actionDefinition` uses one +10/+20 carrying bonus; `storageCapacity` grants +10/+20 per copy. Existing stack guards cap new purchases and require completed previous tiers. Real starts, fourth-purchase denial, actual loads and 140 storage | Passed |
| One current model, RC-04 / no-legacy-modes | Current saves are 0.96; prod folds validated old Cooking credit into a paid reward once; dev retains its permitted removed-content pruning. All existing parent migration paths remain. Historical over-cap copies/paid work remain under parent policy | Passed |
| RC-01 through RC-08, readability and discoverability | README -> developer guide -> canonical economy owner -> new rule/browser checks. Named minutes/seconds, one quote owns saving and debit, no duplicated saved consumption. Canonical formulas/help/version updated | Passed |
| Product outcome and parent composition | Full Chromium suite, keyboard Cooks, actual Food/Water debits, fuel exhaustion/recovery, Water construction/caps, milestone/reset previews, save/reload, desktop and 390/320px reflow; renders inspected | Rendered automated evidence passed |

Validation on the final runtime files: **234/234** rules/save/runtime/balance cases and **55/55** Chromium journeys passed. Build, package/template compilation, syntax, checked-JavaScript/static boundaries, static sensitivity and real prestige mutation checks passed. `git diff --check` passed. Chromium used a temporary local config on port 4297 because 4173 was already owned by another local process; the test assertions and packaged bytes were unchanged.

The bounded Cooking scenario compares exact saved outcomes across active/regular 5/20-second decisions, fixed/rough 1/5-second advancement and a reload. Fresh legal active and regular openings complete at 5,170 and 6,145 game seconds respectively; rough/fixed coverage and drift checks pass. The MS3 Timber section retains 1/5 huts and rebuilds to 2 in 25s active / 40s regular. These are synthetic observations, not human pacing targets.

Current Orcha main was resolved and verified at `cc45f3cb57df44d1e6d46c1d7c562b9ae49f4b78`, using the small-feature procedure, current readable-code/no-legacy standards and coordination boundary. [Evidence JSON](fire-burnout.evidence.json) records actual shared/local document hashes, selected parent revision and candidate file hashes. There are no unreviewed feature paths or known failing checks. Actual-user, assistive-technology and cross-browser acceptance are unmeasured; no such acceptance is claimed.

Final parent-layout follow-up: the Fire rate strip retains three fixed cells (Tending, Burnout, Net), while Cooking's actual fuel debit sits in its existing upkeep-status slot. This avoids adding a wrapping fourth cell. The full browser suite includes the parent's enlarged-text stationary-control regression; no economy source changed after the passing 234-case run. Build/package/template, syntax and static checks were repeated for this HTML/CSS integration.


## Material prices and doubled Food storage follow-up

The owner's follow-up restores a consistent price by material, including initial Clay/Copper families, and doubles every source of Food capacity. It continues PR 28 from `36c6d57dcb8135d5a9c9bdc3f62f54e9194a2602`; the PR 20 dependency and unmerged publication target remain unchanged. The proposed increase in base Food consumption is not implemented by this follow-up. Current published project `main` was rechecked at `8bc73544a3981d55bd702d13ee742e2ea2158cd3`; its older economy descriptions remain the comparison baseline, and the owner's explicit prices/capacity and prior PR 20 instructions govern these changes. Root AGENTS and manifest authority are unchanged.

| Requirement / governing contract | Implementation and executed evidence | Result |
| --- | --- | --- |
| Crafting free; Clay 2; Copper 3 per copy | `materialDefinitions[].craftPerCopy` supplies equipment and housing prices independently of stack position. All three copies, exact debit at start, insufficient-balance atomic rejection, fourth-copy cap and browser prices | Passed |
| Keep thatched housing +5 independently of price | `housingProject` names 4/5/6 capacity separately. Real basic/thatched/brick builds reach 20/35/53 housing | Passed |
| Double all Food capacity sources | `storageCapacity` starts at 100 and adds 20 per basket, 40 per jar; `hearthBenefits` adds 50 per whole ten current people. Base/threshold/full-stack checks and the 380-capacity example at 25 people | Passed |
| Preserve saved stocks, existing copies and paid work | Current schema/defaults remain; existing counts derive new capacity. Codec round trips preserve stocks; saved paid Copper construction completes without another charge. Water capacity and hearth income assertions remain independent | Passed |
| Reachable legal opening, local balance contract | Simulation policy banks 24 Craft before its post-milestone-10 equipment section. Full active/regular, fixed/rough and reload scenarios complete within their existing bounds | Passed |
| RC-01–RC-08, one current model, readable code | README -> developer guide -> owning economy/material contract -> focused tests. Canonical material price, housing yield and capacity owners; no new persistence model or compatibility switch. Static contracts and sensitivity checks | Passed |

Validation: **237/237** rules/save/runtime/balance tests, **55/55** full Chromium journeys and **9/9** additional focused Fire/material journeys passed. The focused rerun strengthens displayed Clay/Copper price assertions. Build/package/template compilation, syntax, static boundaries, static sensitivity, real prestige mutation sensitivity and `git diff --check` passed. The full browser run uses the final game source; later changes affect assertions, simulation policy and documentation. The generated 390px Food render was inspected for capacity, +20 basket storage, free Crafting tools and 3-Craft Copper knives.

Every changed path is covered by source/diff inspection or the owning rule/browser/static check: economy, simulation policy, README and three owning guides, rule fixtures, browser assertions, and these evidence records. No changed runtime consumer is left unreviewed. All checks are synthetic/automated or rendered; actual-user, assistive-technology and other-browser acceptance remain unmeasured. There are no known failing local checks. PR dependency mergeability, merge and deployment remain outside this implementation handoff.

[Follow-up evidence JSON](material-prices-storage.evidence.json) records the exact current Orcha revision and hashes, governing project main and branch baseline contract hashes, final candidate hashes and executed checks. Exclusive writer protection is retained through verified publication, then only this operation's claim is released.


## Organization controls and automatic milestone benefits (0.97)

The owner requested Council's Worker scale on Organization, a shared worker selector that always represents the selected count, and automatic activation of free milestone benefits. This follow-up continues PR 28 from `fdff042aa5284a97e9c926987eb5201e852d5b68`. The player starts from a settlement with the relevant earned Organization milestones, existing staff/orders and paid work; success means setting scale in Organization, reading the same staffing count as queue/free-labor bounds change, and receiving free milestone effects without a separate purchase.

| Requirement / governing contract | Implementation and executed evidence | Result |
| --- | --- | --- |
| Council control belongs to Organization | `index.html` places the existing Council panel only in Organization. Keyboard and touch navigation, scale limits, reserved/suspended staffing, save/reload, and 1280/320px renders | Passed |
| Shared controls represent workers on a stable scale | `createRangeControl` keeps native sliders at zero through maximum; allowed `min` constrains choices and Home selects it. Planner/foreman use the full Council worker limit. Actual 10-worker value remains 10 on a 0–25 range as queue minimum/free labor change and across reload | Passed |
| Preserve queue and labor guards | Component rejection restores native state; `setOverseers` still rejects losing queued repeats or exceeding shared labor. Five-step boxes retain the full limit; invalid increases remain visibly unchanged. Council reduction denial and recovery retain stationary control geometry | Passed |
| No purchase for free milestone rewards | `organizationRewards[].benefits` and `milestoneBenefitAvailable` own Prepared materials / Extended expeditions / Work rosters at 3, Abundance at 5. Runtime consumers and detached validation share the earned peak rule. Removed upgrade commands reject atomically; no corresponding buttons or saved flags remain | Passed |
| One current model / no-legacy-modes | 0.97 prod validates/removes the four Boolean purchase flags after historical stack/fishing conversion; dev retains current removed-content pruning. Existing resources, selected staffing/lengths, queues and paid construction survive through the normal codec. Malformed history/current retired flags reject atomically in prod | Passed |
| RC-01–RC-08 and local development/balance contracts | README -> developer guide -> progression/control owners -> focused rule/browser suites. Canonical milestone availability replaces direct saved flags in the legal policy. Full opening, starvation, deterministic chunk/reload and migration coverage retained | Passed |

The shared range regression failed on the baseline: a value of 3 with allowed minimum 3 rendered `min=3` rather than a zero-based scale. It passes with the shared fix, including Home, below-minimum rejection, caller rejection, disabled controls, actual values below a changed minimum, 5/6 control switching, keyboard and narrow reflow. The dedicated real-game regression covers staffing 10, queue 50, full limit 25, changing free labor, reload, reducing queues and rejected overstaffing. No user journey depends on a test-only purchase path.

Final validation: **240/240 rules/save/runtime/balance tests** and **56/56 Chromium journeys** passed. Build, package/template compilation, syntax, static contracts, static interface sensitivity, prestige mutation sensitivity and `git diff --check` passed. The final full suites use the final runtime sources. Council's 320px Organization render was inspected; all responsive/stationary-control assertions passed. No new gameplay text row was introduced: the existing Council panel moved and free purchase cards were removed. Evidence is automated/synthetic and rendered, not actual-user or assistive-technology acceptance; other engines and deployment were not exercised.

Changed-path accounting covers every modified/new path: runtime economy, shared UI owner, view template, version owner, legal balance policy and four owning guides were inspected; rule/browser assertions and migration fixtures were inspected and mechanically exercised. Pure current-version assertion changes retain historical fixture inputs. No historical fixture file, build output, permission, branch policy or other writer's source was changed. There are no known failing local checks or unreviewed changed paths. Independent PR review, parent dependency integration, merge and deployment remain separate.

Current Orcha main is `cc45f3cb57df44d1e6d46c1d7c562b9ae49f4b78`. Governing project main was freshly rechecked at `062f11814f6c7d6fe36721a1a73782f7e4019480`; its instructions/authority are unchanged, and the owner's explicit requested behavior governs the economy differences. The selected feature source remains the existing authorized PR branch. [Evidence JSON](council-milestones.evidence.json) records exact shared/local contract and candidate hashes. Writer protection remains through confirmed publication and is then released only by its owner. No coordinator activation, acceptance, merge or deployment follows.


## Organization buyable requirements and upgrade prices

The owner requested the reverse Organization rule: buyables require held Organization without spending it; upgrades spend it. This continues PR 28 from `9d34f8260a856b658c2d62b8d56363c608b7625c`. Starting with earned milestones and a held balance, the player can begin either route buyable while keeping that balance, then buy an upgrade and see its listed price deducted once. Lower held Coordination changes upkeep/construction/prestige requirements but preserves peak milestones and automatic benefits.

| Requirement / current standard | Implementation and executed evidence | Result |
| --- | --- | --- |
| Buyables require, never debit, Organization | `projects().organizationRequired` and `canStartProject` check `2 + route level`; `startProject` has no Organization debit. Both route families cover exact/below thresholds, saved peak vs held balance, busy rejection, completion, cancellation and codec reload | Passed |
| Upgrades spend Organization once with all other prices | Spring/Mutual aid use `costs.organization=1`; Cultivated fields uses 2. `upgradeView` and existing `buyUpgrade`/`spendCost` check every currency before payment. Exact prices, unfunded atomic rejection, retained ownership and reload checks | Passed |
| Existing milestones, balances and work remain valid | Peak is captured before upgrade payment; earned access, lifetime earnings and automatic benefits persist. In-flight route work below the current start requirement completes after save/reload without payment/refund. No schema change or retroactive repricing; version remains 0.97 | Passed |
| Clear consequential prices / ID-01–05 and local density | Existing buyable cost row says Requires / not spent; upgrade cost row lists Organization as currency. No new row or paragraph. The 320px Food render was inspected; packaged keyboard/reload, primary-action, viewport and stationary feedback checks pass | Passed |
| Readability / RC-01–08 and local balance contract | README -> developer guide -> canonical project/upgrade owner -> focused tests. The legal policy banks 28 Craft (24 equipment + 4 follow-up Clay work) through real prestiges; no resources granted. Final active/regular opening, finite queues, build, deterministic/save and calibration cases pass | Passed |

Verification covers all **240 rule cases**: 223 non-balance cases passed in the full run, and all 17 balance cases passed on the final policy. The full run initially exposed two insufficient follow-up Craft reserves and one wall-budget stop; increasing the legal reserve to 28 corrected the scenarios, and the final isolated balance suite passed with its existing 15-second per-run guard unchanged. Final active/regular openings complete at 5,620/6,565 game seconds; these are synthetic observations, not pacing targets. Another 12 focused rule cases passed after adding the low-Organization in-flight-work assertion.

All **56 browser journeys** were verified: 55 passed in the full run, and the Hunt journey passed its focused rerun after its synthetic milestone fixture explicitly recorded the earned peak instead of relying on a buyable debit to do so. Runtime source did not change between those browser runs. Build/package/template compilation, syntax, static contracts, both sensitivity checks and `git diff --check` passed. A synthetic fresh save and its matching build artifact are retained under ignored `balance-results/organization-payment/`.

Every changed path was inspected and exercised by its owning check: economy/template, legal policy, two rule suites, browser journey, README and three guides, plus these evidence records. Artifact outputs are ignored. No other writer, protected branch, permission, automatic benefit, Food-consumption proposal or unrelated feature changed. Evidence is automated/synthetic and rendered; actual-user, assistive-technology and other-browser acceptance are unmeasured. No known failing check remains; this is an unmerged feature handoff, not independent PR review, integration or deployment.

Current Orcha main was resolved and catalog hashes verified at `586790248887386372f7d1562de25c13df8be9f5`, including compact interfaces. Governing project main was freshly verified at `4dee768dd216040bc267ad9988d3e3378ad0c3ad`; its manifest now names main, while this older feature branch retains its historical manifest. Current root instructions and the owner's explicit continuing PR scope select the existing feature source. [Organization evidence JSON](organization-prices.evidence.json) records actual shared/local revisions and document hashes, candidate worktree hashes and checks. Keep exclusive writer protection through verified publication, then release only this operation's claim.


## Rebase onto compact gameplay UI

The owner requested rebasing this existing feature onto `codex/compact-gameplay-ui`. The observed parent is `ad58835f726a131e09b906887249daee29308b1e`; the original published feature head is `b1c1772c702c1cd2f0b4a9060696dcc19fbe9a9b`, preserved locally as `backup/fire-burnout-before-compact-b1c1772`. The old stack includes rewritten/duplicate ancestors. Its merge-resolved feature delta from PR 20's `5c5a557` through `36c6d57` was linearized, followed by the three existing follow-ups, then those four feature commits were rebased. The prepared series had exactly the original final tree before replay. No parent branch was written.

HTML conflicts retain the compact parent's section hierarchy, purchase classes, square upgrades, rounded buyables, common 200px purchase height, one-line desktop expedition layout and attached Send/Recall help. They also retain the feature's Cooking upkeep readout, Council on Organization, non-spending buyable Organization requirements and spending upgrade prices. The compact CSS is exactly the parent's. An exact comparison replacing only six resource-description strings proves the economy source otherwise equals the previously verified feature. Shared controls, version owner, balance policy and section definitions are byte-identical after normalizing checkout line endings.

Post-rebase verification: **223/223 non-balance rule cases** and all **59 Chromium journeys** passed. The full browser run passed 58; the exact reload-snapshot case passed its focused rerun with the existing paused-clock helper. A new parent UI fixture also stopped injecting a retired benefit flag. All gameplay source stayed unchanged during these fixture corrections. Build/package/template compilation, syntax, static boundaries, both sensitivity checks and whitespace checks passed. Prior 17-case balance evidence is retained rather than rerun because the exact mechanics/policy comparison above proves those inputs unchanged; no new pacing claim is made.

The 320px Food render was inspected: current capacities/prices remain readable in the compact parent's distinct buyable/upgrade shapes. Desktop row alignment, common button height, base state colors, hover/focus/tap help, stationary feedback, responsive reflow, keyboard staffing and reload journeys pass. Existing section guidance is retained; no new product text row was introduced by the rebase. A matching synthetic save/build is retained under ignored `balance-results/compact-rebase-ad58835/`.

Changed-path accounting compares both against the selected parent and against the old feature snapshot. The latter changes only the compact parent's seven UI/documentation paths plus two bounded browser-fixture corrections and this run evidence. Runtime semantics and parent ownership remain preserved. Evidence is automated/synthetic and rendered; actual-user, assistive-technology and non-Chromium acceptance are unmeasured. No known failing check remains. Independent review, merge and deployment are outside this handoff.

Current Orcha main was freshly resolved at `586790248887386372f7d1562de25c13df8be9f5`; the [rebase evidence JSON](compact-rebase.evidence.json) records exact instruction/contract hashes, parent, old snapshot, replayed commits and checks. The existing PR already targets the compact branch. Publication uses an exact lease against original head `b1c1772`; retain protection through confirmed publication and release only the owned claim.


### Final compact parent follow-up

The compact branch advanced during verification to `7107e485336085f7dc70277114862c517225b6aa` (header construction progress and Abundance in Growth help). The feature was rebased again from the first published candidate `7aa536888d5a00e92a4beb1065642d21b128ca89`. The one HTML conflict keeps the feature's resource-specific Cooking upkeep ledger while retaining the parent's removal of pane construction text. Header work/cancel controls, Growth help and touch behavior come from the new parent; the feature's zero-based shared selectors remain intact. No parent branch was changed.

The final full Chromium run passed **61/61** journeys, including header idle/active/paused/cancel geometry and touch help at 320–1920px, plus all feature journeys. Build/package/template, syntax/static, both sensitivity checks and whitespace verification passed again. The previously passing 223 non-balance cases remain applicable: economy/version/policy/sections and all rule test files are unchanged by this final parent update. The prior 17 balance cases were not rerun. The 320px latest header/Growth layout was inspected; the compact CSS matches the new parent exactly. New computed help is display-only and no gameplay or save semantics changed.

The original ownership receipt remains active for the same exact branch and checkout. Since the authorized rebase changes source ancestry, publication revalidates its branch/path fence and independently verifies unchanged checkout identity against the new parent. Final publication uses an exact lease against `7aa5368`. The evidence JSON's `effective_parent` and final follow-up record supersede the initial parent's selection; earlier records retain their historical provenance. A matching save/build is retained under ignored `balance-results/compact-rebase-7107e48/`. No merge or deployment follows.


### Population-row tracker follow-up

The owner requested another rebase for compact commit `69fea17c0b3e59efba88528be3f3f385d8db5cb0`, which places Work immediately after the Shelter blocker on the Population/Growth row. All six existing feature/evidence commits replayed cleanly. During this run compact UI PR #20 was squash-merged and its remote branch deleted; the same feature series was then replayed cleanly onto the actual PR base, `main` at `028094140b69d08f41d73c68a3e9156fb4ef1f2c`. Main's additional changes correct canonical branch references and do not change the tested UI or gameplay. The main branch and other worktrees were not written.

The rebuilt package passed **36/36 Chromium journeys** in `civilization.spec.cjs` and `interface-density.spec.cjs`: tracker order and center alignment, idle/active/paused/cancel stability, Growth help, narrow/touch controls, Organization payments, automatic milestones, staffing, construction, shortages and save/reload. Build, package identity, actual template compilation, syntax, static contracts and whitespace checks passed. The final HTML/CSS, JavaScript, scripts and tests are byte-identical to the tested compact candidate `f139a3d`; all mechanics and rule inputs remain identical to published head `4f13d59`. Previous full-browser/rule/balance evidence remains historical and was not rerun. No new product text row, formula or schema was added.

Fresh Orcha main remains `586790248887386372f7d1562de25c13df8be9f5`; exact shared and merged-parent contract hashes are in the evidence JSON. The effective parent record supersedes earlier parent selections while preserving their historical evidence. A matching synthetic save/package is retained under ignored `balance-results/compact-rebase-69fea17/`. Publication uses an exact lease against `4f13d59`, preserves the PR's current main target and draft status, and releases only the owned branch protection after remote confirmation. Chromium automated evidence only; no merge or deployment.

### Fired-clay pipe firing cost

Each new pipe copy now costs **2 Craft + 2 Fire**, paid once at construction start. `equipmentProject("pipes")` now uses the Fire price already held by the canonical pipe definition; the shared project affordability guard, atomic debit, price display and cancellation loss apply without another purchase path. Spring flow still doubles per completed copy, with three copies maximum and no ongoing pipe fuel consumption. Existing paid work retains its saved work and completes without another payment; no save schema or migration change is needed.

Verification passed **31 focused rule cases**, **17 balance scenarios** and **5 material-browser journeys**, plus build/package/template compilation, syntax, static contracts and whitespace. The new regression covers all three prices, exact versus insufficient Fire, atomic denial, completion at zero Fire, saved paid work and cancellation without refunds. Browser proof verifies the visible 2 Craft/2 Fire price, disabled affordability state, actual debit and completion after reload. Existing legal active/regular balance policies still reach the opening at 5620/6565 simulated seconds and exercise pipe-supported expansion. These are automated/synthetic results, not an accepted pacing target or actual-user evidence. No new product text row was added.

README -> material contract -> `equipmentProject()` -> `canStartProject()` / `startProject()` -> `tests/rules/material-prices.test.cjs` and `tests/browser/materials.spec.cjs` is the bounded change/verification route. [Pipe cost evidence](clay-pipes.evidence.json) records current Orcha revision/document hashes, source and changed-file hashes. A matching synthetic save/build is retained under ignored `balance-results/clay-pipes-fire-cost/`. Publish on the existing draft PR, without merge or deployment, retaining owned writer protection through remote confirmation.
