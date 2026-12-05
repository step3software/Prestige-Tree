# Money and Time milestone requirement correction

The owner requested an isolated branch from PR #30 with persistent milestone requirements on Money and Time, retaining active features. The owner then explicitly confirmed that both branches' actions must require Organization milestone 10 after every higher reset, and that active Festival challenges have no exception. This supersedes the original TIER01 permanent-access rule without changing its historical evidence.

Original source: PR #30 `docs/trade-time-plan@712e1edc29d45449a7ba224719e39cc6e550a8d3`. Before publication, the branch was synchronized with parent `25206ce166c103208bc2291d337193b5478d4231`, preserving its 100-Food-per-Merchant and crew-scaled travel changes. It was then synchronized with `5264e315efa94b2654844a7b12b56cdc8c210026`, retaining the Festival cards and atomic supply-quantity funding from PRs #34/#35. Overlapping documentation, caravan validation and tests were reconciled and checks rerun. Work branch: `codex/money-time-unlock-messages`. The PR is stacked onto `docs/trade-time-plan`; final integration target is `main`, after PR #30. Other branches, approvals, permissions and services are preserved. Merge and deployment are outside this request.

## Behavior and owning code

Follow README → developer guide → `resourceAvailable()` / `resourceVisible()` in `js/civilization.js` → the existing locked-panel slot in `index.html` → `tests/rules/milestone-ten-unlocks.test.cjs` and `tests/browser/money-time-unlock.spec.cjs`.

- Milestone 10 owns action access, including Time earning and challenge start/retry/finish. Spending Organization or lower prestige retains the earned peak; a higher reset clears it. Completed runs never bypass this gate.
- Completed runs, banked currency and paid pending supplies keep relevant nodes inspectable. The selected locked node and balances survive the existing codec/reload path. No new saved state, schema version, timer or discovery ledger is introduced.
- The requirement is derived from current access, independently of the general event message. Active supplies and the Festival growth multiplier stay effective and visible. Pending supplies remain paid but inactive; existing caravan and challenge contracts remain inspectable.
- Already-paid caravans from the earlier permanent-access candidate can finish their existing contracts after loading. Their crew/reward/duration and overcommit checks remain enforced; a locked branch cannot dispatch another caravan. The real send → encode → historical gate-state fixture → decode → advance regression verifies a single payout.
- Challenge deadlines continue below milestone 10 while Time earning and controls remain locked, as the owner selected. This correction does not retune deadlines or assert that the short challenges are achievable under the new rule.

## Text rows and rendered evidence

The required milestone heading reuses the existing locked-panel position and Energy's heading treatment. Omission would hide the current blocker; hover/focus help would hide the normal recovery path. No competing temporary message owns this slot.

The locked panel replaces the full operating controls with compact, conditional summaries of existing state: active supplies, pending supplies, a retained caravan, the Festival bonus and an active challenge. Each is shown only when there is retained progress. These reuse existing domain labels and values; omitting them would conceal paid or active features, which the owner explicitly asked to retain. They do not appear alongside duplicate unlocked controls.

The Chromium fixture completes actual Money and Time prestige commands, checks active and pending supplies, visits both nodes by keyboard, changes the Population event, leaves/returns, saves/reloads and crosses Organization 9 → 10. It compares benefit bounds before/after event feedback and checks that requirements/benefits fit at 1280×800, 390×844 and 320×844 without horizontal overflow. Existing milestone-ten journeys verify the real tenth Organization prestige and useful first-action placement. Energy, compact-header, purchase, failed-worker, save-failure and touch-help journeys remain in the verification set.

Generated screenshots are reproducible under `test-results/unlock-{money,time}-{1280,390,320}.png`; those outputs remain ignored. Desktop and 320px renders were visually inspected for hierarchy, readable wrapping, visible blocker/bonus and preserved tree/panel composition. The new regression first failed against the unchanged PR #30 package because the requirement was absent, then passed with the correction.

## Standards and checks

[Machine-readable evidence](money-time-unlock.verification.json) records the exact source revisions, governing document hashes, verification commands and results. Applicable current Orcha catalog hashes were verified using its `standards_resolver` at `efb03acc586c291ae57226ec7806fccfa9239fb2`; proposed UX governance was not treated as adopted policy. Project root instructions, manifest and documentation index were checked at canonical main and the parent PR revision; local UI, state/save and delivery contracts were read.

| Requirement | Implementation and verification |
| --- | --- |
| Owner's persistent requirement and retained features | Locked-panel heading and conditional summaries; desktop/narrow event, navigation, reload and boundary journeys |
| Milestone gate and no challenge exception | Shared rule owner; rejected commands preserve state; Time stays fixed while challenge clock advances below the threshold |
| RC-01–06, RC-08 | README/developer-guide route, named access/visibility predicates, shared command guards and canonical state; complete source/diff inspection |
| RC-07 | Focused gate, prestige-order, bonus, pending-state, save, malformed-state and old-caravan tests; retained full rules and browser suites |
| ID-01–04 and local UI contract | Existing lock slot, conditional state summaries, full rendered frame and useful unlocked action placement; no new CSS or help mechanism |
| ID-05 | Benefit bounds stay fixed as event feedback changes; retained header, staffing, save-error and temporary-feedback geometry checks |
| Canonical save model and recovery | No schema change; shared detached visibility validation; existing atomic failure/recovery tests plus retained-trip regression |
| Source, ownership and publication | Dedicated worktree and fenced writer claim; parent/base observed and recorded; publication remains a separate unmerged stacked PR |

This is automated synthetic and rendered Chromium evidence. It does not claim human pacing acceptance, screen-reader acceptance, another browser, an installed deployment or owner acceptance of the historical milestone.

Final combined verification: **271 rules tests passed; all 75 distinct Chromium journeys were verified**. The full browser run passed 74 and exposed an obsolete first-Festival card selector from the parent update. That test-only expectation now uses `Locked · Spring`; all six related milestone/benefit journeys then passed. Runtime source stayed unchanged. Build/package, syntax, static contracts and both sensitivity stages passed. Browser verification used isolated port 4197; the existing 4173/8000 services were preserved. `git diff --check` passed.

The final post-commit base fetch observed `443173512e24bd05c19024a4dab19c8dbdeb242a` (PR #36 purchase-label wording). The owned commit rebased cleanly from `01cb326` to `f1dead3`; JavaScript bytes remained identical. Build/package/templates, static contracts and all **31** related civilization/milestone/benefit browser journeys passed on that combined candidate. Final evidence amendments change documentation only.
