# Festival challenge cards

The owner requested a branch from `docs/trade-time-plan`, a mockup following the
forked game's challenge design, and then approved that direction in chat. This
change implements that bounded presentation update. Economy rules, save state,
deadline qualification, rewards and reset commands retain their existing owners.

## Reference and implementation

The original Prestige Tree's Hindrance challenges use rounded `.hChallenge`
containers with a title, prominent button, goal, reward and current effect.
Their green `done` and gold `canComplete` backgrounds make progress recognizable.
Reference: [upstream challenge component](https://github.com/Jacorb90/Prestige-Tree/blob/cec9198c8ce9a5c6d107179871cbe84fab92ae0d/js/components.js),
with the retained silhouette and palette in this fork's `style.css`.

`index.html` replaces Festival's text rows with those cards. `civ.css` scopes the
presentation to `.festival-card`: pink available cards, green earned levels,
gray locks, a cyan running border and gold ready cards. Text identifies every
state as well. Completed challenges remain repeatable. A ready card's Finish
button uses the existing Hold festival confirmation and command; cancelling
either start or completion preserves progress. Missed deadlines retain Retry.

The cards wrap across the resource pane on desktop and stack on narrow screens.
Unlike the original translucent text, the cards use opaque dark text for contrast.
They are 320px tall to reserve the active attempt's clock and earned-Time status;
buttons retain their dimensions as the state changes. The rest of Time's panel,
tree and header retain their existing layout.

Open [the isolated interactive mockup](festival-challenges.html) directly in a
browser. Its selector demonstrates all six sample states without reading or
changing a game save. The mockup's sample values are illustrative; the live panel
derives everything from `festivalView()` and the existing session.

## Outcome and text placement

Task: choose an unlocked level, inspect the goal and reset consequence, start a
fresh run, monitor newly earned Time and hold a qualifying Festival. Recovery:
cancel the confirmation or retry a missed deadline without losing completed levels.

The goal, completion count, deadline and active progress move from existing rows
into each card. The title names the challenge rather than repeating it on the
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

See [the run evidence](festival-challenges.evidence.json) for exact revisions,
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
