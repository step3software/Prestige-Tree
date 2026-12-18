# Festival challenge cards

The original cards follow the forked game's Hindrance challenge design. The
current [calendar and seasonal rules](../civilization.md#calendar-challenges)
replace their original illustrative deadlines and generic seasonal rewards.
`js/civilization.js` remains the owner for qualification, modifiers, rewards and
reset consequences; the view displays its canonical values.

## Reference and implementation

The original Prestige Tree's Hindrance challenges use rounded `.hChallenge`
containers with a title, prominent button, goal, reward and current effect.
Their green `done` and gold `canComplete` backgrounds make progress recognizable.
Reference: [upstream challenge component](https://github.com/Jacorb90/Prestige-Tree/blob/cec9198c8ce9a5c6d107179871cbe84fab92ae0d/js/components.js),
with the retained silhouette and palette in this fork's `style.css`.

Each Time card shows its state above the title. Locked cards are gray and available cards are teal. The active card glows blue and fills upward as the player earns Time. Credit is limited to the smaller of held Time and Time earned during the attempt. A qualifying card turns gold. Missing a deadline turns it red with a dashed outline and leaves Retry available.

Completed seasons and capped calendar challenges turn green. A calendar challenge with levels remaining shows its next level and returns to teal when available. The player can still inspect active progress while rebuilding Organization. The existing Festival settings control confirmations.

![Spring challenge at 60% on a 320px screen](time-active.png)

The cards wrap across the resource pane on desktop and stack on narrow screens.
They are 320px tall to reserve the active attempt's clock and earned-Time status;
buttons retain their dimensions as the state changes. The rest of Time's panel,
tree and header retain their existing layout.

Open [the earlier interactive mockup](festival-challenges.html) directly in a
browser. Its selector demonstrates all six sample states without reading or
changing a game save. The mockup's sample values are illustrative; the live panel
derives everything from `festivalView()` and the existing session.

## Outcome and text placement

Task: choose an unlocked level, inspect the Festival requirement and either its
calendar deadline or seasonal constraint, start a fresh run, monitor simulated
game time and Time earned, then hold one qualifying Festival. Recovery: cancel
the confirmation or retry a missed calendar deadline without losing levels.

Goal, completion count, deadline/constraint and active progress reuse the existing
card slots. Seasonal rewards show the gain per level and current factor, with
the exact efficiency divisor attached through hover/focus/tap help. This replaces
the generic reward row; no separate explanation block is added. The title names the challenge rather than repeating it on the
visible button; its accessible name still includes the challenge and level.
Reward repeats within each card because each card is a self-contained decision,
matching the requested upstream pattern. Available/locked/running/ready/expired
text is necessary alongside color. No extra explanatory paragraphs are added to
the live panel. Existing help and reset confirmation continue to own detailed
mechanics and losses. Each card reserves its status slot; temporary feedback
continues using the existing Festival feedback slot.

Verification targets: retain the existing header; keep Hold festival and the first
challenge action inside the initial viewport at 1280×800 and 390/320×844; show
multiple columns at desktop widths; avoid page overflow at 320px; keep card and
button bounds fixed through running, missed and ready states. The taller card
presentation intentionally uses more scrolling than the former compact rows to
match the requested challenge pattern.

## Verification evidence

See [current verification](../time-challenges.verification.json) for exact revisions,
instruction hashes, requirements and actual checks. The screenshots and
[original card evidence](festival-challenges.evidence.json) below are historical
presentation evidence for their recorded source. The mockup is also historical;
current rules and live cards are authoritative.

See the original run evidence for exact revisions,
instruction hashes and check results. The browser journey lives in
`tests/browser/trade-time.spec.cjs`. It exercises first-Festival locks, start and
completion cancellation, retries, exact-deadline completion, earned/locked/ready
states, keyboard completion and stationary controls at 1280, 390 and 320px.

Rendered comparison: [before](festival-before-desktop.png),
[live desktop](festival-live-desktop.png), [ready](festival-live-ready.png),
[narrow](festival-live-narrow.png). Screenshots use disposable synthetic test
settlements. No actual-user or screen-reader acceptance is claimed.

Publication remains an unmerged branch/PR. The selected parent branch is checked
after every local commit, with any new changes rebased before publication.
