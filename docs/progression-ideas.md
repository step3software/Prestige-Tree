# Later-tier owner ideas

## School tier

Reach **20 held Organization** to open **School**, **Math**, **Writing** and **Science**.
Found the School once for **$10,000** and build classrooms there.
The first costs **$100**, the second **$10,000**, and each following
classroom costs 100 times the previous price. Each room has space for **one
teacher and five students**.

Use the shared teacher (0–1) and student (0–5) checkbox controls per room, then
**Start semester** above the classroom grid to start all selected classes together.
A room with either selection at zero sits out. You can adjust idle rooms for the
next semester, which can start only when every running class has finished. The command validates the total
Money, Time, and free workers before charging or starting any room.

Classes pay **$1,000 per teacher** and **1,000 Time per student** up
front. A full class costs **$1,000 and 5,000 Time** and reserves six workers from
the shared labor pool for **60 game seconds**. A completed class pays **one Study per selected student**
into the shared pool (five for a full class) and releases its workers. A partial class reserves one teacher plus its selected students. Idle rooms leave
workers available. Selections are temporary UI choices; paid class snapshots and
their worker reservations survive saving and loading. Each room displays its own quote or countdown. School staff
generate no free-worker Time during the class.

Choose **Math**, **Writing** or **Science**. The square prestige button shows the gain.
Confirm to convert **all banked Study at 1:1** into that subject’s Knowledge.
For example, spending 15 Study in Writing grants 15 Written Knowledge and leaves
Mathematical and Scientific Knowledge unchanged. Canceling spends nothing.

Prestige ends running classes and resets progress through Money and Time,
including upgrades, supplies, Festival bonuses and challenges, subject to
[Writing Keeps](milestones/WRITE01.md). The School, classrooms, Knowledge
and subject rewards survive. Rebuild to 20 Organization to run classes again.

Lower prestiges and Time challenges preserve banked Study. They end running
classes without Study or a refund. Labor shortages also end classes before
interrupting supply work.

## Knowledge uses

[WRITE01](milestones/WRITE01.md) lists the Writing effects and prestige rules.

School shows banked Study. Each subject node shows its own Knowledge. The active 20 Organization milestone reveals all four nodes. During rebuilding, School stays visible once founded and each subject stays visible once it has earned Knowledge. Owned scrolls preserve Writing access even at zero Written Knowledge.

