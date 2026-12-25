// Later-tier balance tables. Only data belongs here. See progression.js for commands.
function progressionContent() {
    const nodes = {
        statecraft: ["Statecraft", "Stc", "#56c9ac", 4, "Authority"],
        religion: ["Religion", "R", "#ffd980", 4, "Gods"],
        innovation: ["Innovation", "I", "#7fbff5", 4, "Advances"],
        philosophy: ["Philosophy", "P", "#e594c6", 4, "Wisdom"],
        chrono: ["Chrono Engineering", "Ch", "#5ce1ee", 5, "Time Crystals"],
        dimensions: ["Dimensional Engineering", "D", "#c0a1ff", 6, "Cores"],
    };
    const governments = [
        [1, "Tribal Council", "Staff jobs"], [5, "Chiefdom", "Construction and upgrades"],
        [10, "City-State", "Craft and Organization"], [25, "Kingdom", "Trade, festivals and Religion"],
        [50, "Republic", "Combine conditions and reorder Laws"], [100, "Bureaucracy", "School and subjects"],
        [250, "Empire", "Found settlements and copy Constitutions"], [1000, "Federation", "Transfer supplies"],
    ];
    const gods = {
        harvest: ["Harvest", [], "food", 100000, "Food yield and storage ×10. No spoilage."],
        sea: ["Sea", [], "water", 250000, "Water yield and storage ×25. Permanent irrigation."],
        sun: ["Sun", [], "fire", 40, "Fire capacity ×10. No burnout or deaths."],
        earth: ["Earth", [], "craft", 2500, "Housing ×10."],
        fertility: ["Fertility", ["sun", "harvest"], "food", 1e6, "Growth ×25."],
        kings: ["Kings", ["fertility"], "organization", 100, "Organization gain ×10. Keep lower progress when developing."],
        commerce: ["Commerce", ["kings"], "money", 1e7, "Caravan income ×100. No provisions."],
        forge: ["Forge", ["sun", "earth"], "craft", 1e4, "Craft gain ×100. Construction ×100."],
        time: ["Time", [], "freeTime", 1e6, "All settlements run at triple speed."],
        wisdom: ["Wisdom", ["time"], "study", 1000, "Study ×25. Study conversions benefit all three subjects."],
    };
    // Each step is a permanent advance, paid from the named resource.
    const ages = {
        energy: ["Energy", "fire", [[25, "Steam", "Tender output ×4. Unlock mechanization."], [100, "Electricity", "Power construction ×5."], [250, "Nuclear", "Power classrooms ×10."]]],
        food: ["Food", "food", [[2000, "Mechanization", "Gather and harvest ×5."], [20000, "Refrigeration", "Store ×20 and prevent spoilage."]]],
        water: ["Water", "water", [[1000, "Pumps", "Water ×5 and automatic flow."], [10000, "Water mains", "Water storage ×25."]]],
        shelter: ["Shelter", "craft", [[100, "Masonry", "Housing ×3."], [1000, "High rises", "Housing ×10 instead."]]],
        craft: ["Craft", "craft", [[200, "Factories", "Craft ×5."], [1000, "Robotics", "Build without Laborers."]]],
        organization: ["Organization", "money", [[5000, "Civil service", "Organization gain ×2."], [50000, "Networks", "Double effective free Time production."]]],
        money: ["Money", "money", [[2500, "Banking", "Caravan income ×5."], [50000, "Markets", "Earn passive Money per person."]]],
        freeTime: ["Time", "freeTime", [[10000, "Clockwork", "Time ×100."], [1e7, "Atomic clocks", "Time ×1 million instead."], [1e12, "Temporal Mechanics", "Time ×1 trillion. Unlock crystallization."]]],
        school: ["School", "study", [[25, "Universities", "Study ×5."], [100, "Distance learning", "Semesters run ×5 faster."]]],
        writing: ["Writing", "study", [[50, "Printing press", "Double Written Knowledge on conversion."]]],
        math: ["Math", "study", [[50, "Computing", "Double Mathematical Knowledge on conversion."]]],
        science: ["Science", "study", [[50, "Laboratories", "Double Scientific Knowledge on conversion."]]],
    };
    const axes = {
        matter: ["Materialism", "Idealism", "Production", "Study"],
        society: ["Individualism", "Collectivism", "Time", "Construction"],
        culture: ["Tradition", "Progress", "Growth", "Craft"],
        wealth: ["Asceticism", "Hedonism", "Storage", "Money"],
        liberty: ["Order", "Freedom", "Organization", "Time"],
        reason: ["Rationalism", "Empiricism", "Study", "Fire"],
    };
    const breakthroughs = {
        growth: ["Temporal growth", 1, "Fill available housing immediately when growth is possible."],
        work: ["Temporal construction", 1, "Finish paid construction instantly."],
        development: ["Continuous development", 2, "Gain Craft and Organization every second without resetting."],
        prosperity: ["Continuous prosperity", 3, "Generate Money, supplies and Festival strength without resetting."],
        education: ["Continuous education", 5, "Generate Knowledge in all three subjects from banked Study."],
        local: ["Local acceleration", 8, "Choose a node to run ×10 faster."],
        global: ["Global acceleration", 13, "All settlements run at double speed."],
    };
    const worlds = {
        ocean: ["Underwater", "Water ×100. Fire output ÷10."],
        bananas: ["Everyone is a banana", "Every resident produces Food. Growth ×5. Water ÷5."],
        desert: ["Endless desert", "Fire ×20. Food ×5. Water ÷10."],
    };
    const climates = {normal: "Temperate", rapid: "Fast seasons · growth ×4", dense: "Dense matter · storage ×10"};
    return {nodes, governments, gods, ages, axes, breakthroughs, worlds, climates};
}
