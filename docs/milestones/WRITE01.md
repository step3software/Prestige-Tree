# WRITE01 — What survives a prestige

Version 1.1.1 revises [School Knowledge](KNOW01.md) on [PR #52](https://github.com/step3software/Prestige-Tree/pull/52). See the [Writing panel](../mockups/knowledge/live-Writing.png).

## What the player chooses

Before prestige, choose **two subjects worth passing on**. A scroll still costs 20 Written Knowledge, has two distinct components in either order and occupies one equipment slot. Its title describes what the next settlement can learn. No separate purchase for Keep.

| Component | Keep on prestige | Bonus while equipped | Available |
| --- | --- | --- | --- |
| Civic Charter | Up to 5 additional Organization milestones only | 5% faster Population growth | Start |
| Hearth Lore | Fire milestone and related upgrades | 5% more Fire per tender | Start |
| Timber Framing | Build huts milestone and related upgrades | 5% more Work on huts and Houses | Start |
| Guild Customs | Communal labor milestone and related upgrades | 3% more Work per Laborer on all projects | Start |
| Waterworks | Gravity-fed spring milestone and related upgrades | 5% more Water from springs and pipes | Start |
| Fieldcraft | Farming milestone and related upgrades | 5% more Food from gathering, hunting and farming | 2 scrolls |
| Toolmaking | Crafting and 1 additional level of each Crafting buyable | 5% more Work on Crafting buyables | 2 scrolls |
| Kilncraft | Clay and 1 additional level of each Clay buyable | 5% more Work on Clay buyables | 4 scrolls |
| Coppersmithing | Copper working and 1 additional level of each Copper buyable | 5% more Work on Copper buyables | 6 scrolls |

Count unique owned scrolls, including migrated scrolls. Show the next unlock beside the existing Library count. The starting five offer ten choices. Six compositions cost 120 Written Knowledge, with no extra leveling currency. Unlocking Coppersmithing lets you select it for the **next** composition. You must still learn Copper working and build items for it to preserve anything.

### Titles for the first ten scrolls

| Pair | Title |
| --- | --- |
| Civic Charter + Hearth Lore | The Oath of the First Flame |
| Civic Charter + Timber Framing | A Charter for the Common Hall |
| Civic Charter + Guild Customs | Articles of the Free Guilds |
| Civic Charter + Waterworks | The Law of Wells and Rivers |
| Hearth Lore + Timber Framing | A House for Winter |
| Hearth Lore + Guild Customs | Songs of the Night Shift |
| Hearth Lore + Waterworks | On Steam and Boiling Water |
| Timber Framing + Guild Customs | The Master Laborer’s Handbook |
| Timber Framing + Waterworks | Bridges, Mills and Aqueducts |
| Guild Customs + Waterworks | The Ditch Diggers’ Almanac |

Later examples include *The Potter’s Wheel* (Guild Customs + Kilncraft), *The Copper Kettle* (Hearth Lore + Coppersmithing) and *The Copper Conduit* (Waterworks + Coppersmithing). Give every unordered pair a stable ID. Use “On [subject] and [subject]” for any pair awaiting a custom title. Titles never determine effects.

## Bonuses while equipped

Each subject has a reason to stay equipped between prestiges. The percentage applies to eligible output once. More workers or better tools raise the absolute gain. For example, three tenders producing 2 Fire each make 6.30 Fire per minute with Hearth Lore. Six make 12.60. The bonus stays at 5%.

- **Civic Charter** multiplies growth progress when growth is possible. It cannot bypass housing or supply requirements. It grants no extra Organization.
- **Hearth Lore** multiplies gross tender output before burnout and Cooking. **Waterworks** multiplies spring and pipe production before upkeep and seepage. It leaves manual loads alone.
- **Fieldcraft** applies to the quoted yield at dispatch, including repeat orders. A trip keeps that yield through swaps and reloads. All three trips can overflow storage. Excess Food spoils over time.
- **Guild Customs** gives 3% because it applies to every project. **Timber Framing** covers huts and Houses. The three material subjects affect only projects of that material, including the paid hut tier. Basic huts have no material. The bonus changes Work per second, leaving costs, required Work and completed progress alone.

Add overlapping Writing percentages on the same rate before applying other game multipliers. Guild Customs plus Timber Framing gives 8% more Work on a basic hut and 3% on pipes. Timber Framing plus Coppersmithing gives 10% on a Roundhouse and 5% on Copper pipes. A Laborer crew producing 20 Work per second produces 22 on that Roundhouse.

## Keep

**Keep carries owned progress through a reset that would remove it.** The equipped scroll at confirmation determines what crosses. Previewing, buying or equipping a scroll never creates items. A canceled or rejected reset has no effect.

1. Calculate the ordinary reset, including its usual milestones, supplies, Dry stone walls and Timber frames.
2. Apply both components to what would be lost. Never exceed the pre-reset ownership of an item. A kept upgrade is the original purchase. No costs, refunds, repeat rewards or purchase callbacks.
3. Commit once. Swapping scrolls later leaves the carried results intact, stops live rate bonuses and changes what the **next** reset protects. Equipping after a reset cannot recover lost progress. A later reset that normally clears the result requires protection again.

Apply to Craft, Organization, Money, Time, Festival challenge start/retry and Tier 4 school prestige. Ordinary resets that already preserve something leave it alone. Settings restarts, deleting a save and loading another settlement never inherit Keep. Existing rules still decide currency, queues, active construction, trips, workers, stored Fire and semester outcomes.

### Milestones and related upgrades

The scroll keeps its named milestone if it is active at prestige, including when a previous reset kept it. It also keeps any purchased upgrades that the milestone unlocks. The prestige confirmation lists the actual milestones and purchases. The game reads these links from the Organization reward table.

| Component | Milestone | Purchases protected |
| --- | --- | --- |
| Timber Framing | 1 · Build huts | Wattle and daub, Dry stone walls |
| Hearth Lore | 3 · Fire | Shared hearths, Dancing firelight, Chimneys |
| Waterworks | 5 · Gravity-fed spring | Gravity-fed spring, Emergency cistern |
| Fieldcraft | 6 · Farming | Cultivated fields |
| Guild Customs | 8 · Communal labor | Timber frames, Emergency rations, Work songs, Laborers, Work queue |

Civic Charter protects up to five **additional** active milestones without their upgrades, lowest requirement first. With all milestones active, Waterworks keeps the spring milestone and Civic Charter keeps Build huts, Hunting, Fire, Overseers and Farming. Only Waterworks keeps purchases in this pair, so an owned spring survives but Shared hearths and Cultivated fields must be bought again.

Hearth Lore and Guild Customs can preserve Fire and Communal labor together without granting any intervening milestones. The settlement can tend Fire immediately, but it starts without fuel. Laborers start unassigned and the Work queue starts empty. Normal costs, staffing limits and Organization scaling still apply. Swapping scrolls leaves the retained milestones in place until the next reset that would remove them.

### Materials and buyables

For each eligible ID, keep `min(completedBefore, ordinaryKeep + additionalLevels)`. Compute ordinary Keep for that reset only. Money retention supplies that expire on a higher reset cannot be counted again. If three Copper pipes were completed and one ordinarily survives, two survive. With zero built, zero survive. With one built and one already kept, one survives.

Use `materialDefinitions` in the source branch. Copper covers Roundhouses, axes, knives, cooking pots, sickles, pipes, and both Food and Water vessels. Preserve learned Copper working once. Keep no unowned materials or lower-tier copies. A retained item contributes its existing effect when its system is available. Buying more still requires every ordinary earlier tier and cost. Show retained higher-tier counts even while an earlier tier is selected. Recompute housing, storage and rates from final counts. Restore the hut total from basic, thatched and brick tiers so a retained roof or brick hut cannot become an orphan or double-counted home.

## Existing saves

The library and equipment slot use the same pair IDs. Passion becomes Guild Customs, Sun becomes Hearth Lore, Recipe becomes Waterworks, Lamb becomes Timber Framing and Tradition becomes Civic Charter. Loading grants no keeps. The first applicable reset uses the equipped pair. Existing paid trips retain their quotes.

## Rebuilding after Festival

These local simulations start from matched seeded settlements with purchased upgrades. Times are elapsed seconds under the fixed step policy. Zero means the benefit survived the reset. The staggered step comparison stayed within 15 seconds.

| Action interval | Scroll subjects | Fire | Spring | Money and Time | Copper flow |
| --- | --- | ---: | ---: | ---: | ---: |
| 5 s | None | 70 | 315 | 1675 | 4955 |
| 5 s | Waterworks and Civic Charter | 0 | 0 | 1575 | 4835 |
| 5 s | Waterworks and Coppersmithing | 70 | 0 | 1705 | 0 |
| 20 s | None | 125 | 545 | 2085 | 5680 |
| 20 s | Waterworks and Civic Charter | 0 | 0 | 2125 | 5560 |
| 20 s | Waterworks and Coppersmithing | 125 | 0 | 2065 | 0 |

In these runs, Waterworks and Civic Charter restored Fire and spring access immediately. The time to reach Money and Time varied with the simulated purchase policy.
