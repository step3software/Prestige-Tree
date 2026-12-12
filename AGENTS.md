# Prestige Tree agent entry point

Resolve repository identity, project source and local contracts from
[.orcha/repository.json](.orcha/repository.json). Development belongs in
`step3software/Prestige-Tree`; `Jacorb90/Prestige-Tree` is upstream. The canonical
project source is `main`. Preserve the upstream licenses and attribution.

For each new task, actually read current Orcha
[AGENTS.md](https://github.com/Wisteria-Psychological-Services/project-management-orchestration/blob/main/AGENTS.md)
and [intent routing](https://github.com/Wisteria-Psychological-Services/project-management-orchestration/blob/main/docs/agent-workflows/intent-routing.md),
then load the selected procedure and only applicable contracts from its
[catalog](https://github.com/Wisteria-Psychological-Services/project-management-orchestration/blob/main/standards/catalog.json).
Resolve published `main` afresh and verify document hashes against that exact
revision using Orcha's `standards_resolver`; record the revision and hashes in
run/PR evidence. Links alone do not load instructions. Shared standards need no
project version pins or per-module adoption. Unavailable required instructions
block the affected work; offline workers use the host's verified captured text.

Read the [development guide](docs/developer-guide.md) for local code ownership,
commands and verification, and the [documentation index](docs/!general-info.md)
for game engine features. Load Orcha's readable-code standard for code changes
and reviews. Reviews check both current shared and applicable local standards,
mapping requirements to implementation and verification evidence and reporting
violations and unresolved checks.

Use dedicated project branches/worktrees under
`C:\Users\PhillipCurry\projects\codex`. Confirm exclusive writer protection for
the exact branch/checkout before editing, using installed verified support and
Orcha's [control definitions](https://github.com/Wisteria-Psychological-Services/project-management-orchestration/blob/main/docs/pr-development-coordination.md#branch-ownership-review-holds-and-integration-intent).
Preserve other writers and uncertain publication outcomes. Do not activate a
default-off coordinator. Publish focused changes as unmerged PRs to this fork's
`main`; leave upstream and protected branches untouched. Release or transfer
only owned protection after verified completion.

GitHub Actions runs are manual-only. After the intended changes are ready and
focused local checks pass, push the branch and explicitly dispatch the Game
regressions workflow once for that branch. Verify the run matches the published
head and report its result; do not trigger runs for each intermediate commit.
See the [manual CI commands](docs/developer-guide.md#manual-github-actions).

Questions, investigations and reviews remain read-only. Onboarding does not
enroll or accept milestones, authorize unrelated implementation, activate
automation, change permissions, merge or deploy. The manifest retains existing
lifecycle authority (`legacy`); repository milestone cutover requires its own
verified authority. `docs/milestones.md` describes in-game rewards, not delivery
milestones; future delivery specifications belong under `docs/milestones/`.
