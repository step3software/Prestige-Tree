# WRITE01 — What survives a prestige

Design proposal for [School Knowledge](KNOW01.md), based on [PR #52](https://github.com/step3software/Prestige-Tree/pull/52) at `9c36a7a958431de549db2cdd1a455b1657b7a2ca`. PR #53 was merged into that branch. This is a proposed replacement for its Writing effects. No gameplay or save changes in this proposal.

## What the player chooses

Before prestige, choose **two subjects worth passing on**. A scroll still costs 20 Written Knowledge, has two distinct components in either order and occupies one equipment slot. Its title describes what the next settlement can learn. No separate purchase for Keep.

| Component | Text on the scroll | Available |
| --- | --- | --- |
| Civic Charter | Keep 5 additional Organization milestones. | Start |
| Hearth Lore | Keep Fire upgrades. Each tender generates 5% more Fire. | Start |
| Timber Framing | Keep Shelter upgrades. | Start |
| Guild Customs | Keep Work upgrades. | Start |
| Waterworks | Keep Water upgrades. | Start |
| Fieldcraft | Keep Food upgrades. | 2 scrolls |
| Toolmaking | Keep Crafting and 1 additional level of each Crafting buyable. | 2 scrolls |
| Kilncraft | Keep Clay and 1 additional level of each Clay buyable. | 4 scrolls |
| Coppersmithing | Keep Copper working and 1 additional level of each Copper buyable. | 6 scrolls |

The first three effects and the advanced Copper effect come from the owner. Names, other subjects and unlock counts are proposed. Count unique owned scrolls, including migrated scrolls. Show the next unlock beside the existing Library count. The starting five offer ten choices. Six compositions cost 120 Written Knowledge, with no extra leveling currency. Unlocking Coppersmithing lets you select it for the **next** composition. You must still learn Copper working and build items for it to preserve anything.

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
| Timber Framing + Guild Customs | The Master Builder’s Handbook |
| Timber Framing + Waterworks | Bridges, Mills and Aqueducts |
| Guild Customs + Waterworks | The Ditch Diggers’ Almanac |

Later examples include *The Potter’s Wheel* (Guild Customs + Kilncraft), *The Copper Kettle* (Hearth Lore + Coppersmithing) and *The Copper Conduit* (Waterworks + Coppersmithing). Give every unordered pair a stable ID. Use “On [subject] and [subject]” for any pair awaiting a custom title. Titles never determine effects.

## Keep

**Keep carries owned progress through a reset that would remove it.** The equipped scroll at confirmation determines what crosses. Previewing, buying or equipping a scroll never creates items. A canceled or rejected reset has no effect. The exception for continuous effects is explicit in the text. Hearth Lore multiplies gross tender production by 1.05 while equipped, before burnout and Cooking. Three tenders producing 2 each produce 6.30 together. The percentage does not scale with crew size.

1. Calculate the ordinary reset, including its usual milestones, supplies, Dry stone walls and Timber frames.
2. Apply both components to what would be lost. Never exceed the pre-reset ownership of an item. A kept upgrade is the original purchase. No costs, refunds, repeat rewards or purchase callbacks.
3. Commit once. Swapping scrolls later leaves the carried results intact, stops live rate bonuses and changes what the **next** reset protects. Equipping after a reset cannot recover lost progress. A later reset that normally clears the result requires protection again.

Apply to Craft, Organization, Money, Time, Festival challenge start/retry and Tier 4 school prestige. Ordinary resets that already preserve something leave it alone. Settings restarts, deleting a save and loading another settlement never inherit Keep. Existing rules still decide currency, queues, active construction, trips, workers, stored Fire and semester outcomes.

### Milestones

Use the ordered Organization reward table. Take up to five **active entries that the ordinary reset would lose**, lowest requirement first. Count entries, including the jumps from 10 to 15 and 20. If seven survive independently and all twelve were active, the extra five would cover 8, 9, 10, 15 and 20. That is a stacking example, not a new seven-milestone start.

From Organization 20 to zero, Civic Charter retains Build huts, Hunting, Fire, Overseers and Gravity-fed spring. It unlocks the spring purchase. Waterworks would keep the actual spring if bought. With only three active entries, keep three. Preserve exact IDs until a reset that clears them. A lower prestige that already keeps milestones cannot turn five into ten by repetition.

Milestone access is the union of held-balance gates and saved kept IDs. Never add to Organization points, best or total. Spending can still close ordinary gates. Council capacity, prices, route requirements, staffing limits and Organization scaling continue to read actual balances. Replace Tradition’s blanket access through 20.

### Upgrades

Use explicit membership shared with the upgrade panels. An effect keeps purchased flags and allows their usual behavior. It does not bypass a separate action gate. For example, a kept Fire upgrade can wait for Fire to unlock.

| Group | Initial membership |
| --- | --- |
| Fire | Shared hearths, Dancing firelight, Chimneys |
| Shelter | Wattle and daub, Cord lashings, Dry stone walls, Timber frames |
| Work | Work songs, Worker crews, Work queue |
| Water | Carrying yokes, Gravity-fed spring, Emergency cistern, Automatic sluice |
| Food | Cultivated fields, Emergency rations, Autonomous food production |

Keep Work queue ownership, with an empty queue after a higher reset. Keep Worker crews with zero builders after staffing resets. Preserve idle assignments on ordinary job completion as usual. Shelter protects neither built housing nor Work purchases. Fire protects neither fuel nor Bellows.

### Materials and buyables

For each eligible ID, keep `min(completedBefore, ordinaryKeep + additionalLevels)`. Compute ordinary Keep for that reset only. Money retention supplies that expire on a higher reset cannot be counted again. If three Copper pipes were completed and one ordinarily survives, two survive. With zero built, zero survive. With one built and one already kept, one survives.

Use `materialDefinitions` in the source branch. Copper covers Roundhouses, axes, knives, cooking pots, sickles, pipes, and both Food and Water vessels. Preserve learned Copper working once. Keep no unowned materials or lower-tier copies. A retained item contributes its existing effect when its system is available. Buying more still requires every ordinary earlier tier and cost. Show retained higher-tier counts even while an earlier tier is selected. Recompute housing, storage and rates from final counts. Restore the hut total from basic, thatched and brick tiers so a retained roof or brick hut cannot become an orphan or double-counted home.

## Implementation sequence

1. **Catalog and saves.** In `js/civilization.js` use stable component keys, canonical pair IDs and explicit effect data. Keep the current composition and equipment commands. Derive the library level from unique ownership. Add a persisted set of kept milestone IDs under Writing, default empty. Validate unique known IDs, membership, ownership and equipped references on detached load.
2. **One reset calculation.** Extract the existing ordinary results from `prestigePreview`, `tierThreePreview`, `resetLowerLayers` and `schoolPrestigePreview`. Feed the result, source ownership and equipped pair into a pure Keep calculation. Preview and confirmation use the same calculation. Revalidate before mutation. Include Festival entry and retry. Snapshot only the protected fields before rebuilding lower layers. Restore them before access sync, staffing reconciliation and Science checks. Avoid rerunning purchase handlers.
3. **Presentation.** Reuse the two checkbox choices, 200px purchase button, shelf, current prestige confirmations and tracker rows. Show only affected deltas in the existing Keep summary, e.g. “5 Organization milestones · Fire upgrades 2/3”. Only list effects available to that pair. Mark retained milestones individually. At 320, 390 and 1280px check long pairs, keyboard selection, cancellation and the next available action without clipping or a new landing page.
4. **Migration.** Proposed old-key mapping preserves pair count and equipment slot — Passion → Guild Customs, Sun → Hearth Lore, Recipe → Waterworks, Lamb → Timber Framing, Tradition → Civic Charter. Show changes in release notes. Reconcile access loss including active paid trips, school timers, pending construction and stale selections. Loading an old save must not simulate a prestige. Test both migration modes with real old IDs. No permanent access through 20.
5. **Verification.** Run focused rule, codec and browser tests for empty, partial and full ownership, overlapping retention, repeated resets, failed confirmations, swap timing and all prestige paths. Compare preview to saved results after reload. Use matched seeded active and regular balance runs, with and without Keep, measuring time to regain Fire, the spring, Money/Time and Copper production. No pacing claim yet. CI remains paused.

## Decisions for review

- **Timing.** Recommend keeping the result for the run. Requiring continuous equipment would make swapping remove progress and could invalidate paid work.
- **Progression.** Recommend library counts 2, 4 and 6. A separate Writing level would need another cost and save field.
- **Migration.** Recommend the mapping above to preserve collections. An alternative is one free reselection per existing scroll, which gives players control but requires a temporary migration interface.

Math, Science, extra slots, binding and changes to reset prices are outside this proposal.
