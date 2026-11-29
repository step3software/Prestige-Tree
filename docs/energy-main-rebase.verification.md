# Energy rebase onto current main

PR #19 was rebased from its former Craft parent `b7942d5` onto main
`47bc0bc9af9f3c3206c352bfcf6a56a9f770c0c8`. The four Energy commits were
replayed; the Craft ancestor is already represented by main's merged #25.
Original history remains at `backup/energy-before-main-rebase-20261128`.

Conflict reconciliation retains main's three-copy equipment families, work-only
first tiers, exact hut cohorts, paid-work snapshots, Food storage, route costs
and source-selected dev/prod migration policy. Energy owns navigation for the
existing Fire state; Cooks share labor and vessels use the current stack button.

The two old 0.94 layouts now convert to 0.95. Actual complete source graphs and
codecs at old Energy `a9a6c8387cbe1b7e9db160319d62e96ece3fdc73` and current
main exported the fixtures in `tests/fixtures/energy-main-v094.json`. Both
policies retain active Gather/Water work, stocks, valid Cooks and surviving paid
construction. Prod retains its explicit historical conversions; dev drops removed
content without compensation. Current malformed construction cannot trigger a
historical reconstruction. That regression failed before the version boundary
was tightened and passes afterward; failed loads leave the live settlement intact.

`npm test` passed on the final runtime bytes: 219 rule/save/runtime/balance cases,
43 Chromium journeys, build/package/Vue templates, syntax, static contracts and
both sensitivity checks. The focused final migration run passed 19 cases. Browser
checks cover keyboard/reload, Energy-only Fire controls, current vessels, rendered
absence of retired features and desktop/narrow reflow. Pacing is synthetic evidence,
not human acceptance or a target. No real player profile or production data was used.

Developer trace: README → developer guide → `migrateData()` → stack/Cooking
conversion → `validateData()` → `energy-main-rebase.test.cjs`. Exact verified
Orcha main revision, catalog/document SHA-256 hashes, canonical project document
hashes, replay mapping and tested source hashes are in the companion
[evidence JSON](energy-main-rebase.evidence.json). The retained `master` registry
entry was not edited: explicit main authorization and effective AGENTS govern.

The installed exclusive branch writer remains protected through verified
force-with-lease publication. Existing review evidence predates this revision
and must not be treated as current approval. No merge, deployment, milestone
acceptance, permission change or service activation follows.
