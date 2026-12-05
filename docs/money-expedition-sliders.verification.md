# Money expedition quantity controls

Owner-requested correction: remove Money's Buy buttons and let the quantity
controls set the price of Fund expedition. This supersedes the separate browser
purchase step in TIER01-AC03; the existing full-reset/currency-loss rule remains.

Source: `step3software/Prestige-Tree` `docs/trade-time-plan` at
`712e1edc29d45449a7ba224719e39cc6e550a8d3` (parent PR #30).
Before publication the parent advanced to
`25206ce166c103208bc2291d337193b5478d4231` (100 Food and 30 base seconds per
Merchant). The correction rebased cleanly from local commit `a48299d` to
`f09cb2c`; its focused rules, static/package checks, full browser/rule suites and
matched layouts were rechecked on that combined source. The snapshot retains both
the original document observations and exact rebased-source document hashes.
Work branch: `codex/money-expedition-sliders`, isolated beneath
`C:\Users\PhillipCurry\projects\codex\games` with the installed fenced writer.
The parent remains unchanged. Integration order is this bounded correction into
the parent, then PR #30 into `main`; neither merge nor deployment is authorized.

Current Orcha `main` was freshly fetched at
`efb03acc586c291ae57226ec7806fccfa9239fb2`. Its `standards_resolver.workflow_context`
verified the fix workflow and selected catalog hashes. The exact shared and
source-document SHA-256 observations are in
[the run snapshot](money-expedition-sliders.standards.json), rather than project
version pins. Root instructions apply throughout; no nested instructions exist.

## Behavior and trace

README → [Money/Time developer route](developer-guide.md#money-and-time-development-099)
→ `index.html` → `js/components.js` `expeditionFunding` / `prestige` →
`js/civilization.js` `supplyPurchase` / `tierThreePreview` / `tierThreePrestige`
→ [trade rules](../tests/rules/trade.test.cjs) and
[browser journey](../tests/browser/trade-time.spec.cjs).

Selections are unpaid view state, start at zero and can be cleared. The existing
range component retains keyboard/touch operation. The funding action displays
the combined geometric price and the incoming manifest. Confirmation revalidates
the entire selection before changing canonical state. Empty, invalid, over-cap,
locked and unaffordable funding cannot reset or partially purchase anything.
Cancellation preserves canonical state and the selection; success clears the
selection, replaces the active manifest once and retains the existing reset.
Previously paid pending supplies count once without another charge. There is one
unchanged save model; existing headless purchase policies remain supported.

| Requirement | Implementation and verification |
| --- | --- |
| Requested controls and combined price | Both Buy buttons removed; 0/5/15 Money and combined-kind changes exercised through native controls |
| Atomic failure and confirmation | Rules compare complete state before/after invalid and insufficient commands; browser dismiss/accept and reload use actual package/codec |
| RC-01–08: discoverable owners, explicit state/effects, focused proof | Developer route updated; pricing stays in rules, selection in view; complete source/test/documentation diff inspected |
| ID-01–04 and local density | No added text row; price reuses the funding action, incoming reuses its existing paragraph, heading shortened; rendered matched layouts below |
| ID-05: stable temporary feedback | Desktop/390/320 Money journeys compare Send and following-heading bounds before/during/after Merchant shortage; selection never writes a transient status row |
| Existing reset, snapshots and saves | Existing trade/Festival/save, milestone-access, full balance and browser regressions retained |
| Authority and publication | Exact source dependency recorded; only isolated owned branch changes; PR remains unmerged |

## Rendered evidence

Matched fixtures: earned milestone 10, 25 Money, idle caravan, otherwise founding
settlement. Before uses the rebased parent HTML and two changed scripts; after uses
the generated candidate package. Other assets are identical. Existing browser
selection scroll behavior is the same in each pair. Coordinates below are viewport
coordinates immediately after selecting Money (after also selects one speed level).

| Viewport | Header height before/after | Send top before/after | Fund top before/after | Page-height reduction |
| --- | --- | --- | --- | --- |
| 1280×800 | 36 / 36 px | 204.83 / 204.83 px | 756.03 / 660.03 px | 96 px |
| 390×844 | 64 / 64 px | 200.83 / 200.83 px | 815.42 / 700.42 px | 115 px |
| 320×844 | 82 / 82 px | 200.83 / 200.83 px | 869.42 / 754.42 px | 115 px |

No horizontal overflow in any pair. Fund expedition fits within the selected
viewport after the correction. Supply sections, names, active/pending values,
selection counts and reset disclosure remain readable. Full-page screenshots were
visually inspected; generated journey captures are in ignored `test-results/`.
Keyboard Space changes quantities; Enter dispatches; touch selection, cancellation,
confirmation and saved active effects are covered at all three widths.

## Checks

- Focused trade/Festival/save rules: 19 passed after rebase (17 before the parent
  added its two caravan regressions).
- Focused Money/Time and milestone-access Chromium journeys: 9 passed.
- Full Chromium regression suite: 72 passed after rebase (4.5 minutes), including density,
  keyboard/touch, saved-state recovery and both prestige orders.
- Full rebased rule suite, including active/regular balance simulations: 269 passed
  (391.7 seconds). Package integrity/template compilation, syntax, static boundaries
  and all static sensitivity checks passed.
- Original-source regression probe: missing combined quote reproduced; candidate
  quotes 25 Money for one slot plus two speed levels and funds that manifest.
- The gameplay sensitivity harness initially failed to locate the changed
  `prestige` signature. Its owner markers now match function names independently
  of parameter lists, retain the exact one-reset mutation assertion, and exercise
  direct selected-supply funding for the higher reset. Both real lower/higher
  missing-Population-reset mutations are checked by `npm run test:sensitivity`.
- These are every `npm test` stage, executed separately to run Chromium on isolated
  port 4297 because default 4173 is occupied. The existing server is preserved.

All browser proof is synthetic Chromium against local built bytes. Screen-reader,
actual-user and production acceptance are not claimed. No save-schema migration,
service activation or paid dependency was introduced.
