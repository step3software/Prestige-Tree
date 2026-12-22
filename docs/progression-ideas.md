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

- **Writing** combines two distinct components for 20 Written Knowledge.
  Start with five components. Owning 2, 4 and 6 scrolls unlocks the remaining four.
  Equip one of 36 scrolls at a time. Swapping is free and changes future rates.
- **Math** spends Mathematical Knowledge to unlock seven independent bonuses.
  Each starts at +5%. Invest one point or a fraction of the remaining balance
  to raise the bonus permanently. [See costs and rates](milestones/KNOW01.md#applied-mathematics).
- **Science** previews discoveries within reach of your current Study. Earn them through [production, construction and calendar challenges](#science-discovery-chains).

Milestone scrolls keep their named active Organization milestone and the upgrades already purchased under it. Civic Charter keeps up to 3 held Organization. Spending it can deactivate milestones. Swapping scrolls leaves the kept milestones in place until the next such reset. Council capacity, payments and scaling still use held Organization.

Prestige keeps scrolls, the equipped selection, Math investments and discoveries. See [KNOW01](milestones/KNOW01.md)
for requirements, effects and screenshots.

## Science discovery chains

Scientific Knowledge is permanent. Study previews discoveries within reach of one conversion. Each family starts with its first discovery. Earning it reveals the next one if it is within reach. Requirements from other families can block earning a visible discovery. Converting Study in **any subject** starts a new Tier 4 run. It clears production and construction counters while preserving every earned discovery. Lower prestiges keep those counters, even if they reset a field, herd, building or inventory.

Once you have Scientific Knowledge, all qualifying production counts throughout the run, even before a prerequisite is complete. Each family advances in order. A discovery checks its Knowledge threshold, the previous discovery in its family and all goals below. It never spends balances. For example, growing 100,000 Grain earns Seed Selection at 5 Knowledge even if most of the crop went into meals or seed. Buying Food or editing the balance adds nothing.

| Family | Knowledge | Discovery | Additional goals in this run | Unlock |
| --- | ---: | --- | --- | --- |
| Agriculture | 5 | Seed Selection | Grow 100,000 Grain | Harvest experience |
| | 10 | Animal Husbandry | Produce 250,000 Meat and grow 200,000 Grain | Ranching replaces Hunt |
| | 80 | Selective Breeding | Raise 2,000 newborn animals | Breed selection |
| Food Science | 5 | Food Preservation | Produce 50,000 Meat and burn 1,000 Fire cooking | Smoked Food |
| | 10 | Milling | Grow 250,000 Grain | Grinding stones |
| | 20 | Baking | Kilns, mill 250,000 Grain and burn 5,000 Fire cooking | Bread ovens |
| | 40 | Fermentation | Bake 500,000 Flatbread and produce 250,000 Water | Leavening vats |
| Pyrotechnology | 5 | Charcoal | Generate 5,000 Fire | Charcoal pits |
| | 20 | Kilns | Generate 15,000 Fire and finish 100 builds | Separate High-temperature firing upgrades for food jars, water jars and clay pipes (+5% per Fire capacity, 5 Craft + 8 Fire in total) |
| | 125 | Glazing | Generate 50,000 Fire and produce 1,000,000 Water | Doubles the bonuses from **High-temperature firing**. |
| | 400 | Refractory Masonry | Generate 150,000 Fire and finish 500 builds | Firebricks and Insulated furnaces |
| Metallurgy | 50 | Smelting | Kilns, generate 25,000 Fire and build 50 Copper items | Refined Copper |
| | 150 | Casting | Mortar, build 50 advanced metal items and finish 250 builds | Cast metal |
| | 260 | Alloying | Build 150 advanced metal items and generate 100,000 Fire | Bronze and Bronze working |
| | 500 | Heat Treatment | Build 150 Bronze items | Double the Bronze working bonus and unlock Tempered bronze |
| | 850 | Ironworking | Refractory Masonry, build 500 advanced metal items and generate 300,000 Fire | Iron |
| Construction | 10 | Mortar | Finish 100 builds and produce 50,000 Water | Mortared foundations |
| | 65 | Load-bearing Walls | Build 100 houses | Storeys |
| | 220 | Arch Construction | Kilns, build 200 houses and finish 400 builds | Courtyard houses |
| | 350 | Surveying | Build 300 houses and finish 800 builds | Planned settlements |
| | 600 | Monumental Masonry | Build 500 houses and finish 1,500 builds | Monuments |
| Astronomy | 30 | Solar Calendar | Complete Winter | Year |
| | 100 | Lunar Cycles | Complete Year | Month |
| | 180 | Calendar Divisions | Complete Month | Week |
| | 300 | Gnomon | Complete Week | Day |
| | 450 | Shadow Clocks | Complete Day | Hour |
| | 700 | Water Clocks | Glazing, complete Hour and produce 2,500,000 Water | Minute |
| | 1,000 | Precision Timekeeping | Complete Minute | Second |

**Metallurgy.** Learn Bronze in Craft after Alloying, then upgrade granaries, cisterns and copper pipes separately in Energy for a combined 25 Craft and 30 Fire. Each upgraded type gains 20% × √(advanced metal items built this Tier 4 run). Heat Treatment automatically raises the coefficient to 40%. Learning Tempered bronze in Craft separately unlocks Reinforced bellows.

**Agriculture.** Gross Grain yield multiplies by `1 + 0.1 × √completed harvests` before seed reservation. Harvest experience resets with the farm. Each Rancher supports ten animals. Fed animals consume 0.3 Grain and produce 0.1 offspring per minute each. Above the breeding target, surplus livestock becomes Meat. Goats halve feed costs, sheep increase births by 50%, cattle increase Meat by 50% after Selective Breeding, and oxen contribute field labor.

**Food Science.** Smoked peaks at 10 Fire with +20 percentage points of upkeep quality and +40 of caravan quality. Both fall linearly to zero at 0 or 20 Fire. Each processing level handles up to 20% of fresh Grain. Ovens use one Fire per 100 baked, vats one Water per ten fermented. Flour, Flatbread, Leavened bread and Beer add 10, 25, 50 and 25 quality points respectively, weighted by their share of Food. Beer adds another 50 points for caravans. Switching vats affects future batches.

**Construction and materials.** A queued project counts only when completed. Huts count as builds. Houses start at Longhouses. Advanced metal items start at Refined Copper. Unlocking a material reveals its purchase in Craft. Learn it there to build its equipment on the corresponding resource node.

**Astronomy.** A discovery persists after a Tier 4 reset. Starting a calendar challenge also requires the preceding challenge completed in the current run and access to Time.

## Following tier

The next tier contains:

- Religion
- Statecraft
- Art
- Philosophy

Their mechanics, costs, unlock conditions and effects have not been specified.
No additional tier name or relationship to an existing Culture node is selected.

## Source and scope

Earlier subject-design notes record the price rule and Writing's effect:

> everything remaining gets more expensive with every purchase

> Writing let's you keep organization milestones

The following tier was specified as:

> Next tier religion statecraft art philosophy.

The owner then requested basic documentation without assumed details. The earlier
assistant-proposed commitments, policies, commissions, schools of thought,
resource loops and specific lower-layer rewards are not adopted by these notes.

The preceding Trade/Time design is tracked separately in
[PR #30](https://github.com/step3software/Prestige-Tree/pull/30). These notes do not
change that PR's implementation scope, decisions or authorization.
