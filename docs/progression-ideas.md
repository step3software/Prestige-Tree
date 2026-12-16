# Later-tier owner ideas

## School tier

Reach **20 held Organization** to open **Math**, **Writing**, and **Science**.
Each school costs **$10,000**. After founding, build independent classrooms in
that school. The first costs **$100**, the second **$10,000**, and each following
classroom costs 100 times the previous price. Each room has space for **one
teacher and five students**.

Use the shared teacher (0–1) and student (0–5) checkbox controls per room, then
**Start semester** beneath the two-column classroom grid to start every selected
idle class in this school. A room with either selection at zero is excluded;
already-running classes continue unchanged. The command validates the total
Money, Time, and free workers before charging or starting any room.

Classes pay **$1,000 per teacher** and **1,000 Time per student** up
front. A full class costs **$1,000 and 5,000 Time** and reserves six workers from
the shared labor pool for **60 game seconds**. A completed class pays **one Study per selected student**
in its subject (five for a full class), and releases its workers. A partial class reserves one teacher plus its selected students. Idle rooms leave
workers available. Selections are temporary UI choices; paid class snapshots and
their worker reservations survive saving and loading. Each room displays its own quote or countdown. School staff
generate no free-worker Time during the class.

The centered square **Tier 4 prestige** button at the top of each school panel converts banked Study from all three schools to
matching Mathematical, Written, or Scientific Knowledge at an initial **1:1**
rate. The confirmation previews the gains and reset. Prestige clears all progress
through Money and Time, including currency, upgrades, supplies, Festival bonuses,
and challenges. Founded schools, classrooms, and Knowledge survive. Rebuild to
Organization 20 to start new classes or fund another school.

Lower prestiges and Time challenges keep founded schools, classrooms, Study, and
Knowledge. They end running classes without Study or a refund. Labor shortages
also end classes before interrupting supply work. Existing draft saves keep an
already-founded School of Math and follow the Organization 20 gate.

The owner previously proposed that Writing retain Organization milestones and
that subject purchases raise the prices of all remaining subjects. Those ideas
remain separate from the current founding prices.

## Knowledge uses

[WRITE01](milestones/WRITE01.md) proposes a new Writing catalog and defines Keep. The rules below describe current gameplay.

Founded schools keep their Knowledge panels available during rebuilding.
School nodes show Knowledge and classroom panels also show unconverted Study.

- **Writing** combines two of five reusable components for 20 Written Knowledge.
  Equip one of ten scrolls at a time. Swapping is free and changes future rates.
- **Math** checks 10 or 30 Mathematical Knowledge. Start one lemma at a time.
  Construction and Supply prove Sufficiency. Reuse Supply with Reserves to
  prove Conservation. Complete each proof manually.
- **Science** reveals discoveries at 10, 20 and 40 Scientific Knowledge.
  Hold 50 Fire, 1,000 Water, or both together respectively. Nothing is spent.

While a scroll containing **Tradition** is equipped, all Organization milestones
through 20 stay active across every prestige and Festival challenge start.
Writing required milestone 20 to found. Equipping restores those unlocks immediately.
Removing Tradition returns to held-balance gates and releases unsupported staffing.
Organization itself, Council capacity, payment checks and scaling follow ordinary rules.

Prestige ends active attempts. It keeps scrolls, the equipped selection, established
lemmas, completed proofs and discoveries. See [KNOW01](milestones/KNOW01.md)
for requirements, effects and screenshots.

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
