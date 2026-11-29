# Organization prices and Hunt correction

## Scope and source

The owner's requests are to spend Organization on Explore farther afield and Hunt bigger game, convert existing Organization upgrade prices into requirements, restore Hunt at Organization 2, and replace the Wooden spear crew reduction with 1.2x speed and 1.5x Food per copy. Source: `step3software/Prestige-Tree`, `codex/craft-repeatable-buyables` at `bb0405cdd3e7e35d23ea653c44d7ac765452a339` (PR #25). The bounded correction uses its own `codex/organization-prices-and-hunting` worktree. Existing Energy/Council/UI branches remain unchanged. This PR depends on Craft's equipment stacks and save-policy work.

Current canonical project main was separately observed at `77732ea52b25b9e51c805dc22c30cf67a0270984`. The current Orcha registry has no Prestige alias/entry; verified existing repository context resolves the target. Effective project AGENTS selects main despite the retained historical manifest's master value. The owner's preceding explicit Craft source selection and latest-work context select this unpublished parent; its contracts are identified separately from canonical main. No manifest/lifecycle policy changed.

## Requirements and evidence

| Requirement | Implementation and check |
| --- | --- |
| R1: Both route buyables spend 2 + their own level once | `projects` exposes `organizationCost`; `canStartProject` checks funds and labor; `startProject` records the held peak before deducting. Food-buyable tests check both routes, insufficient funds, busy starts, cancellation, next-level prices and mid-construction codec reload. |
| R2: Permanent upgrades require their former Organization price without spending it | Definition-owned `organizationRequired` feeds `upgradeView.canBuy`; existing milestone visibility and non-Organization prices remain. Coordination tests cover all six purchasable upgrades, below/at balance, exact other costs, atomic denial, duplicate purchase and reload. The retained hidden overseer definition follows the same field; its direct purchase remains prohibited. |
| R3: Hunt unlocks permanently at Organization 2 | `featureAvailable` uses the earned peak, independently of Craft and stale discovery flags. Early-milestone/Food tests check 1/2, zero Craft, spending to zero and reload. The browser journey verifies absence at 1, visible Hunt at 2, three-worker dispatch and continued visibility after spending/reload. |
| R4: Each spear copy gives 1.2x speed and 1.5x yield, without reducing crew | `actionDefinition` divides duration by 1.2^copies and multiplies yield by 1.5^copies. Tests cover all three copies, bigger-game crew rounding, Copper knives composition, actual dispatch, unchanged active snapshots and codec reload. |
| R5: Shared labor, snapshots, saves and current model remain authoritative | All changes stay in the existing rules/view owners. No saved field or migration mode was added. Current 0.94 counters and active paid work retain their identities; earlier work is not charged retroactively. Existing purchases are retained without refunds or compensation. The existing codec, survival, stack, prestige and browser suites exercise those boundaries. |
| RC-01/02/06/08: Discoverability, names and traceability | README -> developer-guide Food/Organization/MS1-3 routes -> civilization rules -> `index.html` -> the named focused tests. Canonical design and local code map describe the revised prices and spear effects. All changed source, markup, docs and assertions were inspected. |
| RC-03/04/05/07: State ownership, simple guards and behavioral proof | One rules owner performs guards and mutation; derived views distinguish `organizationCost` from `organizationRequired`. No extra UI state, persistence layer or generic mechanism. Focused tests assert observable balances, dispatch contracts and safe rejection; browser tests use the built app. |
| Coordination / delivery | Verified installed fenced writer claim 2751 protects the isolated correction through publication. Existing project branches and approvals are preserved. Commits are pushed as created. PR stays unmerged; no deployment or activation. |

The original route regression failed with 3 Organization still held after a supposed 2-point purchase. The requirement regression exposed the old price/milestone representation. Hunt's source gate depended on Craft/spears instead of the Organization milestone. One inherited economy assertion still expected the retired two-person crew; it now asserts five after bigger-game scaling, while preserving its saved-trip assertions.

No persisted schema cutover is needed: the new price/requirement properties are derived definitions, and spear levels retain their existing counter. No removed game content, dual reader or legacy runtime was introduced. Existing dev/prod save policy remains untouched. TypeScript/React supplements, service activation, real-user usability and deployment checks are not applicable to this JavaScript rule correction.

## Verification

Passed: **41 focused rule tests**, **196 rule/save/runtime/balance tests**, build/package identity, real Vue compilation, syntax, static boundary/negative sensitivity and the real prestige mutation check. The browser run passed 35 unaffected journeys; the final three affected journeys passed together after updating inherited assertions for active Hunt (Recall while busy) and the new requirement text. The final HTML construction note was rebuilt and package/syntax/static checks passed again. Exact full final-head CI is recorded in the PR/handoff. Synthetic legal active/regular policies use actual commands and real game time; no resources or purchases are granted. The existing policy reaches Hunt and builds spears through the normal rule path. Balance assertions update the obsolete spear crew expectation rather than changing tolerances. No pacing target was supplied.