- **Writing** combines subjects in [Scrolls, Codices and Bound Books](#writing-formats-and-editions). Equip one work at a time. Editions improve a subject across the entire library.
- **Math** starts with Arithmetic. Total investment unlocks the other nine disciplines permanently. Redistribute Knowledge to activate scaling bonuses. [See thresholds and rates](milestones/KNOW01.md#applied-mathematics).
- **Science** previews discoveries within reach of your current Study. Earn them through [production, construction and calendar challenges](#science-discovery-chains).

## Writing formats and editions

The Writing node shows the sum of available Written Knowledge and library value. Each work on the shelf holds its full composition cost. Each subject holds its Edition investments once, regardless of how many works use it. Edition III retains Edition II’s 20 and adds 50 for a total of 70. Formats unlock automatically. Older saves recover the 30 and 75 Knowledge format fees once.

Compose distinct combinations with Written Knowledge. Subject order does not matter. Switching works is free. It changes live bonuses immediately and affects future resets. The library, formats, editions, equipped selection and discoveries survive prestige.

| Format | Subjects | Automatic unlock | Compose | Rebind from previous format |
| --- | ---: | --- | ---: | ---: |
| Scroll | 2 | Starting format | 20 | — |
| Codex | 3 | Compose 3 different scrolls | 50 | 30 |
| Bound Book | 4 | Compose 3 different codices | 100 | 50 |

Rebinding transfers the original value to the new work. For example, a 20 Knowledge Scroll plus 30 Knowledge becomes a 50 Knowledge Codex. Rebinding replaces the original, locks its subjects, adds one and preserves the equipped slot. The original still counts toward unlocks. Recreating it costs full price and does not count twice.

Start with five subjects. Composing two different scrolls unlocks Fieldcraft and Toolmaking, four unlock Kilncraft, and six unlock Coppersmithing. Seed Selection unlocks Agricultural Almanac. Solar Calendar unlocks Seasonal Rites.

Edition II costs 20 once a work contains the subject. Edition III costs 50 after Edition II and requires a Codex or Bound Book containing that subject. Each purchase applies to all existing and future works. Rate bonuses stay the same across editions.

| Subject | I | II | III |
| --- | --- | --- | --- |
| Guild Customs | Communal labor | Also 1 assigned Laborer | Also 2 assigned Laborers |
| Hearth Lore | Fire | Also 1 Bellows | Also 3 Bellows |
| Waterworks | Gravity-fed spring | Also 1 clay pipe | Also 3 clay pipes |
| Timber Framing | Build huts | Also 2 huts | Also 5 huts |
| Civic Charter | 3 Organization | 5 Organization | 7 Organization |
| Fieldcraft | Farming | Also 1 level per Food route | Also 3 levels per Food route |
| Toolmaking, Kilncraft, Coppersmithing | Corresponding material and 1 extra level per matching buyable | 2 extra levels | 3 extra levels |
| Agricultural Almanac | 1 seeded plot | 2 seeded plots | 3 seeded plots |
| Seasonal Rites | Completed seasons | Also 1 calendar level | Also 3 calendar levels |

Named milestones keep only active milestones and purchased related upgrades. Equipment allowances add after ordinary retention, up to the owned amount, and preserve the material needed by each retained tier. Huts favor brick, then thatched, then basic. Seeded plots restart at planting with Farming. Guild Customs needs purchased Laborer crews and assigned workers. Civic Charter keeps at most the held Organization.

On Study conversion Seasonal Rites keeps completed seasons and applies the calendar allowance from Year toward Second. Festival strength returns to 1× and active attempts end. Unequipping after a reset affects future prestiges only.

## Science discovery chains

Scientific Knowledge is permanent. Study previews discoveries within reach of one conversion. Each family starts with its first discovery. Earning it reveals the next one if it is within reach. Requirements from other families can block earning a visible discovery. Converting Study in **any subject** starts a new Tier 4 run. It clears production and construction counters while preserving every earned discovery. Lower prestiges keep those counters, even if they reset a field, herd, building or inventory.

Once you have Scientific Knowledge, all qualifying production counts throughout the run, even before a prerequisite is complete. Food Preservation reveals two independent paths, Fermentation and Milling. Milling leads to Baking. A discovery checks its Knowledge threshold, its parent discovery and all goals below. It never spends balances. For example, growing 100,000 Grain earns Seed Selection at 5 Knowledge even if most of the crop went into meals or seed. Buying Food or editing the balance adds nothing.

| Family | Knowledge | Discovery | Additional goals in this run | Unlock |
| --- | ---: | --- | --- | --- |
| Agriculture | 5 | Seed Selection | Grow 100,000 Grain | Harvest experience and Agricultural Almanac |
| | 10 | Animal Husbandry | Produce 250,000 Meat and grow 200,000 Grain | Ranching replaces Hunt, Grazing lands |
| | 80 | Selective Breeding | Raise 2,000 newborn animals | Breed selection |
| Food Science | 5 | Food Preservation | Produce 50,000 Meat and burn 1,000 Fire cooking | Smoked Meat |
| | 10 | Fermentation | Food Preservation and 250,000 Water produced | Grain → Beer or Berries → Wine |
| | 10 | Milling | Grow 250,000 Grain | Grinding stones |
| | 20 | Baking | Kilns, mill 250,000 Grain and burn 5,000 Fire cooking | Bread ovens and, with Fermentation, Leavened bread |
| Pyrotechnology | 5 | Charcoal | Generate 5,000 Fire | Charcoal burning |
| | 20 | Kilns | Generate 15,000 Fire and finish 100 builds | Separate High-temperature firing upgrades for food jars, water jars and clay pipes (+5% per Fire capacity, 5 Craft + 8 Fire in total) |
| | 125 | Glazing | Generate 50,000 Fire and produce 1,000,000 Water | Doubles the bonuses from **High-temperature firing**. |
| | 400 | Refractory Masonry | Generate 150,000 Fire and finish 500 builds | Firebricks and Firebrick lining |
| Metallurgy | 50 | Smelting | Kilns, generate 25,000 Fire and build 50 Copper items | Refined Copper and Copper fittings |
| | 150 | Casting | Mortar, earn 100 metal XP and finish 250 builds | Cast metal and Reusable molds |
| | 260 | Alloying | Earn 450 metal XP and generate 100,000 Fire | Bronze and Bronze working |
| | 500 | Heat Treatment | Earn 750 metal XP with Bronze or better | Double the Bronze working bonus and unlock Tempered bronze |
| | 850 | Ironworking | Refractory Masonry, earn 1,800 metal XP and generate 300,000 Fire | Iron |
| Construction | 10 | Mortar | Finish 100 builds and produce 50,000 Water | Mortared foundations |
| | 65 | Load-bearing Walls | Build 100 houses | Upper storeys |
| | 220 | Arch Construction | Kilns, build 200 houses and finish 400 builds | Vaulted ceilings |
| | 350 | Surveying | Build 300 houses and finish 800 builds | Urban planning |
| | 600 | Monumental Masonry | Build 500 houses and finish 1,500 builds | Monuments |
| Astronomy | 30 | Solar Calendar | Complete Winter | Year and the Seasonal Rites Writing subject |
| | 100 | Lunar Cycles | Complete Year | Month |
| | 180 | Calendar Divisions | Complete Month | Week |
| | 300 | Gnomon | Complete Week | Day |
| | 450 | Shadow Clocks | Complete Day | Hour |
| | 700 | Water Clocks | Glazing, complete Hour and produce 2,500,000 Water | Minute |
| | 1,000 | Precision Timekeeping | Complete Minute | Second |

### Science upgrades

Research permanently unlocks one-time upgrades. Buy them on the relevant resource node. Craft teaches advanced materials. The values on upgrade cards preview the current rate before purchase. Existing equipment keeps its levels when a technique renames it.

**Metallurgy.** Each completed Copper-tier item, including a Roundhouse, earns metal XP once at the highest learned grade. Copper awards 1, Refined Copper 2, Cast metal 3, Bronze 5, Tempered bronze 8 and Iron 12. Bronze or higher also advances Heat Treatment. Lower prestiges preserve progress. Converting Study clears these counters. Construction already underway keeps its quoted Work.

| Upgrade | Effect |
| --- | --- |
| Copper fittings | Multiply base spring flow by `1 + 0.3 × √(clay pipes + 2 × copper pipes)` before adding pipes. |
| Reusable molds | Equipment and expedition Work scale per copy by `1.15 + 0.20 / (1 + √(metal XP / 100))`. Huts retain their own scaling. |
| Bronze working | Granaries, cisterns and pipes each have an upgrade. Each adds `20% × √(metal XP / 5)`. Heat Treatment doubles the coefficient. |
| Bronze axes | Add `0.5 × √axes` effective axe levels to housing speed. |
| Bronze sickles and knives | Add `25% × √levels` to harvest speed or Meat per animal respectively, using sickles or butchery levels. |
| Reinforced bellows | Each Bellows adds `50% + 5% × √Fire capacity` to tender output. |
| Iron axes, sickles and bellows | Each adds `10% × levels^1.25` as a separate multiplier to all construction, harvest speed or tender output respectively. |

**Pyrotechnology.** Charcoal burning adds `0.1 × √Fire capacity × empty fraction` to base Fire per tender per minute. At or above capacity the bonus is zero. Firebrick lining moves accelerated burnout from 30 Fire to `30 + 0.4 × max(0, capacity − 30)`. Firing and Glazing retain their [separate clay upgrades](civilization.md#materials-and-equipment).

**Construction.** Huts count as builds. Houses start at Longhouses. Only completed jobs count.

| Upgrade | Effect |
| --- | --- |
| Mortared foundations | All construction gains `15% × √(standing Huts + Houses)` speed. |
| Upper storeys | Each House gains `floor(2 × √(Houses built this Tier 4 reset / 10))` Shelter. |
| Vaulted ceilings | Multiply extra storey space by 1.25 for Longhouses, 1.5 for Roundhouses and 2 for Domus. Round down per House. |
| Urban planning | Add `4% × √held Organization` to total building capacity, round down, then add the base 2 Shelter. |
| Monuments | Time production gains `2.5% × √builds this Tier 4 reset`. |

**Agriculture.** Gross Grain yield multiplies by `1 + 0.1 × √completed harvests` before seed reservation. Harvest experience resets with the farm. Each Rancher supports ten animals. Grazing lands multiplies fenced capacity by `1 + 0.25 × √active plots`, rounded down. Surplus becomes Meat when plots are retired. Fed animals consume 0.3 Grain and produce 0.1 offspring per minute each. Selective Breeding uses `E = 1 + 0.01 × √births this Tier 4 reset`. Cattle gain 50% × E Meat, Sheep gain 50% × E births, Goats divide feed by 1 + E, and every ten Oxen contribute E Farmers while staffed.

**Food Science.** Cooks share a capacity of 1 Food per Cook per second among enabled recipes with available inputs. Each step transforms stored food one-for-one. Finished foods keep their effects when processing stops.

| Unlock | Recipe | Additional cost |
| --- | --- | --- |
| Food Preservation | Meat → Smoked Meat | 1 Fire per 100 smoked |
| Grinding stones | Grain → Flour | None |
| Bread ovens | Flour → Flatbread | 1 Fire per 100 baked |
| Fermentation | Grain → Beer, Berries → Wine, or Flatbread → Leavened bread with Baking | 1 Water per 10 fermented |

[Food composition](civilization.md#food-quality-and-fields) determines Growth, Work speed, efficiency, trade value, Time and spoilage. Cooking scales those effects. Switching between Leavened bread, Beer and Wine affects future batches.

**Astronomy.** A discovery persists after a Tier 4 reset. Starting a calendar challenge also requires the preceding challenge completed in the current run and access to Time.

### Future food ideas

These are proposals only. Percentages assume a full stock at 100% quality. Processed foods retain their base ingredient effect.

| Possible chain | Proposed extra effects |
| --- | --- |
| Berries → Dried berries → Preserves | Dried berries add 75% trade value and reduce spoilage by 50%. Preserves could extend storage life further. |
| Berries → Juice → Wine | A possible intermediate step for the current Berries → Wine recipe. |
| Meat → Smoked meat → Cured meat | Curing could improve Smoked Meat’s trade value. |
| Grain → Malt → Beer | Explore a separate brewing path alongside baking. Beer currently uses Grain directly. |
| Fish → Salted fish → Fish sauce | Fish adds 50% Study production. Salting adds 150% trade value and reduces spoilage by 75%. Fish sauce could become a high-value export. |
| Milk → Butter → Cheese | Explore a dairy branch of Ranching. |

## Tier 5

See [Playing from School to other worlds](later-game.md) for the implemented
unlock order, costs and resets. The following design notes preserve the original
proposals, including alternatives and open balance questions.

### Statecraft

**Design proposal.** The player learns to run one settlement, writes Laws to
automate it through Study, then uses that government to run another settlement.
Each Law uses an action the player already knows. Its normal requirements, costs,
worker limits and timing still apply.

#### Authority

**Authority is the highest score the settlement has ever achieved.** It grows
automatically during play. There is no government prestige, payment or reset.
The record determines both the government milestones unlocked and the total
capacity available for Laws.

Calculate the score using resources held **at the same time**. Save only the best
combined result. A settlement that reaches 33, drops to 3 after a prestige and
then reaches 40 has 40 Authority. The drop leaves its Laws running, and the new
record provides 7 more points of capacity.

```text
Score = Population base × Stability × Administration × Prosperity × Education
Authority = max(previous Authority, Score)
```

All five factors use base-2 logarithms. Adding 1 inside each logarithm keeps
the formula defined at zero. The divisors are initial tuning values.

| Tier | Factor | Proposed formula |
| --- | --- | --- |
| 1 | Population base | `log₂(1 + Population / 5)` |
| 1 | Stability | `1 + log₂(1 + needs met / 4)` |
| 2 | Administration | `1 + log₂(1 + √(Organization × Craft) / 10) / 3` |
| 3 | Prosperity | `1 + log₂(1 + √(Money × Time) / 1,000) / 3` |
| 4 | Education | `1 + log₂(1 + ∛(Math × Writing × Science) / 20)` |

The geometric means reward developing both resources in each pair and all three
subjects. The logarithms slow the gain from each additional point. For example,
20 Knowledge in each subject gives 2× Education, 60 gives 3× and 140 gives 4×.

Each of four conditions counts once toward Stability. Food and Water each count
when their stock is positive. Housing counts when Shelter covers the population.
Fire counts while burning at or below capacity. Meeting all four doubles the base.

Education uses total Knowledge in each subject. Math includes unassigned points
and discipline investments. Writing includes available Knowledge, works currently
on the shelf and shared Editions. Science uses Scientific Knowledge. Unconverted
Study contributes to none of the three. A zero in any subject leaves Education at
1×. Reaching 100 held Organization permanently unlocks Statecraft, even without School.

#### Example settlements

All four needs are met. Each subject has the same Knowledge in these examples.
Scores are rounded down for illustration before comparison with the saved record.
The previous proposal used faster scaling. The proposed logarithmic curve delays
advanced governments while leaving early worker automation within reach.

| Population | Organization | Craft | Money | Time | Knowledge per subject | Previous score | Log score |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 2 | 5 | 0 | 0 | 0 | 4 | 3 |
| 32 | 10 | 20 | 0 | 0 | 0 | 21 | 8 |
| 50 | 15 | 50 | 500 | 500 | 0 | 82 | 13 |
| 100 | 20 | 100 | 1,000 | 1,000 | 10 | 292 | 33 |
| 150 | 30 | 200 | 5,000 | 5,000 | 50 | 1,472 | 105 |
| 200 | 50 | 500 | 10,000 | 10,000 | 100 | 6,174 | 194 |
| 500 | 100 | 1,000 | 100,000 | 100,000 | 500 | 232,822 | 653 |

#### Laws

Write any number of Laws. Each pairs a condition with an action. Laws persist
through prestiges and can be switched on or off individually. Enabled Laws reserve
Authority even while waiting for their condition. Disabling a Law frees its full
allocation. Running it repeatedly costs no additional Authority.

| When | Then |
| --- | --- |
| Food falls below 50% of capacity | Assign 3 Farmers |
| Fire exceeds 90% of capacity | Remove 1 Fire tender |
| Population reaches housing capacity | Develop Organization |
| Money reaches 10,000 | Build a classroom |
| A semester can start | Start semester |
| Study reaches 100 | Convert Study into Scientific Knowledge |

Laws run in priority order. At Republic the player can set priorities and combine
conditions. For example, a player could require both full housing and a Food
reserve before allowing an Organization prestige.

| Law action | Authority reserved per active Law |
| --- | ---: |
| Assign workers | 1 |
| Queue buyables | 1 |
| Purchase upgrades | 2 |
| Assign workers conditionally | 3 |
| Develop Craft | 5 |
| Develop Organization | 5 |
| Manage caravans | 5 |
| Fund expeditions | 10 |
| Complete challenges | 15 |
| Manage classrooms | 20 |
| Allocate Knowledge | 25 |

With 10 Authority and City-State unlocked, a player could automate both Tier 2
prestiges. Turning off Develop Craft would free 5 Authority for a conditional
Farmer assignment, a Water crew and a buyable queue.

#### Government progression

Reaching a threshold unlocks that government capability permanently, even if
every point of Authority is reserved by Laws. These thresholds are initial tuning
values. The 100-Population example reaches Kingdom, the 150-Population example
reaches Bureaucracy, and the 500-Population example reaches Empire. Federation
remains a longer-term goal.

| Authority | Government | New capability |
| ---: | --- | --- |
| 1 | Tribal Council | Assign workers |
| 5 | Chiefdom | Automate construction and purchases |
| 10 | City-State | Automate Craft and Organization prestiges |
| 25 | Kingdom | Automate Money and Time |
| 50 | Republic | Combine conditions and set priorities |
| 100 | Bureaucracy | Automate School and Knowledge through Tier 4 |
| 250 | Empire | Found additional settlements |
| 1,000 | Federation | Trade and coordinate government between settlements |

The first government can staff Gathering, Water collection and Fire tending.
Later governments can rebuild through construction, Organization, caravans,
Festivals and semesters. The long-term goal is a settlement that can start with
two people and automate the entire loop through Study and subject prestiges.

#### Constitutions and settlements

A **Constitution** saves a complete configuration of Laws and priorities.
Players can switch Constitutions as a settlement develops. **Governorship**
lets them apply a Constitution to another settlement. Both capabilities should
be available by the time players need to govern a second settlement.

A farming village, mining settlement and university city could each run their own
lower-tier economy. At Federation, caravans could carry goods between them.
The player can adapt a proven Constitution to each settlement's specialty.

#### Decisions for playtesting

- Test Law costs and milestone thresholds against actual playthroughs.
- Should the game round the combined score down before saving the record?
- Keep **Sovereignty** deferred. Revisit a separate resource or Dynasty prestige
  only if expansion needs a progression system beyond the Authority record.
- When do Constitutions and Governorship unlock?
  Does founding another settlement require demonstrating an automated run?
- How often do Laws run? How do conflicting orders, repeated triggers, prestige
  confirmations and offline progress work? A Fire rule needs a way to remove
  one tender without immediately dismissing the entire crew.
- Do settlements share Authority, and what does it cost to found and supply one?

### Religion and the Pantheon

Religion follows Statecraft. A large, one-time sacrifice unlocks a god permanently.
The player chooses a limited number of unlocked gods to form their **Pantheon**.
Only the chosen gods grant blessings across settlements. Removing a god ends its
blessing. The god remains available through prestiges without another sacrifice.

For example, a player with one place in the Pantheon might choose Harvest to
stockpile Food for a sacrifice, or Fertility to grow the workforce. The number
of places and when players can change their choices are open for playtesting.

#### Combination bonuses

Specific combinations of gods grant an extra bonus on top of their individual
blessings. The bonus activates automatically while every required god is in the
active Pantheon. Removing any member ends the bonus immediately. Other selected
gods keep their own blessings.

**Proposed example — Endless Summer.** Unlocking Sun and Harvest reveals
Fertility in the family tree. Selecting Sun and Harvest together also lets
Farmers speed up the Growing phase of crops. Swapping out Sun ends Endless
Summer, while Fertility stays revealed. The pairing and effect are illustrative.

#### Pantheon challenges

**Example challenge — Reach 10,000 Population with only the Fire God.**
The player can own any number of gods. For this attempt, the Fire God must be
the sole active god from the start until the Population target is reached.
Growing under Fertility and swapping to Fire just before reaching 10,000 would
fail the challenge. With only Fire active, no combination bonus applies.

One option is to lock the required Pantheon for the duration of the attempt and
restore the player's previous choices on completion or abandonment. The starting
conditions, settlement scope and rewards remain open.

#### Sacrifices

The player must have the entire offering available at once. Summoning consumes
the offering in one transaction. There are no partial donations. Production
determines how quickly the player can gather the offering, and storage determines
how much can be held together before losses set in.

A single settlement can supply the sacrifice. If multiple settlements are
available, the player can pool their contributions. For example, a capital holding
15,000 Food, a farming village holding 40,000, a fishing village holding 25,000
and a mountain settlement holding 20,000 could offer 100,000 Food together.
Statecraft Laws could coordinate harvests and pause caravans so the settlements
reach that total at the same time.

A blessing should change what the civilization can achieve. A Law can already
assign Fire tenders after a reset. A blessing that removes overheating deaths
would let players pursue temperatures that previously cost lives.

#### Divine families

Players see the founding gods first. Unlocking all of a descendant's parents
reveals that descendant and its sacrifice. Some descendants have one parent and
others require two. Each descendant requires its own sacrifice.

Family progress follows permanent unlocks. Parents can be inactive, so a player
with only one place in the Pantheon can still reveal a two-parent descendant.
Choosing the descendant alone grants only its own blessing.

**Illustrative family branches.** The exact gods and relationships are proposals.

- Sun and Harvest together reveal Fertility. Fertility reveals Kings, and Kings
  reveals Commerce.
- Sun and Earth together reveal the Forge.

Summoning Sun first opens two possible routes. A player preparing a Population
sacrifice might pursue Harvest next. A player building toward a large Copper
offering might choose Earth. Each route should have a reachable first sacrifice
without relying on a blessing further down that same branch.

#### Proposed sacrifices and blessings

These examples illustrate the intended scale. The roster, requirements, numbers
and effects are open for balancing. The two groups describe themes, not a rule
requiring every god in one group before the next.

**Gods of the natural world**

| God | Proposed sacrifice | Proposed blessing while chosen |
| --- | --- | --- |
| Goddess of the Harvest | 100,000 Food at 200% quality | Multiply Food production and storage by 10. Eliminate spoilage. |
| God of the Sea | 250,000 Water | Multiply Water production and storage by 25. Irrigate every plot permanently. |
| God of the Sun | Hold 1,000 Fire for 60 seconds, then offer it | Multiply Fire capacity by 10. Eliminate burnout and overheating deaths. |
| Goddess of Fertility | 1,000 Population | Multiply Population growth by 25. Each person provides two workers. |
| God of the Earth | 500 buildings | Multiply housing capacity by 10. Remove the basic Hut purchase limit. |

**Gods of civilization**

| God | Proposed sacrifice | Proposed blessing while chosen |
| --- | --- | --- |
| God of the Forge | 10,000 Craft and 100 of each Copper buyable | Multiply Craft gain by 100. Buyable Work costs stop increasing with level. |
| God of Commerce | 10,000,000 Money | Multiply caravan payouts by 100. Remove provision costs. |
| God of Kings | 1,000 Organization | Multiply Organization gain by 10. Developing Organization preserves lower tiers. |
| Goddess of Time | 1,000,000 Time | Run all settlements at three times normal game speed. |
| Goddess of Wisdom | 10,000 Knowledge in each subject | Multiply Study production by 25. Each Study prestige grants all three kinds of Knowledge. |

Before fixing these requirements, test which offerings are attainable with one
settlement and which need several. Decide how to measure Food quality across
settlements, how Population sacrifices protect the last survivor, and whether
Knowledge invested in disciplines, works or Editions can be offered.

### Innovation

Each earlier node advances through its own ages. Players choose which node
to advance next. Each advance permanently changes the node's appearance and
can introduce new jobs, upgrades or ways to use its resource. The node keeps
its resource and its place in the tree.

For example, Energy could advance from Fire to Steam while Food still relies
on hand farming. Steam could then make mechanized farming possible, leaving
the player to decide when to advance Food. The ages, prerequisites and rewards
are open for tuning.

Innovation carries forward the goal of the original Wonders proposal, where
players built a unique landmark for each node. A familiar node should give
players fresh decisions even after they've automated it.

### Philosophy

**Reflect on Civilization** resets the civilization for exactly **1 Wisdom**.
Exceeding the requirement still earns one point. Each successive point should
require a more developed civilization and make a noticeable difference to the
next run.

Each axis pairs two opposing principles. The center is neutral. Each point of
Wisdom buys one step away from center in either direction on one axis. Players
can spread points across several axes or push one principle to an extreme.
Each step strengthens both the benefit and the drawback.

For example, Materialism could boost physical production at the expense of
Knowledge generation. Idealism would reverse that tradeoff. With two Wisdom,
a player could take Materialism II or combine Materialism I with one step
toward another principle, such as Tradition. A Pantheon blessing could offset
the resulting weakness or amplify the strength.

Playtest whether these choices stay meaningful alongside Religion. One proposal
is to let players redistribute Wisdom only when they Reflect on Civilization,
so each choice shapes a full run. The axes, effects, escalating requirements
and what survives the reset remain open.

## Tier 6 — Chrono Engineering

Use **Innovation** to advance the **Time** node to its final age, provisionally
called **Temporal Mechanics**. This unlocks **Crystallize Time**, the prestige
that opens Tier 6. Accumulate an extraordinary reserve of Time and prestige
to turn it into **Time Crystals**, the primary resource for Chrono Engineering.

The first crystal should take a civilization optimized for Time production.
**10³⁰ Time** is a starting point for balance testing. The conversion formula,
subsequent costs and reset scope remain open.

Spend Time Crystals on breakthroughs that remove limits from earlier tiers.

Players progressively break prestige requirements until every prestige resource
generates automatically. Population growth and construction can become instant.
Later upgrades let players increase the tick speed of individual nodes and
eventually the whole game.

## Tier 7 — Dimensional Engineering

In the final tier, players work toward crafting **Dimensional Cores**. They choose
parameters for a core and use it to open a new world. Parameters can change
numerical rules or the premise of the world itself. Examples include an underwater
world and a world where everyone is a banana.

## Source and scope

Earlier subject-design notes record the price rule and Writing's effect:

> everything remaining gets more expensive with every purchase

> Writing let's you keep organization milestones

The following tier was specified as:

> Next tier religion statecraft art philosophy.

That list records the original Tier 5 idea. The current plan assigns node
upgrades to Innovation. See the [playable rules](later-game.md) for the current balance.

The preceding Trade/Time design is tracked separately in
[PR #30](https://github.com/step3software/Prestige-Tree/pull/30). These notes do not
change that PR's implementation scope, decisions or authorization.
