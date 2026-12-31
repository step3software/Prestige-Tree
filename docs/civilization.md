# Civ resource design

Population is the base resource. Food, Water and Shelter are the opening nodes, followed by Craft/Organization. Organization milestone 10 makes Money and Time available together; seasonal preparation remains available while Time is visible. Retained progress stays visible and active bonuses remain effective while locked. Education/Culture remain locked and hidden. This playable slice implements the owner's worker-action design; future eras remain separate work.

On mobile, the map opens only when you tap the colored node symbol in the header. Select a node to jump to it, or close the map to stay where you are. Swipe left to bring in the node to the right. At the end of a row, this takes you to the first node below. Swipe right to go back, moving to the last node above at the start of a row. On the header symbol, swipe up to advance or down to go back. Vertical swipes on the page scroll normally.

## First minutes

Start with 2 Population, 10 Food, 10 Water and 2 permanent housing spaces. Growth waits until purchased huts provide enough space. Send Gather and Collect water; their crews return automatically with the yield. Earn the first Organization point immediately to unlock hut construction; buy Crafting for 10 Craft to reveal repeatable equipment. Hunt is available at current Organization 2 without Craft or equipment. Wooden spears improve later hunts. The two expedition buyables arrive at Organization 2 and both overseer queues at 4. Materials are purchased in Craft; equipment buyables stay on their resource tabs. Fishing and river traps remain removed. Dispatching a busy route or overbooking workers fails without spending anything.

