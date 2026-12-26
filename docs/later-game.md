# Playing from School to other worlds

These are the playable rules on this branch. The [progression notebook](progression-ideas.md)
also preserves earlier proposals for comparison. Costs and multipliers are starting
values for playtesting.

## From School to Statecraft

Reach 20 Organization, found School, build classrooms and complete semesters.
Convert Study into one subject at a time. Statecraft unlocks permanently when
you hold **100 Organization**. School and Knowledge are optional for this unlock.
Knowledge still increases Authority, including points invested in Math disciplines,
books and Editions.

Authority records the best simultaneous [score](progression-ideas.md#authority)
among settlements, rounded down with a minimum of one once unlocked. Each
settlement can reserve up to that record for its own Laws.

| Authority | Capability |
| ---: | --- |
| 1 | Gather, hunt, haul Water and staff jobs |
| 5 | Build, seed, irrigate, assign Laborers and buy upgrades |
| 10 | Manage Council and automate the two development resets |
| 25 | Send caravans, fund expeditions, run Time challenges and open Religion |
| 50 | Add a second condition, reorder Laws and save or apply Constitutions |
| 100 | Found School, build classrooms, run semesters, convert Study and invest in Math or Writing |
| 250 | Found Village, Port and Frontier |
| 1,000 | Send 1,000 Food, Water or Money to another settlement at a time |

Each second, enabled Laws check both conditions in order. The first successful
reset ends that pass. Automated resets skip confirmation. Disable a Law to
release its Authority. For example, put a Law to convert 100 Study into Science
above the Law that starts a new semester. The classroom count limits the rooms
to build or start. A Writing Law waits for the format, subjects and full price,
then composes and equips the requested work.

A Constitution copies the current Laws into one of four named slots. Visit a
settlement and apply it to replace its Laws. All settlements simulate together
inside one save. Each has independent resources, jobs, Laws and progress through
School. Tier 5 and higher are shared. The Settlements menu still manages separate
save slots.

## Religion and Innovation

At 25 Authority, offer a god the displayed sacrifice. The active settlement
contributes first and other settlements make up the difference. Only selected
gods grant blessings. Start with one slot and earn another per three gods.
Sun and Harvest reveal Fertility. Fertility reveals Kings, then Commerce.
Sun and Earth reveal Forge. Time reveals Wisdom.

Choosing Sun and Harvest together makes Farmers speed up Growing. Start the
Trial of the Sun with only Sun selected. Reach 10,000 Population without
switching settlements or gods to earn permanent ×10 Fire production.
Abandoning the trial releases those restrictions without refunding the reset.

Summon any god to open Innovation. Each advance spends the displayed resource
from the active settlement and permanently improves the corresponding node
everywhere. Steam opens mechanized farming. Three advances unlock Philosophy.

## Philosophy and resets

Each reflection requires **25 × (current Wisdom + 1)²** banked Study and that
much total Knowledge in each subject in the active settlement. Every reflection
grants exactly one Wisdom. Plan a distribution before reflecting. Each step
multiplies one effect by four and halves the opposing one. A second step gives
×16 and ×0.25. Changes take effect only on reflection.

| Action | What restarts | What persists |
| --- | --- | --- |
| Convert Study | Active settlement through Time, subject to Keeps, and unfinished research | School, subject progress and later tiers |
| Reflect, start Sun trial or Crystallize Time | Active settlement through Tier 4, including classrooms, books, Knowledge, discoveries and Keeps | Laws, Authority, gods, ages, Wisdom, breakthroughs, other settlements and worlds |
| Craft or use a Core | No reset | Existing worlds and progress |

## Chrono Engineering

Advance Time through Clockwork (10,000 Time), Atomic clocks (10⁷) and Temporal
Mechanics (10¹² and at least one Wisdom). The three ages multiply Time income
by 100, 10⁶ and 10¹² respectively, replacing the prior multiplier.
Crystallization grants `floor(sqrt(Time / 1e30))` crystals, up to one million
per reset. Time generation is bounded at 10⁴² per simulated second to keep the
feedback between calendar multipliers and continuous Festivals finite.

Spend crystals in any order. Temporal Growth fills housing when growth is
possible. Temporal Construction completes paid builds instantly. Continuous
Development generates Craft and Organization. Continuous Prosperity grants
Money, fills unlocked base supply levels and improves Festival strength.
Continuous Education produces all three Knowledge types once School is founded.
Local acceleration targets one node. Global acceleration doubles simulation
speed across settlements.

## Dimensional Engineering

Buy all seven breakthroughs. Spend 10 crystals and 100 Study on a Core.
Choose a world and one permanent parameter, then use the Core to open it.
Each world can be opened once. Temperate uses the world's usual rules, Fast
seasons multiplies growth by four and Dense matter multiplies storage by ten.

| World | Local rule |
| --- | --- |
| Underwater | Water ×100, Fire ×0.1 |
| Everyone is a banana | Residents produce Food, growth ×5, Water ×0.2 |
| Endless desert | Fire ×20, Food ×5, Water ×0.1 |

Visit a world to set up its economy. Return to Capital from Dimensional
Engineering or visit any existing settlement from Statecraft.
