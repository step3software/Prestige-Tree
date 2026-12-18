# Classroom layout mockup

Run `npm ci` in the checkout, then open `index.html` for one and three built classrooms, or add `?state=one` / `?state=three`.
This standalone preview does not read game saves. The implemented game UI follows
this design; see implementation-evidence.json for its scope and checks. Teachers and Students use the actual `createRangeControl()` component from
`js/components.js` and its unmodified checkbox styling from `civ.css`. One Start semester button beneath each grid starts all selected idle classes.
Each running card retains its own countdown. A zero teacher or student selection
leaves that classroom out; an already-running classroom continues unchanged. Build and prestige
only identify themselves as preview actions.

Two columns use square 224px cards at the supplied 492px viewport. At 390px and
320px they retain two columns and a 224px minimum height to keep labels and controls
readable. The three-room state includes an idle partial selection and an active
countdown. Prices use PR 33's existing 100× classroom progression.

The proposed partial-student selection illustrates the requested sliders; PR 33
currently launches a fixed one-teacher, five-student class. The implemented game now uses these selections for atomic semester starts. Its illustrative quote uses the documented per-person prices
and 60-second duration.

The existing staff, quote, semester/countdown, and build rows are reused. No help
paragraph is added to the operating cards. Study yield sits in the card footer while idle and in the quote slot while
running; prices remain visible before starting the semester.
The scenario captions exist only in this comparison artifact.

Source: PR 33, `docs/later-tier-ideas` at
`b0f2e8f5db745a780311f2b4cf2687e055d7e09c`. Shared standards and local instruction
hashes are recorded in `standards.json`. The follow-up implementation is authorized by the owner request in this chat;
merge and deployment remain separate.

Validation: headless Chromium at 492/390/320px passed two-column layout, square
cards at 492px, no horizontal overflow, keyboard checkbox/quote updates, stable
Start semester button bounds, disabled running controls, and no page errors.
Screenshots: comparison.png, one.png, three.png. The implementation updates the owning game UI and classroom commands.

The teacher maximum is 1 and student maximum is 5. The shared component selects
checkbox mode automatically; checked indicators fill cumulatively. No range inputs
are rendered in these mockups. Vue loads from the locked local npm installation.

The semester action reuses the action area beneath the grid, replacing per-card
launch buttons. Card footers show Study or their individual countdown. No extra
instruction row is needed; zero staffing displays Not selected in that footer.

Tier 4 prestige is a centered 140px square above the balances and classroom grid.
Start semester remains the single class-start action below the grid.
