# Route buyable counts and caps

Owner scope: make Explore farther afield and Hunt bigger game match equipment
buyables, show their counts and start at a cap of three modified by Money slots.
This bounded change is stacked on PR #43 (`codex/additive-pipes`) at
`cb07c50be50e0ce5606dc7c9a4ae50f7c47ca758`; final integration target remains `main`.
The earlier Food/Water Money-supply pricing question remains unresolved and is
outside this commit.

## Behavior and code route

README → developer guide's Food buyable route → `projects("food")` in
`js/civilization.js` → `equipmentCap()` / `canStartProject()` → `projectViews()` →
the existing Food buyable template. Both route cards now provide the same
level, owned/max count and Work only fields as equipment. New starts stop at
`3 + active Money slot levels`; pending supplies have no effect. Completed cards
remain visible and disabled. Existing Organization requirements and route effects
are retained. Current saves need no new fields or version converter: older
over-cap counts and already-paid work remain usable through the one current model.

The player starts from Organization milestone 2, opens Food, completes route
construction and sees the count advance. At the cap another purchase fails
without mutation. Funded Money slot levels increase the next run's cap. Rules
cover base/expanded caps, rejection, pending supplies, saves and paid work; browser
journeys cover both cards, keyboard purchase, completion, disabled states, reload
and a real funded cap increase at 1280×900 and 320×900.

## Interface evidence

Reuse, rather than a new UI section: the shared card's existing effect line shows
Level owned / max; its existing count slot shows the named owned/max value. The
existing price line now includes Work only. These are required purchase facts,
following the adjacent equipment cards. No instructions, help paragraphs or new
controls were added. Existing hover/focus/tap help remains attached to each card.

Matched before/after screenshots were rendered and inspected at 1280×900 and
320×900. Both retain 180×200 cards, unchanged header heights (36px / 116px), and
unchanged first route-card positions after identical scrolling (y=677.48 /
349.66). There is no horizontal overflow, clipped card text or additional scroll
burden. Narrow views retain the established one-card column. Automated computed
styles compare route and equipment width, height, radius, font and alignment.
This is Chromium/synthetic evidence, not human pacing or screen-reader acceptance.

## Verification

`node --test tests/rules/food-buyables.test.cjs`: 8 passed.
`npm test`: build/package, syntax, static, static-sensitivity, all 291 rule tests
(including balance sections) and regression-sensitivity passed. Its browser server
could not start because port 4173 was occupied. The complete browser stage was
then run with `npm run test:browser -- --config=../route-buyables-playwright.config.cjs`
using the same configuration and an isolated server on port 4325: all 87 passed.
The existing server was untouched.
`git diff --check`: passed.

The balance suite adds a codec-loaded section fixture with MS10, two route levels
and founding stores. Real construction commands at 5-second active and 20-second
regular checks complete each third level within 120 game seconds, then reject
further starts. The fixture skips the prefix and does not establish full-game
pacing. There is no accepted pacing target or changed production/time formula;
the existing legal route scenario and rough/fixed campaign checks remain in scope.

Current Orcha main was observed at
`efb03acc586c291ae57226ec7806fccfa9239fb2`; catalog-selected feature, readable-code,
data-migration and interface-density hashes were verified with `standards_resolver`.
Exact document/source hashes are in `route-buyables.evidence.json`. Dedicated
branch/checkout writer fencing is held through verified publication. No merge,
deployment, service activation or other branch update is authorized.