Each person consumes 1.25 Food and 1 Water per minute before modifiers. Base growth takes 12 supported game seconds per person. Starting Berries give no bonus at 100Q. Chimneys multiplies growth by `1 + 0.2 × √completed huts`; Dancing firelight multiplies it by `1 + 0.25 × √min(Fire, capacity)`. Both unlock with Fire at Organization 3. At milestone 7, Abundance activates automatically: independent Food, Water and Shelter bonuses supply a separate multiplier up to 4×. Chimneys, Dancing firelight and the current Festival multiply that rate. Growth still needs housing plus a reserve of each supply equal to max(3, a quarter-minute of the next population's upkeep). An empty Food or Water stockpile starts the shortage countdown described below. Shared hearths adds 1 Fire storage per hut. Base shelter and Houses do not count as huts.

## Abundance growth curves

Abundance is active while holding at least seven Organization; spending below seven pauses it. It has no purchase button or saved ownership flag.

`growthSettings` in `js/civilization.js` owns the base period and each input's
independent weight, thresholds and shape exponent. All three currently contribute
0 to +100% of the base rate, added as `M = 1 + FoodBonus + WaterBonus + ShelterBonus`.
Thus zero bonus is normal 1x growth; all three full bonuses give 4x. One weak
input does not erase another input's bonus. Existing growth eligibility still
stops growth when housing or minimum supply reserves are missing.

For a normalized input `t` clamped between 0 and 1, the response is:

```text
u = t^exponent
S(t) = u*u*(3 - 2*u)
bonus = maxBonus * S(t)
```

Default exponents are 1. This smoothstep has gentle, flat ends, rather than
switching abruptly at a single stock or housing threshold. At 25%, 50% and 75%
of an input's range, its +100% maximum contributes +15.625%, +50% and +84.375%.
Each exponent can be tuned separately: above 1 delays the reward toward abundance;
between 0.5 and 1 brings it forward. Weights/ranges are also separate source settings.

**Food and Water:** for each supply independently, let `R` be 60 seconds of the
current population's actual upkeep and `C` its own storage capacity. The bonus is
zero at or below `R`; it reaches full at `R + 0.9*(C-R)`. Between these points,
`t = (stock-R)/(0.9*(C-R))`. This rewards near-full storage *after* protecting a
one-minute buffer. If capacity cannot hold that buffer (`C <= R`), that supply
provides no bonus. Coverage uses stored stock and gross upkeep, without counting
future crew deliveries or assuming passive production will continue. Organization
and Culture upkeep modifiers are included. Increasing Food changes neither the
Water score nor the housing input at a fixed population/progress state.

For example, at five people, ordinary upkeep and 50 capacity, each supply's
zero point is 5 units; full bonus starts at 45.5 units. Holding 25.25 units is the
midpoint and gives +150% from that supply alone.

**Shelter:** measure the remaining time to fill housing at the unbuffed 12 seconds
per person, including the current fractional growth progress:
`T = max(0, housing - population - growthProgress) * 12`. The housing bonus is
zero through 60 seconds, full at 300 seconds, and uses `t = (T-60)/240` between
them. With no partial progress, that means zero through five vacant places and
full at 25. This baseline clock avoids a circular calculation in which supply
bonuses change housing's own threshold.

Each one-second economy step consumes actual supplies and reevaluates growth.
`advanceGrowth()` also reevaluates at each birth, retaining fractional progress
while stopping at housing/supply limits. This supports later tuning above one
birth per second without invalid saved progress or banking ineligible growth.
Abundance itself is derived, not saved; existing partial progress remains valid.
The Population panel exposes the multiplier and all three independent contributions.

## Shortages and recovery

Zero Food or zero Water starts one shared shortage episode. With no protection, the first person is lost after 10 seconds, the next after another 8, then 6.4, 5.12 and progressively shorter intervals, with a 2-second minimum. The engine resolves fractional deadlines on its deterministic one-second steps. Two empty supplies do not create two independent death streams.

Restore both supplies above zero to reset the episode's elapsed time and loss count. The current missing supplies determine the stricter grace period. Emergency rations (Organization 8, then a Craft purchase) double Food grace and related intervals to 20 seconds; Emergency cistern (Organization 5) does the same for Water. An unprotected missing supply still controls a combined shortage. These permanent upgrades change the actual calculation, not only the displayed countdown.

Population cannot fall below one survivor. The final loss releases the survivor for recovery or lets an active solo supply trip finish. At very low Population, select one Water collector for the normal ten-second base trip; Gather remains available. Recovery can grow the community again.

Each loss recalculates the labor budget. Release workers in order from caravans, Council, Hut foremen, Expedition planners, Cooks, Fire tenders, construction, Food trips and finally Water collection. Release only as many as needed. Trips and construction batches use whole crews. Recall the Food trip with the most time left first. Recalled trips forfeit their payout and any provisions. Construction retains paid progress until the player chooses Resume.

## Worker actions and Food routes

| Action | Initial crew | Base duration | Base yield |
| --- | --- | --- | --- |
| Gather | 1 | 10s | 6 Food |
| Hunt | 3 | 40s | 24 Food |
| Collect water | 1 to Council limit | 10s | 14 Water per worker |

Manual Gather, Hunt and Collect water use free workers first. When the settlement has enough workers in total, the order takes the shortfall from adjustable assignments first, then administration, Council and overseers. Construction keeps completed Work. Lower staffing can trim queues. If necessary, recall whole Food trips (longest remaining first), then Water, then classes and the caravan. Interrupted crews forfeit unfinished rewards and spent inputs. Reassigned workers become free on return. Automatic orders wait for free workers.

Each route saves its active job snapshot separately from a remaining-repeat counter capped at five per assigned overseer. Each successful automatic start dispatches one job and decrements the counter by exactly one. Busy routes, insufficient storage space and unavailable crews do not consume repeats. At zero, no further job starts; an active final job still finishes normally. Changing or clearing a repeat selection leaves current work unchanged. Recall cancels active work and clears its queue. New equipment affects the next dispatch; saved snapshots retain their remaining time, crew and reward. Existing multi-job snapshots still finish without duplicating yield.

### Food quality and fields

Food is a single inventory. Starting provisions count as Berries. Gather adds Berries, Hunt adds Meat, and Harvest adds Grain. The composition bar and job progress use purple for Berries, red for Meat and yellow for Grain. Blue is reserved for Fish. New deliveries mix by weight. Eating, spoilage, construction and caravans remove the same proportion of every ingredient.

Hover over the quality readout (100Q at baseline) or the distribution bar, or focus the row with the keyboard, to see amounts and bonuses by food type. On touchscreens, hold the readout for just under half a second or choose its entry in Help at the top of the screen. Lift your finger to keep reading, scroll for more, and tap inside or outside the details to close them. A hold won’t send workers or buy anything.

Food grants no bonuses at 100Q. Multiply each listed bonus by the food’s share of the stock and by (Quality − 100) / 100. For example, an all-Berry stock at 120Q adds 10% Growth. Add contributions to the same effect, then apply that effect once. An empty stock provides no bonuses. Variety has no multiplier.

| Food | Effect at 100% share and 200Q |
| --- | --- |
| Berries | +50% Population growth |
| Meat | +50% construction Work speed |
| Grain, including all processed Grain | +50% Food efficiency |
| Flour | +25% trade value |
| Flatbread | +50% trade value and +25% growth |
| Leavened bread | +100% trade value and +50% growth |
| Wine | +200% trade value and +50% Population growth |
| Beer | +200% trade value and +50% passive Time production |
| Smoked Meat | +100% trade value and −50% Food spoilage |

Each Cook processes 1 Food per second, shared across enabled recipes with ingredients and fuel. Each step replaces one unit of input with one unit of output. Unused capacity passes to other recipes. A batch can advance one stage per second. Pausing a recipe leaves its inputs in storage, and later recipes can still use their own stocks.

Food Preservation enables Meat → Smoked Meat. Grinding stones enable Grain → Flour, Bread ovens enable Flour → Flatbread, and Fermentation turns Grain into Beer or Berries into Wine. Food Preservation leads directly to both Milling and Fermentation. Baking and Fermentation together enable Flatbread → Leavened bread. Milling and brewing share the available Grain. Switching the fermentation target only affects future output. Smoking and baking each use 1 Fire per 100 Food. Fermentation uses 1 Water per 10 Food. Milling needs no extra fuel. Ranchers consume only raw Grain.

Each product has its own share of total Food. Grain products retain Grain efficiency, and Smoked Meat retains Meat's Work bonus. Only the current food contributes its other effects. Finished products keep their properties when processing stops. Food spoilage reduction stops at 100%.

A diet of 20% Berries, 30% Smoked Meat, 30% Leavened bread and 20% Beer at 200Q gives +25% growth, +15% Work, +25% Food efficiency, +100% trade value, +10% Time and −15% Food spoilage. Food demand is divided by 1.25 and new caravan payouts double. A later menu change or reload preserves each paid trip's departure multiplier.

Cultivated fields unlock at Organization 6. Seed the first plot manually for 5 Food. Each additional plot costs twice as much. The plan locks when Planting begins. Click a plot to toggle it for the next Planting. Grey plots finish the current crop and skip replanting. The remaining plots are renumbered at the start of the new cycle. Cancelling a paid addition before it starts returns its Food. Each plot yields 30 Grain before bonuses and puts aside 5 Grain during Harvest to plant again. Deselected plots return that seed as Grain at the end of Harvest. Set the next count to zero to stop after the current crop.

Each plot needs 15 Farmer-seconds of Planting and 20 of Harvest at base speed. Extra Farmers divide that work, subject to the Council staffing limit. Farmers stay assigned without an overseer. Zero Farmers pauses those two phases. Growing takes 25 seconds even unattended. Crop tending costs 75 Food and 5 Craft and adds 10% yield per Farmer averaged over Growing. Full storage does not interrupt the cycle. Excess spoils normally. Craft and Organization resets clear fields and release Farmers.

The two expedition buyables unlock at Organization milestone 2 and retain the trip tradeoffs and per-level prices described below. Removed Provisioning, Food baskets, river traps and Farming tools no longer have purchase paths or ongoing effects. Their migrated active trips retain their saved contracts.

Each Wooden spear level multiplies hunting speed by 1.1 and divides the bigger-game crew by 1.2, rounding up once after all spear levels with a minimum of one worker. Food yield is unchanged. Each level of Digging sticks multiplies Gather yield by 1.5; Copper knives add 50% Hunt yield per copy after the Wooden spears tier. Food crews remain staffed. Cultivated fields becomes available at Organization 6 and retains its Food/Water/Craft costs and spends 2 Organization. Farmers work continuously after assignment. Automatic sluice becomes available at Organization 15. See the early milestone contract below for queue unlocks and staffing.

## Materials and equipment

Buyables are purchased through one stack button per family on its resource tab. Each tier allows three completed copies. The next purchase is always the earliest unfinished tier; learning a material never skips unused cheaper slots or improves completed copies. Every copy uses its material price: Crafting 1 Craft, Clay 2 Craft and Copper 3 Craft, paid once at start, regardless of its position within a family. Basic huts remain work-only. Craft and Fire prices stay flat for every copy; only construction work scales. All Clay and Copper copies also cost Fire equal to their Craft price, including jars, brick huts, pipes and knives. The three-copy base caps and prerequisites remain. Material knowledge is bought only on Craft: Crafting costs 10 Craft, Clay 20 Craft + 20 Fire and Copper working 30 Craft + 30 Fire, once each, and remains learned on prestige.

| Location / stack | Initial tier: three copies | Next tiers: three copies each |
| --- | --- | --- |
| Shelter / Housing | Basic huts, after Organization 1: +4 housing each | Crafting: thatched huts, 1 Craft and +5 housing each; Clay: brick huts, 2 Craft and +6 each |
| Food / Food storage | Crafting: Woven food baskets, 1 Craft and +40 Food storage each | Clay: Earthenware food jars, +80 each. Copper: Copper granaries, +120 each. |
| Water / Water containers | Crafting: Tightly woven baskets, +20 storage each and +20 manual collection on the first copy | Clay: Earthenware water jars, +40 storage each and +40 collection on the first copy. Copper: Copper cisterns, +60 storage each and +60 collection on the first copy. |
| Fire panel / Cooking vessels | Clay and Fire: Clay cooking pots, 2 Craft and fuel use ×0.75 each | Copper: Copper pots, 3 Craft, fuel use ×0.75 and +25% Cooking quality bonus each |
| Food / Hunting tools | Wooden spears (Crafting): each level multiplies Hunt speed by 1.1 and divides required crew by 1.2, rounded up, minimum one | Fill all spear slots and learn Copper working to build Copper knives (3 Craft + 3 Fire each). Each adds a ×1.5 Hunt yield multiplier alongside spear effects. |
| Food / Harvesting tools | Digging sticks (Crafting): Gather yield ×1.5 each | Fill all stick slots, learn Copper working and buy Cultivated fields to build Copper sickles (3 Craft + 3 Fire each). With n sickles, Harvest time falls by 50% × n / (n + 1). Yield stays the same. |
| Water / Pipes | Both tiers require Gravity-fed spring. Clay pipes require Clay and Fire access, cost 2 Craft + 2 Fire and add 5 Water/min each. | Copper pipes cost 3 Craft + 3 Fire and add 10 Water/min each. |
| Shelter / Copper axes | Copper: 3 Craft and 3 Fire per copy, construction speed ×2 for Huts and Houses | No further tier yet |

Under Energy → Fire upgrades, buy each equipment upgrade separately. Each purchase improves all existing and future copies of that type. Saves with a previous family purchase keep all three upgrades in that family.

| High-temperature firing | Craft | Fire | Bronze working | Craft | Fire |
| --- | ---: | ---: | --- | ---: | ---: |
| Kiln-fired food jars | 2 | 3 | Bronze granaries | 8 | 10 |
| Kiln-fired water jars | 2 | 3 | Bronze cisterns | 8 | 10 |
| Kiln-fired pipes | 1 | 2 | Bronze pipes | 9 | 10 |

Kilns unlocks **High-temperature firing**. Upgraded clay jar storage and clay pipe flow scale by `1 + Fire capacity × 0.05`. Glazing raises the rate to 0.10 automatically. At 40 capacity, a clay food jar stores 240 Food, a clay water jar stores 120 Water, and a clay pipe adds 15 Water/min. Glazing raises these to 400, 200 and 25 respectively. The bonus changes with capacity, so spending Fire leaves it intact. Carrying capacity, baskets, copper equipment and the base spring flow are unchanged.

Alloying unlocks Bronze in Craft. Learn Bronze to unlock the three **Bronze working** upgrades. Each multiplies its equipment’s storage or flow by `1 + 0.20 × √N`. N is [metal XP](progression-ideas.md#science-upgrades) divided by five. It survives lower prestiges and resets when converting Study. Heat Treatment doubles the coefficient to 0.40 immediately. The separate Tempered bronze material purchase unlocks Reinforced bellows. Copper fittings improve the base spring independently of both pipes.

Existing levels, prices and work stay with the same equipment when its name changes. High-temperature firing changes Earthenware food jars, Earthenware water jars and Clay pipes to Kiln-fired versions. Glazing changes those to Glazed versions. Bronze working changes Copper granaries, Copper cisterns and Copper pipes to Bronze versions, then Heat Treatment changes those to Tempered bronze versions.

Housing capacity is `4*basicHuts + 5*thatchedHuts + 6*brickHuts`. Three basic huts give 12 capacity, then three thatched huts give 27, then three brick huts give 45. Copy payments total 0, 3 and 6 Craft respectively, excluding the separate material unlocks. At full Population these stages yield 7, 14 and 23 Craft on prestige. No thatch/brick purchase applies a global housing multiplier. Huts keep `16 * 1.35^totalHuts` work (or 1.25 scaling with existing Cord lashings); material learning cannot change an active hut's tier or required work.

Other stack purchases require `12 * 1.35^completedCopiesInFamily` Work with one worker. The first Water basket adds 20 manual carrying, the first jar adds 40, and the first Copper cistern adds 60. Raw Collect water load is `14 + (baskets > 0 ? 20 : 0) + (jars > 0 ? 40 : 0) + (copperWaterVessels > 0 ? 60 : 0)`, and storage before material bonuses is `50 + 20*baskets + 40*jars + 60*copperWaterVessels`. Three of each give 410 storage and a 134-Water base load per worker. Carrying yokes is visible on Water, costs 1 Craft, and doubles each worker’s full load, including container bonuses. A collection trip sends the selected collectors (one to five before Council bonuses) together for 10 base seconds; existing worker-speed bonuses still apply, and crew size does not change duration. Selection changes affect only future trips. Cards show carrying bonuses only before the first completed purchase of each type, then storage only. Existing Knowledge still scales trip output. Jars cost 2 Fire at start and require Fire access. Each Fired-clay pipe copy costs 2 Craft and 2 Fire at construction start, with no ongoing pipe fuel use. Cancellation does not refund either payment; already-started construction is not charged again on completion or reload. Three copies of a tier must be completed before the next tier can be purchased.

Root cellars unlock at 1 Organization and cost 2 Craft. They add 5 Food storage per completed hut. Food capacity before material and seasonal bonuses is `100 + cellarStorage + 40*foodBaskets + 80*foodJars + 120*copperFoodVessels`. Three of each tier give 820 before cellars and seasonal effects. Food and Water vessels have independent counts and each Copper copy costs 3 Craft and 3 Fire. Buying the Copper tier requires Copper working, Fire access, and the completed cheaper tiers in that stack.

Locked unbuilt buyable families are hidden. When a family's next tier is locked, its last built tier remains visible with its actual completed levels shown once and a disabled button marked Maxed. Housing and cooking vessels follow the same rule. Learning the next material replaces that built-tier display with the newly available purchase; unmet prerequisites never appear as a buyable button. Unaffordable or busy unlocked tiers retain their normal details. Completed families keep their built levels visible and disabled.

Busy, locked, capped, unstaffed and unaffordable commands have no effects. Canceling or losing construction on prestige refunds no payment. Counts arrive only at completion. Active jobs save their purchased tier and total required work; subsequent material purchases and reload never reprice, transform or charge that work again. Existing dispatched trips retain their snapshots.

On both lower prestiges, ordinary equipment keeps up to X copies of each tier from X active retention supplies; excess copies reset, even at milestone 10. With no active retention supplies, the full ordinary inventory resets. Learned materials remain, so previously unlocked families reappear at their 1-Craft first tier. Huts and Houses retain their supply-protected copies per tier plus extra copies covered by Dry stone walls and Timber frames respectively. Retained buildings keep their exact capacity, with earlier tiers kept first. Their retained counts continue to occupy those slots. No Water-container, well or Fire retention rule protects ordinary equipment prices.

## Council of Elders

At nine held Organization (`organization.points`), Council is available. Spending below nine releases Council workers. It costs no currency and has no upgrades or passive production bonus. All resource milestones and retention use current held Organization. The progression is Craft equipment, MS1 Huts, MS2 Hunting (using the parent route/equipment rules), MS3 Fire, MS4 Overseers, MS5 spring, MS6 Farming, MS7 Abundance, MS8 Communal labor (Houses), MS9 Village leadership (Council), and MS15 Irrigation.

`player.civ.councilScale` saves the selected Council worker count, default 0. The Organization control permits 0 through `floor(current held Organization / 5)`: the Council still unlocks at 9 Organization, allowing one worker then and two at 10, with no fixed five-worker ceiling. Zero gives 1×, one gives 1.5×, two gives 2×, then three gives 3× and so on. Other worker limits are `floor(5 × multiplier)`, so one elder permits seven overseers, tenders, Cooks, Merchants, Water collectors or Laborers. Assign those workers separately. Work rosters activates at milestone 4. Food/Hut overseers clear their queues at zero assignments; each assigned overseer still permits five finite repeats. Cooks and Merchants share the Council-scaled worker cap. Cooks use their staffed multiplier for fueled upkeep savings; Merchant cost, reward and duration still scale per worker. Route selections and paid snapshots are unchanged.

Council workers count against the available workforce. Increasing staffing requires enough free workers. The slider shows assigned staff and the tooltip reports the current multiplier and limit. Population loss permanently removes excess assignments. Recovery never reinstates them.

Lowering Council staffing or spending Organization immediately reduces staffing to the new limits. Each remaining supervisor supports five repeats per queue. Excess orders are removed. Paid trips keep their original crew and payout unless a Population loss forces recall.

The single `workerLimit()` helper in `js/civilization.js` supplies commands, summary/UI ranges and detached save validation. Focused verification: `node --test tests/rules/council-of-elders.test.cjs` and `npx playwright test tests/browser/council.spec.cjs`. [Balance coverage](balance-testing.md#council-of-elders-section) exercises legal entry and finite repeat exhaustion.

## Early Organization milestones

Huts are available at Organization milestone 1, allowing the founding settlement to expand and earn larger Craft payouts. Explore farther afield and Hunt bigger game unlock at milestone 2, independently of Crafting; each next level requires `2 + current route level` held Organization without spending it. Both share equipment's cap of `3 + active Money slot levels`; pending supplies do not raise it. Their rounded buyable cards show owned/max counts, the work cost and the Organization requirement, and remain visible but disabled at the cap. Older over-cap counts and paid construction remain intact; future starts use the cap. Historical peak and total cannot satisfy either requirement. Start, completion, cancellation and reload leave Organization unchanged. Construction work resumes after reload. Their normal work is `14 * 1.35^level`. Explore multiplies duration by 1.2 and yield by 1.5 per level. Bigger game multiplies yield by 2 and rounds the crew upward after each 1.5 multiplier.

Food and hut orders unlock at 4. Prepared materials and Work rosters activate immediately at milestone 4: supervised huts need 25% less work and overseer staffing can increase. These benefits cost no currency and require their current held Organization threshold. Emergency cistern and Timber frames each cost 1 Organization; Cultivated fields costs 2 Organization, alongside their other resource prices. These purchases spend once and immediately re-evaluate current milestone access. The next Organization point needs `4 * current Organization` Population, so the first is available immediately. Craft grants `1 + floor(Population / 2)`. Spending can deactivate milestones; restoring the current threshold reactivates them. Upgrade payments and buyable Organization requirements use the live balance.

Fire is at 3, Overseers at 4, spring at 5, Farming at 6, Abundance at 7, Council of Elders at nine current held Organization, Money/Time at 10, and irrigation at 15. Milestone 6 no longer retains the removed well. Exploration retention moves with Abundance to 7 and bigger-game retention at 8. Removed base buyables are Provisioning, Food baskets, Improve the well, river traps and Farming tools. Their commands and purchase controls are gone.

## Fire capacity, tending and Cooking

The Energy tab’s compact Fire panel shows reserves, tenders, Cooks, vessels, burnout, Cooking fuel use and net replenishment. The Energy node appears when Fire unlocks at Organization 3 and stays visible if Writing retains that milestone. Assign up to five tenders and five Cooks from the same shared worker budget before Council bonuses; Council raises both limits. Shared hearths costs 3 Fire; Fire infrastructure buyables remain removed.

Dancing firelight counts Fire up to safe capacity. Surplus Fire remains available for spending. Science counts Fire as it is generated. Progress bars use the selected node color. Energy uses Fire red. Its node and Fire bar glow more strongly as the Fire builds. Above capacity the Energy node and the outer edges of the Energy page pulse red (steady with reduced motion). Select the header warning to open Energy. Food and Water warnings remain visible alongside it. At 110%, 125%, and 150% of capacity one assigned tender dies every 30, 10, or 3 seconds respectively. Exposure carries between bands and through reloads. Falling below 110% or unassigning all tenders clears it. Fire cannot take the last person.

```text
maximum = 10 + huts * (2 with Shared hearths, otherwise 1)
fill = min(1, Fire/maximum)
charcoal = 0.1 * sqrt(maximum) * (1 - fill) with Charcoal burning, otherwise 0
bellowsRate = 0.5 + 0.05 * sqrt(maximum) with Reinforced bellows, otherwise 0.5
ironFactor = 1 + 0.1 * bellows^1.25 with Iron bellows, otherwise 1
gain/min = tenders * (0.5 + charcoal + 1.5*fill^2) * (1 + bellowsRate*bellows) * ironFactor * hearthLore * calculus
hearthLore = 1.05 with Hearth Lore equipped, otherwise 1
threshold = 30 + 0.4 * max(0, maximum - 30) with Firebrick lining, otherwise 30
burnout/min = Fire^2 / 60 + max(0, Fire - maximum) + 0.035 * max(0, Fire - threshold)^2
base upkeep/min = Population / (1 + 0.06*heldOrganization + 0.04*Culture)
Food demand/min = 1.25 * base upkeep * Winter Festival consumption factor
Cooking fuel/min = cooks*(cooks+3)/8 * Population/30 * 0.75^(clayPotLevels + copperPotLevels)
cooking = base bonus * fundedFraction * (1 + 0.25*copperPotLevels)
quality = 1 + cooking
caravan payout multiplier = 1 + trade value bonus
Food upkeep/min = Food demand / (1 + Food efficiency bonus)
Water upkeep/min = base upkeep * Summer Festival consumption factor
```

See [Science upgrades](progression-ideas.md#science-upgrades) for processing, housing, metal XP and changes to Work scaling.

Cooking runs continuously. The first five Cooks give 20%, 35%, 47%, 56% or 63% before Copper pots. Additional Cooks approach an 84% base bonus with diminishing returns. Three fully fueled Cooks without Copper pots give 147Q for any diet. Expedition yields stay unchanged.

Each one-second simulation tick reserves natural burnout first, then funds Cooking from remaining stock and that tick's tender output. Only the funded fraction improves quality; without fuel the Cooking bonus falls to zero. Grain efficiency and the actual Food charge use the same funded quote. Fire never becomes negative and tenders can restart it from zero. Each point of Fire above capacity adds 1 Fire per minute to burnout. At 30 Fire, burnout is 15/min with room for 30 and 17/min with room for 28. The extra loss shrinks as the Fire cools and stops when it reaches capacity. Sun prevents all burnout. Natural decay approaches zero without an artificial extinction floor; Cooking and purchases can empty it. Capacity still comes only from huts.

Cooks yield before survival crews after Population loss. Craft and Organization resets release Cooks and tenders and clear Fire. Shared hearths remains owned and its storage bonus follows the retained huts. Vessels use the shared Work system, with upfront Craft and the usual cancellation rules.

## Water: hauling, jars and flow

Collect water remains available after purchasing Gravity-fed spring, with its normal crew and active-job guards. There is no automatic Water repeat queue. Water-container stacks on the Water tab own carrying and storage capacity; material knowledge remains in Craft.

Gravity-fed spring unlocks at milestone 5 and costs 2 Craft only, without spending Food or Organization. Emergency cistern also unlocks at 5 and costs 2 Craft, 100 Water and 1 Organization. With actual per-person upkeep `u`, passive Water/min before firing, Bronze working, fittings and other modifiers is `u * 8 * knowledgeEffect + 5 * clayPipeLevels + 10 * copperPipeLevels`. The base contribution per pipe is independent of Knowledge and upkeep. They supply no Water until the spring is purchased. Three clay pipes unlock the Copper working tier in the same Water stack; each copper pipe costs 3 Craft and 3 Fire with a base cap of three. Clay pipes retain their additive bonus. With no pipes or Knowledge the spring sustains exactly eight people at any Organization balance. Hauling supplements it above that level. Removed wells no longer alter manual collection or spring flow. Previously bought Carrying yokes remains owned and now doubles each collector’s capacity.

At Organization 15, pay 20 surplus Water once during Growing for 50% more Grain that Harvest. Both Food and Water control the same crop and protect the household reserve. The Automatic sluice costs 8 Money and 3 Craft and can repeat this payment whenever a growing crop has enough surplus Water.

## Shelter: expand housing

Communal labor unlocks Laborers for 1 Organization, Work songs for 2 and Work queue for 3. Assign zero to five Laborers before Council bonuses. They work on any active buyable and stay assigned between jobs. Work songs adds 25% Work per second per Laborer to all buyables. A new job with no crew takes one free worker. The first queued job can reserve that worker while waiting for materials. Setting the crew to zero pauses only the current job, even after reloading. Removing a paused queue entry lets the next job take a worker. The Work queue holds up to five buyables in order, including buyables on other resource tabs. Active and pending copies count toward each level cap. A capped entry left in an old queue is skipped without charge. A queued job pays its normal cost when it starts and waits for its requirements, resources and a worker. Pending jobs can be removed without a charge, and reset on prestige.

At eight held Organization, Shelter opens a separate Houses stack. Longhouse requires Crafting and costs 4 Craft + 1 Organization for 8 housing. Its first copy starts at 120 work before construction modifiers. Roundhouse requires Copper working and costs 6 Craft + 2 Organization for 10 housing. Domus requires Masonry and costs 8 Craft + 3 Organization for 12 housing. Each tier uses the normal construction copy limit. Masonry is a 40 Craft research purchase after Copper working. Huts and Houses use the same Work as other buyables. Housing construction speed modifiers apply only to Huts and Houses. House work receives no Hut-specific bonuses.

There are no building slots and no Shelter milestone track.

- **Abundance** activates automatically at Organization milestone 7. Before that milestone, surplus supplies and spare housing do not accelerate growth. Its curves and milestone gate are described above.
- **Shelter upgrade effects**: Wattle and daub (1 Craft) reduces base hut work from 16 to 12.8 before scaling; Dry stone walls (2 Craft) keeps `floor(prospective Organization / 2)` huts; Timber frames (3 Craft + 1 Organization) keeps `floor(prospective Organization / 2)` Houses; Chimneys (3 Craft + 1 Fire, unlocked with Fire) multiplies growth by `1 + 0.2 × √completed huts`. Dancing firelight is a separate Fire upgrade (1 Fire, unlocked with Fire) multiplying growth by `1 + 0.25 × √min(Fire, capacity)`. These growth multipliers stack with each other, Abundance and Festivals; supplies and housing still limit growth. Firelight consumes no extra fuel. Lower prestiges preserve ownership; higher resets clear it. Save 1.03 retires Mutual aid without refunds, preserves existing paid construction quotes and learned Wattle/Timber, and defaults new upgrades to unowned.
- **Housing** unlocks at Organization 1, with three basic huts (+4 each), then Crafting unlocks three thatched huts (+5 each) and Clay unlocks three brick huts (+6 each). Each completed hut keeps its own capacity. Dry stone walls and Timber frames protect completed huts at prestige. Both overseers unlock at 4; queued hut work and staffing follow the early milestone contract. Buyables start manually or from the Work queue. Busy work, shortages and missing workers consume no Hut repeats. Setting zero clears pending repeats; canceling stops current construction.

There is no domestic work or household labor reservation. Every person can join a crew or build. The ledger counts active crews, the shared Food Overseer, the hut foreman, Fire tenders, Cooks, staffed Council workers and each worker assigned to a buyable once. Only whole available workers can join a crew.

One buyable runs at a time. Before purchasing the Laborers upgrade, buyables start with one Laborer unless an existing multi-hut job has its own paid Work snapshot. After purchase, assigned Laborers remain reserved while idle and between jobs; starting, completing or canceling a job does not reset that assignment. Set zero to release them. The selector remains available without an active job. Population loss can pause work without losing progress; choose Resume when enough workers are available. Organization and Work songs affect Work across buyables. Copper axes, Construction tools and the Spring rain penalty apply to Housing work. Canceling clears paid progress; assigned upgraded Laborers remain reserved, and spent Organization, Craft and Fire are not refunded. Canceling current construction does not consume another queued repeat; set the repeat selection to zero to stop further automatic starts.

## Prestige and later resources

Settings provides **Restart at 0 Organization milestones** and **Restart at 7 Organization milestones**. Both replace only the selected settlement with the founding 2 Population, 10 Food, 10 Water and 2 housing; materials, physical equipment, jobs and other purchases start empty. The seven-milestone preset sets held/best/lifetime Organization to 7 and enables the automatic Expedition overseer/Hut foreman unlocks. Milestones 1–7 are earned, so their free benefits are already active; upgrades with resource prices still require purchase. The zero preset is a completely fresh start. Both require confirmation, preserve other settlement slots and persist the validated replacement before activating it or reloading. Cancellation, blocked recovery/runtime state and failed storage writes leave the existing game and durable bytes unchanged.

Craft requires at least 4 Population. It grants `1 + floor(Population / 2)`, so 4 or 5 gives 3 Craft, 12 gives 7, and every additional two people add one Craft. It has no Food, Water or housing eligibility requirement.

Organization requires only current Population: the next point needs `4 × current Organization held` people. The sequence is 0, 4, 8, 12 and onward. Without Civil administration it grants exactly one point per action even with excess Population; spending Organization immediately lowers the next requirement. Civil administration costs 500 Money and permanently changes the gain to `max(0, 1 + floor((Population - 4 × held Organization) / 4))`. At 10 held Organization, 39/40/43/44/48 Population grants 0/1/1/2/3. Preview, confirmation, milestone benefits and retained huts use the full prospective balance in one reset. Extra empty housing alone cannot qualify, and stocks/housing do not otherwise gate the prestige command.

All resource milestones are active only while current held currency meets their threshold. Council follows the same rule at nine Organization. Historical `organization.best` and `organization.total` never activate milestones. Spending reduces current access and lowers the next Population requirement. Unavailable staffing and unsupported orders are cleared. Restoring the balance allows new assignments. Already-paid trips and construction keep their snapshots. Permanent purchased upgrades and completed equipment retain their existing ownership and effects. Prestige still clears queues according to its reset contract.

Both prestiges restart with 2 Population, 10 Food and 10 Water, and reset growth, irrigation and shortage pressure. Food and hut repeat targets return to zero, releasing their managers. Fire, tender and cook assignments reset to zero. The earned Fire milestone remains available after spending; tenders, cooks, supervisors and active crews share the same worker budget. Purchased one-time upgrades, Craft/Organization and later resources remain. Unprotected buyables reset according to the milestones below; there is no blanket Population retention reward.

New games can view the three material unlocks in Craft. Material spending owns equipment; Organization retains the rewards below.

| Current held Organization | Feature / upgrades | Specific buyable retained |
| --- | --- | --- |
| 1 | Basic huts, Wattle and daub, Dry stone walls, Root cellars, Timber frames | None |
| 2 | Hunt expeditions, Explore farther afield, Hunt bigger game | None |
| 3 | Fire, Cooking, Shared hearths | None |
| 4 | Overseer queues, Prepared materials, Work rosters | None |
| 5 | Gravity-fed spring, Emergency cistern | None |
| 6 | Cultivated fields | None |
| 7 | Free Abundance | Explore farther afield |
| 8 | Emergency rations | Hunt bigger game |
| 9 | Village leadership (Council of Elders, nine held Organization) | None |
| 10 | Unlock Money and Time | None |
| 15 | Irrigation and Automatic sluice | None |

Equipment never inherits retention from a resource layer. Its canonical levels own both effects and costs and reset together.

Milestone scrolls keep their named active Organization milestone and the upgrades already purchased under it. Civic Charter keeps up to 3 held Organization. Spending it can deactivate milestones. Swapping scrolls leaves the kept milestones in place until the next such reset. Council capacity, payments and scaling still use held Organization. See the [Writing catalog](milestones/WRITE01.md) for upgrade groups and additional material retention.

Newly earned unlocks and specific retention apply immediately on that Organization prestige. Both Craft and Organization use the same retention rules. The UI preview and native confirmation share the command's prospective reset plan.

On Craft and Organization resets, X active retention levels first protect up to X copies of every hut and House tier. Dry stone walls then keeps up to floor(held Organization / 2) additional huts. Timber frames independently keeps up to the same number of additional Houses. Both allowances include Organization earned by that reset and keep earlier tiers first. Unfinished housing construction resets. Every retained building contributes its own capacity and Population independently returns to 2. Other milestone-protected construction retains its paid progress. Trips losing equipment/route modifiers return without yield; retained jobs must fit the two-person founder budget. Preview and confirmation share the exact outcome with the reset command.

Holding or spending Craft has no automatic expedition-yield or gravity-flow effect. Craft is a currency for explicit upgrades and construction. Knowledge retains its existing yield/flow effect. Organization increases general Work speed and reduces upkeep. An old auto-build toggle cannot start projects.

Milestone 10 makes both Money and Time available without a selection action. Below milestone 10, a visible Time node allows seasonal starts and retries in sequence. Complete the preceding season before starting the next one. Banked Money and Time survive loss of the milestone but do not keep either node visible on their own. Spending below ten pauses Time income and locks both prestiges again. Reload cannot invent a prestige. Action availability is derived from current held Organization; visibility uses existing per-branch progress, with no saved choice or duplicate discovery record.

### Money and Time runs (1.0.1)

Organization milestone 10 gates Money actions, Time income, festival completion and calendar starts or retries. Starting or retrying a season still resets Time and lower layers. Calendar deadlines continue while rebuilding. Below milestone 10, Time stays visible during a challenge or after a Festival. Money stays visible for a traveling caravan, funded expedition, trade upgrade, or active or pending supplies. The selected panel shows its requirement until milestone 10 is re-earned, independently of Population/event messages. Active supplies and the Festival growth bonus remain effective and visible; pending supplies remain paid but inactive. The same visibility rule preserves a selected locked panel through save/reload, without adding saved state.

Send one caravan at a time from Money. Select up to five Merchants before Council bonuses raise the limit. Select zero to stop departures. Each Merchant reserves one worker, costs 100 Food and returns 5 Money before upgrades. Travel takes 30 seconds at normal worker speed for any number of Merchants, or 24 seconds with Mapped trade routes. Changing the next crew does not alter the traveling snapshot. Recall, a crew-losing shortage, or either tier-three prestige gives no payout/refund. Other work and Council count Merchant crews exactly once; a lower prestige recalls the caravan only when retained work cannot fit the founders.

Food and Water supplies are unlocked from the first Money run. Buyable-retention supplies require a one-time 10 Money upgrade, Equipment-slot supplies 100 Money Worker-speed supplies 1,000 Money and Supply depots 10,000 Money. Supply depots unlocks the Supply depot type without granting levels or increasing caps. All unlocks survive every prestige. Only unlocked supply types appear in the quantity controls. All six types initially have a cap of five levels costing 1, 10, 100, 1,000 and 10,000 Money (11,111 for all five of one type). Each Food or Water level also costs 100 of that resource and adds 100 to its starting stock while active. Starting stocks are therefore 10 + 100 × active levels on lower and higher settlement resets. Stock above ordinary capacity remains available to spend; passive production continues above storage limits; all trips return their full yield.

Above Fund expedition, each supply row compares the current effect with the effect after funding, including prepaid levels. Change the Next-run supplies below the button to update the preview. A gold ring marks each active supply level. The white center shows what is selected for the next run. Each supply control shows any prepaid count. Next-run selections default to matching active levels within the current cap, counting any prepaid levels toward that target. Explicit edits, including zero, last until funding, a subject reset or reloading the settlement. Selection alone spends nothing. Fund expedition quotes the combined Money, Food and Water cost and requires the entire selection to be affordable with at least one incoming level. Confirmation activates the selected manifest once, replaces the prior active manifest and clears remaining Money. Previously paid pending supplies count toward the incoming manifest without being charged again; new levels start at the next price. Pending supplies have no effects. Each active retention level keeps one completed copy of each equipment/hut tier and each route on Craft and Organization prestige. Milestone route protection can keep more, while Dry stone walls and Timber frames add their own hut allowances after these retained copies. Pending retention has no effect; unfinished unprotected construction still resets. Money, Time and challenge resets clear all lower inventory despite active retention. Active slots raise every existing equipment/housing tier's three-copy cap by one per level, without changing already completed tiers. Active speed is `1 + 0.25 * level` for future caravan/expedition durations and construction work snapshots, with no retroactive repricing. Money funding milestones remain deferred.

Each active Supply depot level raises every supply purchase cap by one, including its own: `5 + active.depot`. Fund three depots to make the next run's caps eight; fund eight there to make the following caps thirteen. Selecting or paying pending depots never raises the current cap. Funding replaces the entire manifest, so fewer depots can reduce future caps while valid paid supplies remain active above them. Depots survive lower resets and Time festivals. Depot levels use the normal 1, 10, 100… Money prices, without Food/Water charges. Quotes and aggregate funding reject non-finite prices atomically; detached paid-manifest validation uses numeric feasibility rather than current purchase caps.

Save 1.07 defaults Civil administration to unowned and depot unlock/levels to false/zero. Under the current dev policy, the retired fixed-cap Supply depots flag is discarded without refunds or an inferred new unlock. Historical paid manifests up to ten levels and all surviving paid work stay intact. Prod rejects a save owning the removed fixed-cap purchase until a separate preservation conversion is specified; current 1.07 saves use one schema in both modes.

### Money caravan upgrades (1.0.2)

## Organization from 10 to 100

| Held Organization | Milestone | What changes |
| ---: | --- | --- |
| 10 | Money and Time | Start trading and preparing festivals. |
| 15 | Irrigation | Irrigate fields and unlock Automatic sluices. |
| 20 | School | Found School and convert Study in the three subjects. |
| 25 | Public administration | Purchase Administrative upgrades in Money. |
| 30 | Trade administration | Assign Quartermasters in Money. Each adds five Caravan office repeats. They work while orders are queued or standing. |
| 40 | Academic administration | Assign Registrars in School. Each queues five semesters. |
| 50 | Public works | Assign Architects in Shelter. Each adds five Work queue slots. Set the number of copies above Buyables. |
| 60 | Civil service | Assign Civil servants in Organization. Each adds five repeats or slots to every unlocked queue, including each Food route and huts. |
| 80 | Standing orders | Set Food targets, maintain a buyable count and repeat caravans and semesters from Organization. |
| 100 | Statecraft | Permanently unlock Authority and Laws, even without School. |

Council limits apply to each role. Supervisors count toward the worker budget. Reducing staffing trims orders to the new limits. A queued semester uses the selected classrooms and pays for the entire cohort only when all classes are idle and the full cost and staff are available. Queued construction reserves copies against each buyable cap. Temporarily blocked projects wait while later eligible projects run.

Standing orders run with the relevant supervisor or a Civil servant. Set a target to zero or uncheck the order to stop. Finite repeats take priority. Gather and Hunt check incoming Food against capacity. Caravan and semester standing orders leave the selected Food and Time reserves after payment. Recall also disables the caravan standing order.

Public treasury (5,000 Money) sets a Money floor for automatic semesters and Laws, including blocking automatic expedition resets while a reserve is set. Census (10,000 Money) restores administrative staff, tenders, cooks, farmers and Laborers as workers become available after prestige. It leaves one worker free. Manual assignments override pending restoration.

Writing unlocks Administrative Records, Merchant Ledger, Academic Register, Architectural Plans, Civil Code and Book of Ordinances at 7 through 12 distinct scrolls. Each keeps its earned milestone through higher resets. Merchant Ledger also keeps Caravan office, Academic Register keeps classroom selections, Architectural Plans keeps Work queue and Laborer crews, and Book of Ordinances keeps standing order settings. Each additional Edition contributes one starting Organization when equipped.

### Money purchases

Trade and Supply purchases require Organization 10. Administrative purchases also require Public administration. All survive lower and tier-three prestiges. Subject prestige preserves purchased Administrative upgrades and clears other Money purchases unless protected. Trade upgrades apply to future departures. Existing paid trips keep their quoted reward and duration. Supply upgrades unlock supply types, including Supply depots at 10,000 Money.

| Cost | Upgrade | Effect |
| --- | --- | --- |
| 25 Money | Market contacts | Add `floor(current held Organization / 5)` to the base 5 Money per Merchant. |
| 50 Money | Bigger wagons | Double Food provisions and the whole Money reward per Merchant, including Market contacts. |
| Disabled | Trade delegation | Purchases and bonuses are paused. Existing saves retain ownership. |
| 250 Money | Mapped trade routes | Use 24 seconds instead of 30 in the travel formula. |
| 1,000 Money | Caravan office | Queue five departures plus five per Quartermaster or Civil servant. |

**Applied Mathematics.** Disciplines unlock permanently as total investment reaches each milestone. Withdrawing points returns them to unassigned Knowledge. Bonuses scale with the current allocation and switch off below their thresholds. [Thresholds and rates](milestones/KNOW01.md#applied-mathematics)

**Administrative upgrades.** Civil administration costs 500 Money and grants the maximum available Organization on each prestige. Crafting Guild costs 1,500 Money and generates 1% of the current Craft prestige gain each second without resetting. At 48 Population before Math bonuses, the Guild earns 0.25 Craft per second until you hold 50 Craft. The base cap is twice the current Develop Craft gain. Statistics raises this cap at 50 invested points. Manual prestige pays in full, and falling below a previous cap never removes Craft. Guild income resumes when held Craft drops below the cap or the cap rises above it. The Guild keeps working below 10 Organization after purchase. Organization milestone 20 opens Math, Writing, and Science. Tier 4 prestige converts Study into Knowledge and clears unprotected Trade, Supply and Time upgrades and rewards along with lower-layer progress. [School rules](progression-ideas.md#school-tier)

With Market contacts and Bigger wagons at 10 Organization, three Merchants return 42 Money, five return 70 and ten return 140.

At 10 held Organization, Market contacts and Bigger wagons quote 200 Food and 14 Money per Merchant. At 15 Organization they quote 16 Money. Supply level ten costs 1,000,000,000 Money; all ten levels together cost 1,111,111,111. Existing supply effects, activation and Food/Water costs per level stay unchanged.

The caravan repeat control uses the same stepped selector as Food expeditions. Setting a queue starts the selected crew immediately if eligible, then checks the normal dispatch guard after each simulated second's upkeep and existing labor reservations. It waits for Organization 10, free workers and provisions, including after resets and reloads. Changing Merchants affects the next departure. Each successful automatic departure consumes one repeat; blocked departures keep the count. Setting zero lets a paid trip finish; Recall cancels without refund/payout and stops repetition, including forced recalls for crew safety. The locked Money panel retains the repeat control so repeats can be stopped during rebuilding. Offline and online play share the same one-second simulation.

Save version 1.06 converts historical Boolean repeats to five queued departures when enabled, or zero when disabled, without changing paid trips. Current saves validate repeat counts against staffed limits. Save version 1.02 adds unowned `trade.upgrades` and a false `trade.repeat` at detached ingress. Existing currency, supply levels and paid caravan snapshots survive in both migration policies. Validation checks ownership, repeat access, expanded caps and paid rewards without repricing a trip from today's Organization balance.

Unlocked Time accrues at one Time per genuinely free whole worker per game minute. Prepare for Spring festival is available immediately at Organization 10. Finish it with at least 1 freshly earned Time to activate the first Festival and its Spring growth effect. Until then, Hold festival is hidden and cannot spend Time or reset progress. Later seasons refresh Festival strength and add their own effect to all earned effects. Hold festival spends the **entire current balance**, with a 1-Time minimum. Base Festival strength is `1 + sqrt(Time / 100) * (1 + 0.1 * completed calendar levels)`, replacing the prior bonus. Before calendar rewards, 25/100/400 Time gives 1.5/2/3×. Seasonal levels grant their own rewards below. Growth still requires housing and Food/Water eligibility.

Each attempt starts with fresh Time and a fresh game-time/new-Time counter; the previously activated Festival bonus is retained. The Festival completing level `L` must spend at least `L²` Time earned in this attempt: 1, 4, 9, 16 and so on. Several smaller Festivals cannot add up to one completion. Equality at the deadline succeeds. A normal Festival that fails the challenge goal can still replace the active growth bonus and restart the attempt; no level or challenge reward is awarded. Offline **simulated** seconds count, rather than raw time away from the game.

All four seasons appear when Time unlocks. Calendar challenges appear when their predecessor starts, including while Organization 10 must be rebuilt. Revealed challenges remain visible across retries, other challenge starts, prestiges and reloads; starting the revealed successor requires one completed level of its immediate predecessor, Organization 10 and the corresponding [Astronomy discovery](progression-ideas.md#science-discovery-chains). Cancelled or rejected starts reveal nothing. Retained calendar history stays visible and loadable even if it predates the Winter gate; new Year starts require a completed Winter. Saved `festival.started` flags record entry; completed levels and the current attempt also establish entry for older saves, whose missing start history is initialized once from that evidence at save ingress.

### Calendar challenges

Winter leads into Year → Month → Week → Day → Hour → Minute → Second. Year stays hidden until Solar Calendar is discovered and Winter has started. Solar Calendar requires 30 Scientific Knowledge and a completed Winter. It also unlocks Seasonal Rites in Writing. An equipped work with this subject keeps completed seasons through Study conversion. Editions II and III also keep up to one and three calendar levels respectively, starting with Year. Festival strength resets. Later challenges appear when their predecessor starts and require their own discovery plus the previous completion to start. Each deadline is fixed across every level of that challenge.

| Challenge | Literal simulated deadline | Available levels | Last Festival requirement |
| --- | --- | --- | --- |
| Year | 365 days | 1 | 1 Time |
| Month | 30 days | 12 | 144 Time |
| Week | 7 days | 4 | 16 Time |
| Day | 24 hours | 7 | 49 Time |
| Hour | 60 minutes | 24 | 576 Time |
| Minute | 60 seconds | 60 | 3,600 Time |
| Second | 1 second | 60 | 3,600 Time |

Each completed calendar level adds 10% to the Festival strength bonus. For each interval with L completed levels and Festival strength F, the Time multiplier is `1 + 0.1 × L × (F − 1)`. Multiply all seven factors together alongside Calculus and Monuments. For example, at strength 2, Year 1 and Month 2 give `1.1 × 1.2 = 1.32` times normal income. Spending 100 Time on the first Year gives 2.1× strength and 1.11× Time production. Later Festivals replace the multiplier using the new strength. The qualifying Festival includes that new level exactly once. A fully completed challenge cannot be started again. Its completion count, deadline and last goal remain inspectable.

Calendar starts retain the full lower-layer reset and start the clock immediately. That makes Second unreachable while Organization 10 must be rebuilt. The owner explicitly accepted this current limitation on December 6, 2026: “That's okay it doesn't need to be possible yet.” [TIME-START-01](time-challenges.verification.json) records that disposition. Second remains a future progression target; this limitation does not block the current delivery. Constructed boundary tests verify mechanics without claiming that full-reset journey is playable. Changing the reset or clock rule remains separate future work.

### Seasonal challenges

Spring → Summer → Autumn → Winter leads into Year. Only Spring is available initially. Completing each season unlocks the next challenge. Each season has a maximum of one level. Attempts have no deadline; earn 1 Time while its constraint is active, then choose Finish festival to spend all Time. Starting/retrying a season resets Time and all lower layers as before. Until the next subject prestige, completed seasons add effects to the active Festival strength F. Each new Festival recalculates those effects from its base multiplier; an active constraint lasts until a successful Festival or a different challenge is started.

| Season | Active constraint | Permanent reward after completion |
| --- | --- | --- |
| Spring — Rain | Housing construction speed ×0.5 | Growth = `1 + 2×(F−1)` |
| Summer — Drought | Manual and passive Water output ×0.5 | Water upkeep ÷`[1 + 0.1×(F−1)]` |
| Autumn — Lean harvest | Food expedition and passive Food output ×0.5 | Food storage ×`[1 + 0.1×(F−1)]` |
| Winter — Cold | Food output ×0.5 and work speed ×0.5 | Food upkeep ÷`[1 + 0.1×(F−1)]` before Cooking |

Work speed follows the existing owner for new expedition/caravan durations and construction snapshots. Rain also changes new construction snapshots; saved paid work keeps its quoted contract. Storage includes equipment before Autumn's multiplier. Production penalties change output, not consumption; efficiency rewards change consumption, not production. Cooking's funded one-second quote still owns its debit. Seasonal levels no longer also add a generic Festival-growth reward. The saved base Festival strength remains unchanged; completed season effects derive from it, including on reload. Spring doubles only its bonus above baseline, not the entire growth multiplier. Money and Time nodes with earned effects stay visually unlocked below Organization 10; retained effects remain visible while unavailable run actions and purchases are hidden. Runtime commands still enforce Organization 10. The 50% constraints and reward factors are game tuning, not measured human pacing targets.

The detached codec adds Year at zero. For old records without Year, current **dev** policy retires the replaced non-season levels and cancels an old active calendar attempt without refund or fabricated Year completion. Seasonal completions, balances, runs and the activated bonus survive. Version 1.03 caps valid historical seasonal levels at one and cancels a now-capped retry while retaining banked Time and the activated Festival bonus. The normalized export is stable on reload. **Prod** rejects an old record carrying affected calendar progress until a preservation conversion is defined, retaining the original save for its matching older artifact; it does not silently discard that progress. Current over-cap levels, completed active targets and unmet prerequisites reject atomically.

| State | Craft/Organization prestige | Either tier-three prestige |
| --- | --- | --- |
| Lower currencies, knowledge, upgrades and milestone history | Existing retention/gain rules | Clear all, including Craft/Organization best and total; Council and all rewards must be re-earned |
| Population/stores/housing/work | Existing precise retention contract | Founding 2 Population, 2 housing; Food/Water start at 10 + 100 per active stock level; clear all equipment/huts, paid work, crews, queues and Fire |
| Branch access and other tier-three progress | Earned milestone access retained | Only seasonal preparation can start or retry below milestone 10. Progressed nodes stay inspectable; preserve other currency/active bonus/pending supplies and completed challenge levels |
| Prestiging branch | No new bonus activation | Clear its remaining currency; replace Money active supplies or Time Festival bonus |
| Active challenge | Clock and new-Time qualification continue | Restart elapsed/new-Time counters on **either** new prestige; preserved banked Time cannot count as newly earned |
| Active caravan | Retain only if founder labor permits | Recall without Money or refund |

Save version 1.01 (display v1.0.1) adds zero active/pending retention counters and an unowned retention unlock at detached ingress. Existing cap/speed unlocks remain owned without charging the higher prices retroactively. The preceding version 1.0 adds Food/Water manifest counters and persistent supply unlocks. Earlier saves acquire zero Food/Water levels; each old paid pending or active slot/speed level establishes that type’s unlock without retroactive charges. Unpaid types remain locked. Conversion preserves banked stocks, balances and paid work and runs only at codec ingress. The earlier 0.99 migration removes retired selection/discovery fields. Old saves derive action access from their earned milestone and node visibility from existing progress, preserving paid pending supplies and banked currency when a branch is temporarily inaccessible. No prestige, bonus or challenge reward is fabricated. Current malformed crews, manifests, clocks and levels reject at the detached save boundary. Education/Culture remain hidden. Initial tuning is not a human pacing target.

## State, saves and verification

Save migration is currently **dev**: removed content and construction may be lost without refunds or replacement purchases. **Prod** requires explicit, tested preservation/conversion and rejects unhandled content. The source setting and contributor requirements live in [save migration modes](developer-guide.md#save-migration-modes). Both use the current model, typed validation and atomic recovery; existing structural conversions below remain useful but do not impose a future dev preservation obligation. Water keeper converts to Hut foreman only in prod; dev drops it.

The canonical owner is createCivilizationRules in js/civilization.js. The registered Food update advances the entire economy, once, in one-second internal steps. Population is player.points; the Time resource uses freeTime because player.time is the runtime timestamp.

In prod, the intermediate 0.9.3 model (save version 0.93) introduced `player.civ.equipment` for the twelve integer levels. Improvement flags contain only permanent knowledge and upgrades. Older Civ saves migrate on a detached candidate before typed hydration. Old Boolean equipment becomes level 0/1; old roof tiers preserve their effective housing without double-counting. Old Water storage counts become basket levels and old jars become one jar level, preserving the purchased counts; the current carrying/storage formulas apply. In-flight Water storage becomes the appropriate basket/jar project with its existing work and no retroactive payment.

In prod, removed Food baskets refund their known Craft recipe, including paid unfinished purchases. Fishing and river traps retain main’s earlier cancellation without compensation. Removed Fire infrastructure refunds 1 Craft per Fuel store/hearth and 2 per Charcoal clamp, plus an unfinished project's old recipe. Removed unpaid provisioning, wells and Farming tools have no currency payment to refund. Retired work is canceled and its Laborer released. Old Fire above the remaining hut-based capacity is capped after validating the historical capacity. Existing active trip snapshots, supplies, permanent knowledge, built huts and retained expedition levels remain. Retired counters become zero and cannot be purchased or regain effects. Malformed old flags, counts, capacity or present values reject before activating the new state; original bytes remain recoverable. Re-import/reload uses the single current model and cannot repeat refunds. Earlier Civ migrations remain at this ingress boundary. The distinct original `ptr` data stays untouched.

Both previous 0.93 formats are supported: Craft records already contain integer equipment and are kept without replaying refunds; Energy/Cooks records contain Boolean equipment and retired infrastructure, which migrate once under the rules above. Valid cook assignments and remaining Food snapshots survive. The old Cooking purchase and setting are validated and removed without refund; those records start with zero cooks. Current records contain only the combined equipment and cook model.

The base dark theme, monospace type, circular nodes and native upg/tabButton treatments are retained. Tests cover parallel crews, overbooking, recall, timed yields, the separate automation stages, irrigation, Shelter, prestige retention, saves and offline chunk parity. Balance profiles use real commands: active decisions every 5 seconds; regular decisions every 20 seconds throughout for manual equipment purchases and hauling. This cadence change is owner-requested. Synthetic pacing is not human enjoyment evidence.

The two retained expedition route IDs use `player.food.routes.gather/hunt`. The named equipment registry drives prestige previews and reset commands independently of UI visibility. `tests/rules/stack-buyables.test.cjs` exercises three-copy caps, all housing stages, future-only effects, construction snapshots and retained cohorts; `craft-buyables.test.cjs` retains both prestige kinds, reset prices, denial/cancellation, effects, migration and chunk/save parity. Browser coverage exercises the material purchases and resource-tab buyables, native prestige confirmation, reload and narrow layouts.

## Version 0.94 stacked-equipment cutover

One current save model stores per-tier equipment counts. `shelter.homes` is the total hut count; `equipment.roofs` and `equipment.bricks` are completed thatched/brick hut counts, and basic huts are the difference. The housing invariant checks their sum and exact additive capacity. Construction saves `projectTier` for huts and `projectRequiredWork` for every active project.

In prod, versions through 0.93 migrate at detached codec ingress. Actual 0.91/0.92 fixtures still pass through their validated equipment/fishing conversions. Existing Water/tool/vessel counts, stocks, active trips and paid construction remain. Historical roof effects are converted into fixed hut cohorts preserving exact housing capacity, using only already learned materials. If necessary this produces more physical huts; original equipment above the new three-copy cap remains owned, but cannot be purchased again. No balances are charged or refunded for this balance change. Known older retirement refunds retain their original once-only contract. Malformed original equipment, housing, commitments or snapshots reject atomically while preserving the original bytes. All subsequent saves and gameplay use only 0.95; there is no compatibility mode.

For the current **dev** policy, removed global roof/brick bonuses, old infrastructure and removed construction are discarded without refunds or replacement huts. Surviving physical huts retain their basic count, surviving ordinary equipment counts remain, and current capacity is recalculated. Existing work for a surviving stack acquires the current fixed tier/work snapshot without another charge. Current 0.94 saves preserve their actual hut tiers and snapshots in either policy. Both policies reject malformed retained state and preserve original bytes when a load fails. See the canonical [policy contract](developer-guide.md#save-migration-modes); prod preservation conversions do not impose a dev compatibility requirement.

The Energy rebase uses save version **0.95**. Both published 0.94 layouts are accepted at detached ingress: main already has fixed hut cohorts and paid-work snapshots; the prior Energy candidate has Cooks but predates those snapshots. Main snapshots remain exact, while older Energy equipment follows the existing dev/prod conversion above. Old Cooking ownership/settings retire without refund and start at zero Cooks; valid existing Cooks and active Food/Water snapshots survive. Actual source-codec fixtures in `tests/fixtures/energy-main-v094.json` exercise both layouts and both policies in `tests/rules/energy-main-rebase.test.cjs`.

### Cooking upkeep and Water collection (0.96)

Water containers use the tier caps, upfront recipes and paid dispatch snapshots in the [material and equipment rules](#materials-and-equipment). The first copy of each tier improves future Water hauling. Food storage follows its own independent stack.

New jobs contain one reward and no Cooking bonus field. At detached ingress, pre-0.96 **prod** saves validate accrued Cooking credits and fold them into the paid job reward once; **dev** follows its existing removed-content policy and drops that retired field. Both produce the same current schema. Preserve the parent's historical over-cap equipment and paid in-flight work; new purchases still stop at three copies. Malformed retained state rejects atomically. Reload never replays a bonus or purchase.

### Consistent material prices and doubled Food capacity

`materialDefinitions[].craftPerCopy` is the single current buyable-price setting: Crafting 0, Clay 2, Copper 3. Every copy in the material uses that price; a family starting at Clay/Copper is not free. Thatched huts share Crafting's free price while still providing 5 housing; brick huts still provide 6 for 2 Craft. Material-knowledge prices remain 10/20/30. Existing saved copies, balances and paid construction are not repriced or charged on reload/completion.

Food starts at 100 capacity. Three baskets and three jars give 460 capacity before seasonal effects. Shared hearths provides neither Food storage nor passive Food.


### Automatic benefits and worker selection (0.97)

`organizationRewards[].benefits` owns the automatic effects at milestones 3 and 5. Runtime behavior and detached save validation use the same current-held milestone rule. There is no purchase or saved benefit flag; the current balance supplies the gate. Paid upgrades, materials and work-only equipment retain their separate recipes. Older saves derive automatic benefits from current held Organization; prod validates and removes the four retired Boolean purchase flags after earlier converters have consumed their historical input, while dev uses its existing removed-content pruning. Stored resources, paid work, staff and queues remain intact; version 1.05 retires selected expedition lengths while preserving active trips. Current saves reject reintroduced retired flags in prod.

Council's Worker scale belongs only to Organization; its reservation and limits still affect the whole settlement. Food/Hut worker selectors retain the full `workerLimit()` even when fewer workers are currently free. Every shared native slider represents `value` on the fixed 0–maximum scale. The `min` prop limits accepted choices without stretching that visual scale; Home chooses the minimum currently allowed. Invalid inputs and game-command denials restore the canonical value. Queued minimums and shared labor guards still prevent losing repeats or overbooking workers.


### Organization requirements and payments

Route buyables expose `organizationRequired = 2 + current route level`; `canStartProject()` checks it and `startProject()` does not debit Organization. Permanent upgrades use `costs.organization` in the existing multi-currency payment: Emergency cistern 1, Timber frames 1 and Cultivated fields 2. The upgrade guard requires the milestone, all currencies and an unowned upgrade before any debit; payment refreshes current milestone access. Bought upgrades remain bought and cannot charge again after reload. Automatic milestone benefits remain automatic.

Only future starts/purchases change. Existing balances, completed buyable levels, learned upgrades and saved construction work are unchanged; there is no retroactive refund or payment. The save schema remains 0.97.

Council applies to every configurable worker assignment: Food/Hut overseers, Fire tenders, Cooks, Merchants, Water collectors and Laborers. Lower Council limits release excess Laborers without losing progress and trim future Water and Merchant selections. Water already in transit keeps its crew and reward. Classroom seats and the five-job Work queue stay fixed. Paid caravans keep their crew and reward unless recalled. Expedition route sliders apply purchased levels to future trips.

Upgrade cards sort by currency-ranked price, not unlock milestone: Food < Water < Fire < Craft < Organization < Money < Time < Education. Compare amounts from the highest currency down, treating missing costs as zero. Equal prices keep authored order. Bought cards stay in place. Current Shelter order is Wattle and daub, Dry stone walls, Chimneys, Timber frames; Fire shows Dancing firelight before Shared hearths. Water shows Gravity-fed spring before Emergency cistern. Money keeps its two existing groups and sorts each by Money price.


Expedition route selection: green controls select 0 through the purchased Explore farther afield or Hunt bigger game levels. Maximum follows future purchases; lower choices stay fixed, capped by retained ownership. `civ.routeLevels` stores null for maximum, otherwise the chosen integer. `setRouteLevel()` and `actionDefinition()` own next-trip quotes. The independent 1–5× Length mechanic and its Organization reward are retired; detached migration validates and removes old settings, preserving paid active snapshots. Hunt starts at 40 seconds before speed bonuses. Spear levels divide duration by 1.1 and the successively rounded bigger-game crew by 1.2, with one final round-up and a minimum of one worker. Bigger-game levels double Food yield. The left action stats show Current > Next separately for crew, total duration and yield only when changed; progress tracks the active countdown. Repeats dispatch the latest quote. Tests: route-selection rules/browser and food-buyables rules.

### Food and Water overflow

Gather, Hunt and Collect water deliver their full quoted yield, even if storage fills during the trip. For example, returning with 192 Food to a stock of 90 gives 282 Food before upkeep and spoilage. With 100 capacity, spoilage starts at 182 Food per minute.

Manual trips can start at or below the relevant capacity and deliver their full yield. Queued Gather and Hunt trips wait until current Food plus all active Gather and Hunt rewards plus the next job’s yield fit in storage. The first dispatch reserves room immediately. A blocked route keeps its repeat count and allows the other route to try. Excess Food does not block Water collection and excess Water does not block Food trips.

Before the Smoked Meat reduction to Food spoilage, `spoilage/min = max(0, current stock - current capacity)`. The same one-second simulation ledger subtracts spoilage plus Population upkeep, recalculating excess every second. At 600 Food with capacity 500, spoilage starts at 100 Food/min in addition to upkeep and falls as excess falls. Existing overflow survives saving and loading. Passive spring and pipe production continues at its full rate above capacity. Continuous Fire tending can likewise exceed displayed Fire capacity; fullness bonuses remain capped at 100%, and natural burnout and Cooking still consume Fire. The Food/Water ledger shows spoilage separately whenever it is positive.

### Leather bellows and control layout (1.08)

Basic crafting unlocks Leather bellows in Energy Buyables. Each completed copy costs 1 Craft and uses `12 * 1.35^level` work, with the ordinary three-copy cap extended by Equipment slots. Description: “Feed the flames with a steady draft.” Before Science upgrades, gross Fire generation per tender is multiplied by `1 + 0.5 * bellows`. Three copies give 2.5×. Bellows needs no additional tenders and does not alter burnout, cooking fuel or Fire capacity. Ordinary equipment retention applies.

Two permanent shelter spaces remain through all resets. Completed huts and Houses add to that base. Starvation stops at one survivor, who can regrow to two without buildings once supplies recover. Festival's effective multiplier, including Spring, appears in Growth help even while growth is paused. Abundance independently caps at 4×; final growth may exceed that through other multipliers.

The shared job row puts white queue controls before its job-specific controls: Caravan queue before yellow Merchants, and Expedition queue before green applied buyable levels. Expedition green is the Food node color. Water shares the row but has only its collector selection, without a repeat queue. Controls stay checkbox-based through seven choices and become sliders at eight; changing a selection affects the next trip, with Current > Next shown for changed active quotes.

Work queue holds up to five unpaid pending buyables, with one active construction
job at a time. Clicking a buyable starts it immediately when possible; while
busy, waiting for resources, or with an existing queue, the card queues it
instead and labels that action Queue. Jobs start FIFO and pay only when they
start. A blocked first job waits rather than being skipped. A zero-worker crew
also waits. Full queues, unavailable buyables and fully reserved copy limits
still disable additional queueing. Current active copies count against limits.

Save 1.09 retains idle construction assignments. Earlier idle values of one were
placeholders and become zero for owners of the Laborers upgrade, so loading an old save
does not take a worker away from an existing paid trip. Active Laborers
and their paid progress are preserved. Prestiges retain their existing reset
boundary; a construction reset releases upgraded Laborers to zero.