## Governing document hashes

| Source revision | Document | SHA-256 |
| --- | --- | --- |
| Orcha cc45f3c | AGENTS.md | 6f832fe94b7a9b1a77560bf811bf6aef76da2567009db5e9d815a33f720d1888 |
| Orcha cc45f3c | README.md | 847dab7c34dcee9a575ca90d5b50ac383b4fde239d97145fa79dd562be6d28e5 |
| Orcha cc45f3c | config/repositories.json | 18cf54987abcdec4b58089eaa6091fc636e94e2f18bfeec149fb836e9a782e86 |
| Orcha cc45f3c | standards/catalog.json | 5850f5eb70397db5dccede9b9dbbf5de27861a8cfcb8676cda6337b608532651 |
| Orcha cc45f3c | docs/pr-development-coordination.md | 939b59a53584e981798733a2292b3318f00d15ee01f230cb63a87f2eaf22bf0e |
| Orcha cc45f3c | docs/agent-workflows/intent-routing.md | 3b79f640a17fcdaa15ace38ee77a8bd7eda611a62ccfc9ac9c336bfd5f9387ed |
| Orcha cc45f3c | docs/agent-workflows/fix.md | 5ccd0b047ab4f7afc906e3ab6a77c03eeda76b2f771ceb47322b4386e26c61c6 |
| Orcha cc45f3c | docs/standards/no-legacy-modes.md | 913c1f945d15457cfcd3579bcef61fbe8f73757b57bc8e92dd9999181a834156 |
| Orcha cc45f3c | docs/standards/readable-code.md | fdd9cb4cf7af821d5a3ab5267020b7ce2b8ee93e76cc419ecc436e478655e58e |
| Orcha cc45f3c | docs/agent-workflows/review.md | d0a6df1eb01857876d799cc1997dc3c021ec59e0b377fa207ae4187067d9c05b |
| Craft bb0405c | AGENTS.md | aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6 |
| Craft bb0405c | .orcha/repository.json | d697ffc8ff826964f1552479386997e023f2eb5b3de9240715f7b50c4bbc8585 |
| Craft bb0405c | README.md | d895efd2ae7ad65e4413748dfa328a66728f6afa9d860cc0312cb004cea317c4 |
| Craft bb0405c | docs/!general-info.md | b1bdbc84c5ebd31252a5ecbaea92d9f05fc4e852e043fce9d0fc8c433bb12f36 |
| Craft bb0405c | docs/developer-guide.md | d83d2c79fb4dfe4b9c4c8bab7c30f7884af89816900d3a82fb58c6b10a1850c4 |
| Craft bb0405c | docs/civilization.md | 67b345e66b5783005e3632f86185977d29420fab11852a12f964cf1d554411a5 |
| Craft bb0405c | docs/balance-testing.md | 914eb9c41692818afcb6b6208aec86ce9d9f358e4d411a2068dea5e726984727 |
| Canonical main 77732ea | AGENTS.md | aca5c332ba10d11ee6fbcc74c9f97e931451ae89289b2a035521007c83682ca6 |
| Canonical main 77732ea | docs/!general-info.md | b1bdbc84c5ebd31252a5ecbaea92d9f05fc4e852e043fce9d0fc8c433bb12f36 |
| Canonical main 77732ea | docs/developer-guide.md | 8795030260e4dc0b1219ad2fc2f960f87c7d614cc956ea9a9b10749d81019312 |
| Canonical main 77732ea | docs/civilization.md | 96d58b9341ca3ff00a2699590caa03514484bb4c56e30263b992c23ef65a3ae3 |


Synthetic active and regular legal Food scenarios entered at 6,455s and 7,300s and completed all exploration/bigger-game/sickle purchases by 6,485s and 7,360s respectively. These are game-time observations under the existing 5s/20s decision cadence, not accepted pacing targets. The retained rough/fixed balance comparisons also passed in the 196-case run. The source-only review found no unresolved defect in the bounded correction; no broader readiness or deployment claim follows.

| Run artifact | SHA-256 |
| --- | --- |
| organization-cost-focused.log | ae35f76bc9108552ccf6071f5cfdf85d578e955fba58324a9fd42d8d27be317c |
| organization-cost-final.log | 9b3d26c05ee5b0cee88bac44e298fb5b442f85639a4a46bcf4e64a0c832f3dff |
| organization-cost-browser-final.log | ba51cd60f270489b310d74f8621cf3965cafbe4747efb9147aae2f8ccf173e8c |
| organization-cost-browser-focused.log | 94520e3452b1935bea7b4a63875ef270ff2ccb500a0acd7a10e62c6c9f33f665 |
