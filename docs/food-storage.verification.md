# Food storage and locked buyable tiers

## Scope and source

Owner request: add woven and earthenware Food storage buyables; a locked next tier keeps a disabled button whose entire text is its unlock requirement. Selected source is `step3software/Prestige-Tree`, `codex/craft-repeatable-buyables` at `0339faff49f14a9eef557fe930c1c34eaf7e0228`, after the owner merged PR #26. Work is isolated on `codex/food-storage-buyables`. The existing registry has no Prestige alias, so verified repository/task context supplies identity. Effective AGENTS selects canonical main despite the manifest's historical master field; this follows the owner's established Craft stack. No lifecycle policy or other branch changed.

## Requirements and proof

| Requirement / contract | Implementation and observed evidence |
| --- | --- |
| R1: Two Food storage tiers | `foodBaskets` and `foodJars` extend the canonical equipment registry, material rows and stack list. Three woven copies cost work only and add 10 storage each. Three earthenware copies cost 1 Craft plus `0.5*1.5^level` Fire each and add 20 each. Capacity is 50 + woven*10 + jars*20 + hearth storage. Completing all six gives 140 before hearths. Counts arrive at completion; knowledge alone changes neither stocks nor capacity. |
| R2: Explicit requirements without future-tier details | `equipmentRequirement` names missing knowledge, predecessors, Fire, Cooking or fields. Both resource and Fire vessel buttons use a requirement-only branch when `available === false`, retaining native disabled behavior. Tier-count and retention text omit unpurchased locked future names. Housing uses its same requirement-only rendering. Busy/unaffordable unlocked tiers keep their normal names/effects/prices. Completed families show All tiers complete. |
| R3: Shared guards and persistence | Existing start/completion/cancellation, worker budget, Fire payment and both prestige paths own the new items. Tests cover predecessor and Fire access, insufficient fuel, busy commands, no cancellation refund, completion-only capacity, the three-copy cap, additive hearth storage, independent Water capacity/carrying, and reset/reload. Malformed new values reject atomically through the existing codec. |
| R4: Forward compatibility | The actual pre-feature 0.94 codec export in `tests/fixtures/food-storage-parent-v094.json` has no new counters. Both dev and prod load it with zero new purchases, unchanged stocks, paid Water work and Hunt snapshots; exporting/reloading is byte-stable. Source runtime bytes of the exporter at 728a1ac are identical to merged parent 0339faf. Current 0.94 codec defaults handle these additive fields; the existing pre-0.94 prod converter adds missing zero counters before exact inventory validation. No new mode, schema fork, refund or inferred ownership was introduced. |
| R5: Legal balance coverage | The existing policy builds the predecessor copies and new jar, and section/ending predicates include Food storage. A new active/regular regression starts fresh and uses actual commands without grants. The retained rough/fixed calibration and finite orders still pass. |
| RC-01/02/06/08: Human code route | README -> developer-guide equipment route -> `equipmentStacks`, `equipmentProject`, `storageCapacity`, `startProject` and codec ingress -> `index.html` -> Food storage/material/browser tests. Names and canonical design document the same effects and requirements. |
| RC-03/04/05/07: Ownership and proof | Existing counters and rules own state; the UI derives one conditional presentation. No extra model, storage path, UI state or framework was added. Safe denials, typed values, completion and reset are checked through public commands/codecs, including the old real-script fixture. |
| Delivery / control | Installed verified fenced writer claim 2752 protects the dedicated branch through confirmed publication. Commits are pushed as created. Leave the PR unmerged; no deployment, activation or permission change. |

## User outcome and limits

Start with learned Crafting and available shared builders. Build three woven Food baskets: capacity rises only when each finishes. The next button says only Learn Clay in Craft and is disabled, with no future name, price or effects in the Food buyables panel. Learn Clay and have Fire access: the jar name, recipe and effect become visible; buying/finishing it raises storage again. Missing Cooking/fields and housing knowledge use the same requirement-only presentation. Unfunded and busy starts do not spend; canceling releases the builder without refund or capacity; save/reload retains completed counts and paid work.

Evidence is synthetic/automated and rendered Chromium, not an actual-user study or a live deployment. Screenshots at 1280px and 320px demonstrate reflow; the requirement-only state uses readable light text on a dark disabled button. Native keyboard controls, recovery and theme checks remain in the full browser suite. Existing save schema 0.94 and dev/prod release policy remain unchanged. Reverse loading into an older game artifact is not claimed.

## Verification

