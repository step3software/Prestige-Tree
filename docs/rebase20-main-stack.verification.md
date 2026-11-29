# Compact interface rebase onto updated Council

PR #20, original head `e516369e1ca5e978e93ac67d03cb0ec67b97606d`, was rebased onto `codex/settlement-council` at `4c93c63e31896857d216799f4dc5e16f036af74a`.
Original history is retained locally and on GitHub at `backup/compact-before-main-stack-rebase-20261128`.

The compact-interface commits were replayed onto the published Council head.
Main's three-copy families, work-only first tiers, paid-work snapshots, exact
housing and source-selected dev/prod save policy remain. Compact stack buttons
keep current prices/counts/effects and requirement-only locked tiers. Shared
contextual help and fixed feedback slots retain the interface-density contract.
Save version 0.95 and the parent migrations remain unchanged.
Existing tier-count text is retained to identify purchased housing capacity and
the next tier's cap. The geometry fixture now has three basic huts and one
thatched hut (25 capacity); viewport and feedback bounds were not relaxed.
Non-spending Organization requirements stay visible before purchase. The compact
Activity status retains its complete migration-cancellation detail in keyboard
accessible help; the browser check verifies both the summary and that detail.
Developer trace: README → developer guide/interface density → index.html/civ.css
and display metadata → interface-density and materials Chromium journeys.

`npm test` passed 228 rule/save/runtime/balance tests and 51 Chromium
journeys, plus build/package/Vue templates, syntax, static boundaries and both
sensitivity checks. Rendered checks use fresh synthetic contexts; pacing is an
observation, not an accepted target. Current run evidence supersedes earlier
verification for the changed revision pair; it supplies no human approval.

The [evidence JSON](rebase20-main-stack.evidence.json) records verified
Orcha main revision/catalog document hashes, local contract revisions/hashes,
exact parent/original head, tested file hashes and writer/publication provenance.
Only this session's exclusive fence is released after remote verification.
The PR remains unmerged and undeployed; no permission, lifecycle or activation change.
