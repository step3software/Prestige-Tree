# Later-tier owner ideas

## School tier

Reach **20 held Organization** to open **School**, **Math**, **Writing** and **Science**.
Found the School once for **$10,000** and build classrooms there.
The first costs **$100**, the second **$10,000**, and each following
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

School shows banked Study. Each subject node shows its own Knowledge. Math and Science appear while the School milestone at 20 Organization is active. After founding, School and Writing remain visible during rebuilding so you can inspect classrooms and equip scrolls. Hidden subjects retain their Knowledge and rewards.

- **Writing** combines two distinct components for 20 Written Knowledge.
  Start with five components. Owning 2, 4 and 6 scrolls unlocks the remaining four.
  Equip one of 36 scrolls at a time. Swapping is free and changes future rates.
- **Math** checks 10 or 30 Mathematical Knowledge. Start one lemma at a time.
  Construction and Supply prove Sufficiency. Reuse Supply with Reserves to
  prove Conservation. Complete each proof manually.
- **Science** reveals discoveries at 10, 20 and 40 Scientific Knowledge.
  Hold 50 Fire, 1,000 Water, or both together respectively. Nothing is spent.

Milestone scrolls keep their named active Organization milestone and the upgrades already purchased under it. Civic Charter keeps up to five additional active milestones without their upgrades, starting with the lowest requirement and skipping the other component’s milestone. Swapping scrolls leaves the kept milestones in place until the next such reset. Council capacity, payments and scaling still use held Organization.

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