- `node --test` focused Food storage/stack/material/Craft checks: 29 passed.
- Focused material browser suite: 4 passed, including Food containers, material locks, Fire vessels, housing tiers and reload.
- `npm test`: 201 rule/save/runtime/balance cases and all 37 Chromium journeys passed, together with build/package/Vue, syntax, static boundaries, negative sensitivity and the real prestige mutation check.
- After expanding an unchanged migration loop for readability: all four Food storage/save cases and syntax passed again. README changes are documentation only.
- Full final-head CI and exact published commit are recorded in PR/handoff evidence.

Active and regular legal policies reach the first Food jar after three woven baskets at 6,390 and 7,100 simulated seconds respectively. Observed capacities 150/200 include Shared hearths; the Food-container contribution at that point is 50. No new pacing target is inferred. All affected source, markup/CSS, docs, balance owners and tests were inspected; no unresolved defect was found in this bounded feature. TypeScript/React supplements, external providers and production deployment are outside this JavaScript/HTML/CSS feature.

## Governing document hashes

| Source | Document | SHA-256 |
| --- | --- | --- |
| Orcha cc45f3c | AGENTS.md | 6f832fe94b7a9b1a77560bf811bf6aef76da2567009db5e9d815a33f720d1888 |
| Orcha cc45f3c | README.md | 847dab7c34dcee9a575ca90d5b50ac383b4fde239d97145fa79dd562be6d28e5 |
| Orcha cc45f3c | config/repositories.json | 18cf54987abcdec4b58089eaa6091fc636e94e2f18bfeec149fb836e9a782e86 |
| Orcha cc45f3c | standards/catalog.json | 5850f5eb70397db5dccede9b9dbbf5de27861a8cfcb8676cda6337b608532651 |
| Orcha cc45f3c | docs/agent-workflows/intent-routing.md | 3b79f640a17fcdaa15ace38ee77a8bd7eda611a62ccfc9ac9c336bfd5f9387ed |
| Orcha cc45f3c | docs/agent-workflows/feature.md | 52279cc4869aa56c9a40efe7c2e136177feb807053783039c3c4e7dfa95170b3 |
| Orcha cc45f3c | docs/standards/no-legacy-modes.md | 913c1f945d15457cfcd3579bcef61fbe8f73757b57bc8e92dd9999181a834156 |
| Orcha cc45f3c | docs/standards/readable-code.md | fdd9cb4cf7af821d5a3ab5267020b7ce2b8ee93e76cc419ecc436e478655e58e |
| Orcha cc45f3c | docs/pr-development-coordination.md | 939b59a53584e981798733a2292b3318f00d15ee01f230cb63a87f2eaf22bf0e |
| Orcha cc45f3c | docs/development-workflow.md | efee35a23b01792973ac212ef21c304610baefa23bc21b1575e6670f25fa55b6 |
| Craft 0339faf | AGENTS.md | aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6 |
| Craft 0339faf | .orcha/repository.json | d697ffc8ff826964f1552479386997e023f2eb5b3de9240715f7b50c4bbc8585 |
| Craft 0339faf | README.md | d895efd2ae7ad65e4413748dfa328a66728f6afa9d860cc0312cb004cea317c4 |
| Craft 0339faf | docs/!general-info.md | b1bdbc84c5ebd31252a5ecbaea92d9f05fc4e852e043fce9d0fc8c433bb12f36 |
| Craft 0339faf | docs/developer-guide.md | c7c5c70dee002a4b58867ed88084149abeff7845d7563d2bd8091720cc4e144f |
| Craft 0339faf | docs/civilization.md | 69330b33ccc287cb99195b04417c8f2bf4d9d2f025c52549cccabdad4f6194f1 |
| Craft 0339faf | docs/balance-testing.md | 914eb9c41692818afcb6b6208aec86ce9d9f358e4d411a2068dea5e726984727 |

## Run artifacts

| Artifact | SHA-256 |
| --- | --- |
| food-storage-focused.log | c808594541afb64480682074871cdccebdc1e44f1a0eee95c17fb9acbcb5f231 |
| food-storage-ui.log | 82259bf249c8a0f8281cc63020d6a13d2be89eca5eb1859253e443a63342f410 |
| food-storage-suite.log | 57462a524a65e49fd6131b1c1db257e1e83b3a89750f084f66ad648906d5742d |
| food-storage-final-save.log | 86445d3c03d9e5f7678c8f4d67cf3bd4c051bac6f75ec4715a3fe583ee21ccc9 |
| food-storage-final-syntax.log | f9562a800fa11b68fcbb31eb95531e535e5cde549064cb9176df2d8177be4410 |
| parent codec fixture | b698b8547d853e03471a7a0a4f0260a48affad81e8a7304e7b4569121576bcbd |
| 1280px screenshot | 4e773eb07389a02fccb8b12b3e7df174a9a4f905c549abf6a1941c767485f89c |
| 320px screenshot | e25571ecc82d574ebba126c5029f27253078fc7191d3f2a9f12fdc2e11e8d80c |
