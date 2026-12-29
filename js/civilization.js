/** Session-owned civilization rules. All rates use game minutes; advancement
 * consumes seconds. Production, upkeep and construction share one labor budget.
 * No storage, DOM, clock or timer access belongs in this owner. */
function createCivilizationRules({ saveState }) {
    const names = {food: "Food", water: "Water", shelter: "Shelter", craft: "Craft",
        organization: "Organization", money: "Money", freeTime: "Time", education: "Education", culture: "Culture"};
    const subjects = {
        math: {name: "Math", field: "Mathematical", symbol: "M", color: "#698df0"},
        writing: {name: "Writing", field: "Written", symbol: "Wr", color: "#a78be0"},
        science: {name: "Science", field: "Scientific", symbol: "Sc", color: "#64c8b0"},
    };
    const subjectIds = Object.keys(subjects);
    const energyColor = "#e34b42";
    const schools = {school: {name: "School", symbol: "St", color: "#dfdfdf", cost: 10000}, ...subjects};
    const classRules = Object.freeze({teachers: 1, students: 5, moneyPerTeacher: 1000, timePerStudent: 1000, seconds: 60, studyPerStudent: 1});
    const classStudy = classRules.students * classRules.studyPerStudent;
    const maximumClassrooms = 154; // The last finite price in the 100× sequence.
    const descriptions = {
        food: "Send expeditions to bring Food home.",
        water: "Collect Water for your settlement.",
        shelter: "Build huts to make room for more people.",
        craft: "Develop materials and tools.",
        organization: "Coordinate workers and automate shared tasks.",
        money: "Exchange the output of specialized work and invest in the settlement.",
        freeTime: "Productivity creates free hours after essential work is done.",
        education: "Invest money and free time in knowledge that improves every worker.",
        culture: "Make time for shared expression. Culture strengthens cooperation.",
    };
    const icons = {food: "M12 21V5m0 8C4 13 4 6 4 6c8 0 8 7 8 7Zm0-4c0-7 8-7 8-7s0 7-8 7Z",
        water: "M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z",
        shelter: "m2 11 10-8 10 8M5 9v12h14V9M10 21v-7h4v7",
        craft: "m4 20 9-9m-4-5 5-4 8 8-4 5-9-9ZM2 18l4 4",
        organization: "M12 4v6M4 20v-7h16v7M12 13v7M9 4h6M1 20h6m2 0h6m2 0h6",
        money: "M19 7c-3-4-14-3-14 2s14 1 14 6-11 6-14 2M12 2v20",
        freeTime: "M12 7v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
        education: "M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2V4Zm9 2v15",
        culture: "M12 3c-6 0-10 4-10 10s5 9 8 9c3 0 1-5 4-5h3c6 0 6-14-5-14ZM7 8h.01M13 6h.01M18 10h.01M6 14h.01"};
    const startingSettlement = Object.freeze({population: 2, food: 10, water: 10, shelter: 2});
    // Each input has its own cap/range/shape. Bonuses add to normal growth;
    // using baseline fill time avoids a feedback loop between their curves.
    const growthSettings = Object.freeze({
        secondsPerPerson: 12,
        hutGrowthBonus: 0.2,
        food: Object.freeze({maxBonus: 1, reserveSeconds: 60, fullSurplusFraction: 0.9, exponent: 1}),
        water: Object.freeze({maxBonus: 1, reserveSeconds: 60, fullSurplusFraction: 0.9, exponent: 1}),
        shelter: Object.freeze({maxBonus: 1, thresholdSeconds: 60, fullSeconds: 300, exponent: 1}),
    });
    let activeTown;
    function withTown(town, fn) {
        const previous = activeTown;
        activeTown = town;
        try { fn(); } finally { activeTown = previous; }
    }
    const player = () => activeTown || saveState.player;
    const amount = id => player()[id].points.toNumber();
    const housing = () => amount("shelter");
    const tier = id => ["energy", "food", "water", "shelter"].includes(id) ? 0 :
        ["craft", "organization"].includes(id) ? 1 : ["money", "freeTime"].includes(id) ? 2 : 3;

    const actionNames = {gather: "Gather", hunt: "Hunt", water: "Collect water"};
    const actionBase = {
        gather: {resource: "food", workers: 1, duration: 10, reward: 6},
        hunt: {resource: "food", workers: 3, duration: 40, reward: 24},
        water: {resource: "water", workers: 1, duration: 10, reward: 14},
    };
    const houses = {longhouse: 8, roundhouse: 10, domus: 12};
    const houseIds = Object.keys(houses);
    const offices = {quartermasters: 30, registrars: 40, architects: 50, servants: 60};
    const officeKeys = Object.keys(offices);
    const orderKeys = ["gather", "hunt", "construction", "caravan", "semester"];
    const preferences = ["fireTenders", "cooks", "farmers", "laborers"];
    const emptyOrders = () => ({
        quartermasters: 0, registrars: 0, architects: 0, servants: 0,
        semesters: 0, classes: {}, reserve: 0, foodReserve: 0, timeReserve: 0,
        gather: 0, hunt: 0, construction: 0, project: "shelter-home",
        caravan: 0, semester: 0, census: {}
    });
    function institution(level, p = player()) {
        return resourceMilestoneAvailable("organization", level, p);
    }
    function staffCount(kind, p = player()) {
        const a = p.civ.offices;
        return (institution(60,p) ? a.servants : 0) +
            (Object.hasOwn(offices,kind) && institution(offices[kind],p) ? a[kind] : 0);
    }
    function queueCapacity(kind, p = player()) {
        const base = kind === "registrars" ? 0 : 5;
        if (!institution(offices[kind],p)) return base;
        return base + 5 * staffCount(kind,p);
    }
    function administrativeWorkers(c) {
        const a = c.offices;
        return a.registrars + a.architects + a.servants + (c.trade.repeat || a.caravan ? a.quartermasters : 0);
    }
    function administration() {
        const p = player();
        return {roles: officeKeys.filter(key => institution(offices[key])),
            standing: institution(80), semesters: queueCapacity("registrars"),
            projects: !institution(80) ? [] : Object.keys(buyableNames).filter(id => !["roofs","bricks"].includes(id)).map(id=>({id,name:buyableName(id)})),
            used: administrativeWorkers(p.civ)};
    }
    function validSetting(key, value) {
        if (key === "project") return typeof value === "string" && Object.hasOwn(buyableNames,value) && !["roofs","bricks"].includes(value);
        if (!Number.isSafeInteger(value) || value < 0) return false;
        if (["gather","hunt"].includes(key)) return value <= 100;
        if (["caravan","semester"].includes(key)) return value <= 1;
        return [...orderKeys,"reserve","foodReserve","timeReserve"].includes(key);
    }
    function configure(key, value) {
        const c = player().civ, a = c.offices;
        if (Object.hasOwn(offices,key)) {
            if (!institution(offices[key]) || !Number.isInteger(value) || value < 0 ||
                value > workerLimit() || value - a[key] > occupiedWorkers().availableWorkers) return false;
            a[key] = value;
            delete a.census[key];
            trimStaffing(player());
            return true;
        }

        if (!validSetting(key,value) || (key === "reserve" ? !c.trade.upgrades.treasury : !institution(80))) return false;
        const old = a[key];
        a[key] = value;
        if (occupiedWorkers().laborUsed > player().points.toNumber()+mathValue("workers",player())) { a[key] = old; return false; }
        return true;
    }
    function treasury() {
        const c = player().civ;
        return c.trade.upgrades.treasury ? c.offices.reserve : 0;
    }
    function standing(key) {
        const c = player().civ;
        if (!c.offices[key] || !institution(80)) return false;
        if (key === "gather" || key === "hunt") return foodOrdersAvailable() &&
            (c.overseers.food || c.offices.servants) && amount("food") < storageCapacity().food * c.offices[key] / 100;
        if (key === "caravan") return institution(30) && c.trade.upgrades["caravan-office"] && staffCount("quartermasters") > 0;
        const office = key === "semester" ? "registrars" : "architects";
        return institution(offices[office]) && staffCount(office) > 0;
    }
    function setSemesterOrders(count, selections) {
        const c = player().civ;
        if (!Number.isInteger(count) || count < 0 || count > queueCapacity("registrars") || !c.school.founded ||
            !Array.isArray(selections) || selections.length !== Object.keys(c.school.classrooms).length ||
            new Set(selections.map(row=>row.id)).size !== selections.length ||
            selections.some(row=>!Object.hasOwn(c.school.classrooms,row.id) || !classQuote(row.teachers,row.students).valid)) return false;
        c.offices.classes = Object.fromEntries(selections.map(({id,teachers,students})=>[id,{teachers,students}]));
        c.offices.semesters = count;
        return true;
    }
    function resumeSemester() {
        const a = player().civ.offices;
        if ((!a.semesters && !standing("semester")) || activeClasses(player()).length) return;
        const classes = Object.keys(player().civ.school.classrooms).map(id=>({id,...(a.classes[id] || {teachers:1,students:5})}));
        const quote = semesterPreview("school",classes);
        if (!quote.canStart || amount("money") - quote.cost.money < treasury() ||
            (!a.semesters && amount("freeTime") - quote.cost.time < a.timeReserve)) return;
        if (startSemester("school",classes) && a.semesters) a.semesters--;
    }
    function staffingGoals(c) {
        const goals = {...c.offices.census};
        for (const key of [...preferences,...officeKeys]) {
            const value = c.offices[key] ?? c[key];
            if (value && (key !== "laborers" || c.improvements.laborerCrews)) goals[key] = Math.max(value,goals[key] || 0);
        }
        return goals;
    }
    function restoreCensus() {
        const c = player().civ;
        if (!c.trade.upgrades.census || !Object.keys(c.offices.census).length) return;
        const setters = {fireTenders:setFireTenders, cooks:setCooks, farmers:setFarmers, laborers:setLaborers};
        for (const key of [...preferences,...officeKeys]) {
            const goal = c.offices.census[key];
            if (!goal) continue;
            const available = Math.max(0,occupiedWorkers().availableWorkers-1);
            const current = c.offices[key] ?? c[key];
            const next = Math.min(goal,workerLimit(),current+available);
            if (next <= current) {
                if (current >= goal) delete c.offices.census[key];
                continue;
            }
            const restored = setters[key] ? setters[key](next) : configure(key,next);
            if (restored && next < goal) c.offices.census[key] = goal;
        }
    }

    const hutBatchLimit = 5;
    const copperStorageIds = ["copperFoodVessels", "copperWaterVessels"];
    const containerCapacity = {foodBaskets: 40, foodJars: 80, copperFoodVessels: 120, "water-storage": 20, jars: 40, copperWaterVessels: 60};
    const improvementDefinitions = {
        crafting: {effect: "Basic crafted buyables", resource: "craft", name: "Crafting", description: "Unlock basic Crafting buyables, including Thatched huts and Woven baskets.", costs: {craft: 10}},
        clay: {effect: "Clay buyables", resource: "craft", name: "Clay", description: "Unlock more advanced buyables made of Clay.  This enables Earthenware jars, Brick huts, as well as new cooking-vessel and pipes.", costs: {craft: 20, fire: 20}},
        copper: {effect: "Copper buyables", resource: "craft", name: "Copper working", description: "Unlock copper granaries, cisterns and pipes, plus axe, knife and sickle stacks.", costs: {craft: 30, fire: 30}},
        roofs: {effect: "+5 housing per new hut", resource: "shelter", name: "Thatched huts", description: "+5 housing for each newly built thatched hut.", costs: {craft: 1}},
        bricks: {effect: "+6 housing per new hut", resource: "shelter", name: "Brick huts", description: "+6 housing for each newly built brick hut.", costs: {craft: 2, fire: 2}},
        clayPots: {effect: "Cooking fuel −25%", resource: "fire", name: "Clay cooking pots", description: "Cooking consumes 25% less Fire. These vessels are separate from Water-storage jars.", costs: {craft: 2, fire: 2}},
        masonry: {effect: "Masonry buyables", resource: "craft", name: "Masonry", description: "Learn Copper working first. Unlock the Domus.", costs: {craft: 40}},
        longhouse: {effect: "+8 housing", resource: "shelter", name: "Longhouse", description: "Adds 8 housing.", costs: {craft: 4, organization: 1}},
        roundhouse: {effect: "+10 housing", resource: "shelter", name: "Roundhouse", description: "Adds 10 housing.", costs: {craft: 6, organization: 2}},
        domus: {effect: "+12 housing", resource: "shelter", name: "Domus", description: "Adds 12 housing.", costs: {craft: 8, organization: 3}},
        copperPots: {effect: "Cooking quality bonus +25% · fuel −25%", resource: "fire", name: "Copper pots", description: "New copper vessels reduce fuel use by 25% and increase the Cooking quality bonus by 25%.", costs: {craft: 3, fire: 3}},
        copperAxes: {effect: "Construction speed ×2", resource: "shelter", name: "Copper axes", description: "Double construction speed for Huts and Houses.", costs: {craft: 3, fire: 3}},
        sickles: {effect: "Shorter Harvest", resource: "food", name: "Copper sickles", description: "The first sickle cuts Harvest time by 25%. Further sickles approach a 50% reduction without changing Grain yield.", costs: {craft: 3, fire: 3}},
        pipes: {effect: "Spring flow +5 Water/min", resource: "water", name: "Clay pipes", description: "Add 5 Water/min to spring flow per pipe. Pay Fire once, without ongoing fuel use.", costs: {craft: 2, fire: 2}},
        copperPipes: {effect: "Spring flow +10 Water/min", resource: "water", name: "Copper pipes", description: "Add 10 Water/min to spring flow per pipe; clay pipes keep their bonus.", costs: {craft: 3, fire: 3}},
        lashings: {effect: "Hut work scaling 1.35× → 1.25×", resource: "shelter", name: "Cord lashings", description: "Hut construction work scales by 1.25 per hut instead of 1.35.", costs: {craft: 1}},
        digging: {effect: "Gather yield +50%", resource: "food", name: "Digging sticks", description: "Gathering returns 50% more Food with the same crew and duration.", costs: {craft: 0}},
        butchery: {effect: "Hunt yield +50%", resource: "food", name: "Copper knives", description: "Hunting returns 50% more Food with the same crew and duration.", costs: {craft: 3, fire: 3}},
        foodBaskets: {effect: "+40 Food storage per basket", resource: "food", name: "Woven food baskets", description: "+40 Food storage per basket.", costs: {}},
        foodJars: {effect: "+80 Food storage per jar", resource: "food", name: "Earthenware food jars", description: "+80 Food storage per jar; earlier baskets keep their capacity.", costs: {craft: 2, fire: 2}},
        copperFoodVessels: {effect: "+" + containerCapacity.copperFoodVessels + " Food storage per vessel", resource: "food", name: "Copper granaries", description: "Each granary adds " + containerCapacity.copperFoodVessels + " base Food storage before Bronze working.", costs: {craft: 3, fire: 3}},
        buckets: {effect: "Carrying capacity ×2 per worker", resource: "water", name: "Carrying yokes", description: "Double each worker’s Water load, including container bonuses. Trip duration is unchanged.", costs: {craft: 1}},
        hutForeman: {effect: "Hut repeats: 5", resource: "shelter", name: "Hut foreman", description: "Queue up to 5 hut repeats, one at a time. Each successful start uses one repeat. Queued orders reserve one foreman; each Hut still needs a worker and its full Work cost.", costs: {food: 18, craft: 1}},
        gravity: {effect: "Automatic spring flow", resource: "water", name: "Gravity-fed spring", description: "Continuous reservoir refill without workers. Buy this spring before building fired-clay or copper pipes.", costs: {craft: 2}},
        sluice: {effect: "Unlock auto-irrigation", resource: "water", name: "Automatic sluice", description: "Spend 20 surplus Water once per crop during Growing.", costs: {money: 8, craft: 3}},
        waterReserves: {effect: "Water shortage grace 20s", resource: "water", name: "Emergency cistern", description: "Double Water shortage grace and subsequent loss intervals: 20 seconds before the first loss.", costs: {water: 100, craft: 2, organization: 1}},
        rationing: {effect: "Food shortage grace 20s", resource: "food", name: "Emergency rations", description: "Double Food shortage grace and subsequent loss intervals: 20 seconds before the first loss.", costs: {food: 20, craft: 2}},
        hunting: {effect: "Hunt speed ×1.1 · crew ÷1.2 per level", resource: "food", name: "Wooden spears", description: "Each level makes new hunts 1.1 times faster and divides the bigger-game crew by 1.2. Round up to whole workers, minimum one. Yield is unchanged.", costs: {craft: 0}},
        overseer: {effect: "Food repeats: 5 per route", resource: "food", name: "Expedition overseer", description: "Queue up to 5 repeats per Food route, one job at a time. Each successful start uses one repeat. Queues reserve one shared Overseer, plus every running job's full crew.", costs: {food: 25, craft: 1, organization: 1}},
        farming: {effect: "Unlock Farming", resource: "food", name: "Cultivated fields", description: "Seed plots with Food. Farmers speed up Planting and Harvest. Growing always takes 25s.", costs: {food: 45, water: 25, craft: 3, organization: 2}},
        cropTending: {effect: "+10% Grain per Farmer during Growing", resource: "food", name: "Crop tending", description: "Each Farmer tending the crop for all 25 seconds of Growing adds 10% to the harvest. Partial time gives partial credit.", costs: {food: 75, craft: 5}},
        autonomousFood: {effect: "Food crews: 0 workers", resource: "food", name: "Autonomous food production", description: "All Food crews become worker-free. Repeat orders keep production running.", costs: {money: 120, freeTime: 10, craft: 12, education: 8}},
        jars: {effect: "+40 water storage per jar · first adds +40 carrying capacity", resource: "water", name: "Earthenware water jars", description: "Each jar adds +40 Water storage.", costs: {craft: 2, fire: 2}},
        copperWaterVessels: {effect: "+" + containerCapacity.copperWaterVessels + " Water storage per vessel", resource: "water", name: "Copper cisterns", description: "Each cistern adds " + containerCapacity.copperWaterVessels + " base Water storage before Bronze working. The first also adds " + containerCapacity.copperWaterVessels + " to each worker’s manual collection.", costs: {craft: 3, fire: 3}},
        rootCellars: {effect: "+5 Food storage per hut", resource: "food", name: "Root cellars", description: "Each completed hut adds 5 Food storage before seasonal bonuses.", costs: {craft: 2}},
        hearth: {effect: "+1 Fire storage per hut", resource: "fire", name: "Shared hearths", description: "Each completed hut stores 2 Fire instead of 1.", costs: {fire: 3}},
        wattleDaub: {effect: "Base hut work −20%", resource: "shelter", name: "Wattle and daub", description: "Reduce base hut work from 16 to 12.8 before per-hut scaling. Existing paid construction keeps its quoted work.", costs: {craft: 1}},
        dryStone: {effect: "Keep 1 hut per 2 Organization", resource: "shelter", name: "Dry stone walls", description: "Keep 1 built hut per 2 current Organization, rounded down, on Craft and Organization resets. Count Organization gained by this reset. Adds to retention supplies.", costs: {craft: 2}},
        joinery: {effect: "Keep 1 House per 2 Organization", resource: "shelter", name: "Timber frames", description: "Keep a completed House per 2 current Organization, rounded down, on Craft and Organization resets. Count Organization gained by this reset. Adds to retention supplies.", costs: {craft: 3, organization: 1}},
        dancingFirelight: {effect: "Growth +25% × √Fire", resource: "fire", name: "Dancing firelight", description: "Growth is multiplied by 1 + 0.25 × √Fire up to safe capacity. Updates as Fire rises or falls; consumes no extra fuel. Stacks with Chimneys, Abundance and Festivals; supplies and housing still limit growth.", costs: {fire: 1}},
        chimneys: {effect: "Growth +20% × √huts", resource: "shelter", name: "Chimneys", description: "Vent hearth smoke outside. Growth is multiplied by 1 + 0.2 × √completed huts. Stacks with Abundance and Festivals; supplies and housing still limit growth. Unlocks with Fire.", costs: {craft: 3, fire: 1}},
        bellows: {effect: "Fire per tender +50% per level", resource: "fire", name: "Leather bellows", description: "Feed the flames with a steady draft.", costs: {craft: 1}},
        workSongs: {effect: "Work speed +25%", resource: "shelter", name: "Work songs", description: "Each Laborer contributes 25% more Work per second to any buyable.", costs: {organization: 2}},
        laborerCrews: {effect: "Assign Laborers to buyables", resource: "shelter", name: "Laborers", description: "Assign up to five Laborers to any buyable. Council raises this limit. An unstaffed job takes one free worker. Laborers stay assigned between jobs. Set zero to release them and pause this job.", costs: {organization: 1}},
        workQueue: {effect: "5 base construction slots", resource: "shelter", name: "Work queue", description: "Queue five unpaid buyables plus five per Architect or Civil servant. The first eligible job starts and pays its cost.", costs: {organization: 3}},
        constructionTools: {effect: "Construction speed 2×", resource: "shelter", name: "Construction tools", description: "Double construction speed for Huts and Houses.", costs: {craft: 3}},
    };
    // Each product has its own purchase. The material determines its research and scaling.
    const productUpgrades = [
        {id: "fireFoodJars", clay: true, product: "foodJars", label: "food jars", effect: "Food storage", craft: 2, fire: 3},
        {id: "fireWaterJars", clay: true, product: "jars", label: "water jars", effect: "Water storage", craft: 2, fire: 3},
        {id: "fireClayPipes", clay: true, product: "pipes", label: "pipes", effect: "Pipe flow", craft: 1, fire: 2},
        {id: "bronzeGranaries", clay: false, product: "copperFoodVessels", label: "granaries", effect: "Food storage", craft: 8, fire: 10},
        {id: "bronzeCisterns", clay: false, product: "copperWaterVessels", label: "cisterns", effect: "Water storage", craft: 8, fire: 10},
        {id: "bronzePipes", clay: false, product: "copperPipes", label: "pipes", effect: "Pipe flow", craft: 9, fire: 10},
    ];
    const upgradeForProduct = Object.fromEntries(productUpgrades.map(item => [item.product, item]));
    for (const {id, clay, product, label, effect, craft, fire} of productUpgrades) {
        const name = (clay ? "Kiln-fired " : "Bronze ") + label;
        const description = clay
            ? "High-temperature firing adds 5% per point of Fire capacity. Glazing doubles this bonus."
            : "Bronze working adds 20% × √(metal XP this Tier 4 reset ÷ 5). Heat Treatment doubles this bonus.";
        improvementDefinitions[id] = {name, resource: "fire", product, effect, clay, costs: {craft, fire},
            research: clay ? "kilns" : "alloying", description: "Improves " + improvementDefinitions[product].name + " only. " + description};
    }
    // Science teaches a technique once. Existing equipment supplies the levels.
    const techniques = {};
    function technique(id, research, resource, name, craft, fire, description, formula, current, material) {
        const costs = fire ? {craft, fire} : {craft};
        techniques[id] = {name, research, resource, costs, description, formula, current, material};
        improvementDefinitions[id] = techniques[id];
    }
    const rounded = value => Number(value.toFixed(2));
    const percent = fraction => rounded(100 * fraction) + "%";
    const multiplier = factor => "×" + rounded(factor);
    const charcoal = (capacity, fill) => 0.1 * Math.sqrt(capacity) * (1 - fill);
    const threshold = () => 30 + 0.4 * Math.max(0, fireCapacity() - 30);
    const mortarBonus = () => 0.15 * Math.sqrt(player().shelter.homes + houseCount(player().civ.equipment));
    const monumentBonus = () => 0.025 * Math.sqrt(player().civ.school.science.progress.construction);
    const fittingsBonus = () => 0.3 * Math.sqrt(equipmentLevel("pipes") + 2 * equipmentLevel("copperPipes"));
    const moldScale = () => 1.15 + 0.2 / (1 + Math.sqrt(metalExperience() / 100));
    const equipmentScale = () => owns("molds") ? moldScale() : 1.35;
    const bronzeTool = id => (id === "copperAxes" ? 0.5 : 0.25) * Math.sqrt(equipmentLevel(id));
    const ironTool = id => 1 + 0.1 * equipmentLevel(id) ** 1.25;
    const bellowsBonus = () => 0.5 + 0.05 * Math.sqrt(fireCapacity());
    technique("pits", "charcoal", "fire", "Charcoal burning", 4, 5,
        "Boosts tenders as the hearth cools.", "+0.1 × √capacity × empty fraction.",
        () => "+" + rounded(charcoal(fireCapacity(), Math.min(1, player().civ.fire / fireCapacity()))) + " Fire/min each");
    technique("insulation", "refractory", "fire", "Firebrick lining", 12, 20,
        "Delays accelerated burnout.", "30 + 40% of capacity above 30.", () => rounded(threshold()) + " Fire", "firebricks");
    technique("foundations", "mortar", "shelter", "Mortared foundations", 4, 0,
        "Speeds all construction.", "+15% × √(Huts + Houses).", () => percent(mortarBonus()));
    technique("storeys", "walls", "shelter", "Upper storeys", 6, 0,
        "Adds Shelter per House.", "2 × √(Houses built this Tier 4 reset ÷ 10), rounded down.", () => "+" + storeys(player()));
    technique("courtyards", "arches", "shelter", "Vaulted ceilings", 10, 10,
        "Strengthens upper storeys.", "×1.25 / 1.5 / 2 by House tier.",
        () => houseIds.map(id => "+" + houseBonus(player(), id, true)).join(" / "));
    technique("districts", "surveying", "shelter", "Urban planning", 16, 15,
        "Increases building Shelter.", "+4% × √Organization.", () => percent(urbanBonus(amount("organization"))));
    technique("monument", "monuments", "freeTime", "Monuments", 30, 25,
        "Increases Time production.", "+2.5% × √builds this Tier 4 reset.", () => percent(monumentBonus()));
    technique("pastures", "husbandry", "food", "Grazing lands", 3, 0,
        "Expands herd capacity.", "+25% × √seeded plots.", () => percent(grazingBonus(player().civ)));
    technique("mills", "milling", "food", "Grinding stones", 4, 0,
        "Mills Grain into Flour.", "Shares 1 Food/s per Cook.", () => processingRate("mills"));
    technique("ovens", "baking", "food", "Bread ovens", 6, 5,
        "Bakes Flour into Flatbread.", "Shares 1 Food/s per Cook. Costs 1 Fire per 100.", () => processingRate("ovens"));
    technique("vats", "fermentation", "food", "Fermentation", 8, 5,
        "Grain → Beer, Berries → Wine. Baking also enables Flatbread → Leavened bread.", "Shares 1 Food/s per Cook. Costs 1 Water per 10.", () => processingRate("vats"));
    technique("fittings", "smelting", "water", "Copper fittings", 5, 0,
        "Boosts base spring flow.", "+30% × √(clay pipes + 2 × copper pipes).", () => percent(fittingsBonus()), "refined");
    technique("molds", "casting", "shelter", "Reusable molds", 6, 0,
        "Reduces Work scaling per copy.", "1.15 + 0.2 ÷ (1 + √(metal XP ÷ 100)).", () => multiplier(moldScale()), "castMetal");
    technique("bronzeAxes", "alloying", "shelter", "Bronze axes", 7, 0,
        "Adds effective Copper axe levels.", "+0.5 × √axes.", () => "+" + rounded(bronzeTool("copperAxes")), "bronze");
    technique("bronzeKnives", "alloying", "food", "Bronze knives", 7, 0,
        "Increases Meat per animal.", "+25% × √butchery levels.", () => percent(bronzeTool("butchery")), "bronze");
    technique("bronzeSickles", "alloying", "food", "Bronze sickles", 7, 0,
        "Speeds harvesting.", "+25% × √sickles.", () => percent(bronzeTool("sickles")), "bronze");
    technique("bronzeBellows", "annealing", "fire", "Reinforced bellows", 9, 0,
        "Improves each Bellows.", "+50% + 5% × √Fire capacity.", () => percent(bellowsBonus()), "annealed");
    for (const [id, resource, label, tool, target] of [
        ["ironAxes", "shelter", "axes", "copperAxes", "construction"],
        ["ironSickles", "food", "sickles", "sickles", "harvesting"],
        ["ironBellows", "fire", "bellows", "bellows", "tender output"],
    ]) {
        technique(id, "ironworking", resource, "Iron " + label, 12, 0,
            "Improves " + target + ".", "+10% × " + label + "^1.25.", () => percent(ironTool(tool) - 1), "iron");
    }
    const metalWeights = {iron: 12, annealed: 8, bronze: 5, castMetal: 3, refined: 2, copper: 1};
    const metalGrades = Object.keys(metalWeights);
    const scienceMaterials = [
        ["refined", "smelting", "Refined Copper", 40, 20],
        ["castMetal", "casting", "Cast metal", 50, 25],
        ["bronze", "alloying", "Bronze", 75, 30],
        ["firebricks", "refractory", "Firebricks", 100, 30],
        ["annealed", "annealing", "Tempered bronze", 125, 40],
        ["iron", "ironworking", "Iron", 150, 60],
    ].map(([id, research, name, craft, fire]) => {
        const effects = Object.values(techniques).filter(item => item.material === id).map(item => item.name);
        const weight = metalWeights[id];
        const effect = (id === "bronze" ? "Bronze tools · Bronze working" : effects.join(" · ")) + (weight ? " · " + weight + " metal XP per Copper build" : "");
        improvementDefinitions[id] = {research, name, effect, resource: "craft", costs: {craft, fire}, description: "Unlock " + effect};
        return {id, research, items: []};
    });
    const houseCount = equipment => houseIds.reduce((sum, id) => sum + equipment[id], 0);
    const storeys = data => Math.floor(2 * Math.sqrt(data.civ.school.science.progress.houses / 10));
    const vaults = {longhouse: 1.25, roundhouse: 1.5, domus: 2};
    function houseBonus(data, id, vaulted = data.civ.improvements.courtyards) {
        return data.civ.improvements.storeys ? Math.floor(storeys(data) * (vaulted ? vaults[id] : 1)) : 0;
    }
    const urbanBonus = organization => 0.04 * Math.sqrt(Number(organization));
    const equipmentIds = ["roofs", "hunting", "water-storage", "digging", "jars", "bricks", "clayPots", "pipes", "copperPipes", "copperAxes", "butchery", "copperPots", "sickles", "foodBaskets", "foodJars", "bellows", ...copperStorageIds, ...houseIds];
    const equipmentLevel = id => player().civ.equipment[id];
    const equipmentStacks = [
        {name: "Houses", tiers: houseIds},
        {name: "Food storage", tiers: ["foodBaskets", "foodJars", "copperFoodVessels"]},
        {name: "Water containers", tiers: ["water-storage", "jars", "copperWaterVessels"]},
        {name: "Cooking vessels", tiers: ["clayPots", "copperPots"]},
        {name: "Hunting tools", tiers: ["hunting", "butchery"]},
        {name: improvementDefinitions.bellows.name, tiers: ["bellows"]},
        {name: "Harvesting tools", tiers: ["digging", "sickles"]},
        {name: "Pipes", tiers: ["pipes", "copperPipes"]},
        {name: improvementDefinitions.copperAxes.name, tiers: ["copperAxes"]},
    ];
    const owns = id => equipmentIds.includes(id) ? equipmentLevel(id) > 0 : player().civ.improvements[id];
    // Every copy uses its material price, including the first tier in a family.
    const materialDefinitions = [
        {id: "crafting", craftPerCopy: 1, items: ["longhouse", "roofs", "hunting", "water-storage", "digging", "foodBaskets", "bellows"]},
        {id: "clay", craftPerCopy: 2, items: ["jars", "bricks", "clayPots", "pipes", "foodJars"]},
        {id: "copper", craftPerCopy: 3, items: ["roundhouse", "copperAxes", "butchery", "copperPots", "sickles", "copperPipes", ...copperStorageIds]},
        {id: "masonry", craftPerCopy: 4, items: ["domus"]},
        ...scienceMaterials,
    ];
    const materialFor = id => materialDefinitions.find(row => row.items.includes(id));
    const materialItem = id => materialFor(id) || materialDefinitions.some(row => row.id === id);
    // Roof and brick counts are completed huts of that tier, not improvements
    // applied to every hut. Learning a material never changes completed housing.
    function buildingHousing(homes, equipment, data = player(), organization = data.organization?.points) {
        const huts = 4 * homes + equipment.roofs + 2 * equipment.bricks;
        const places = houseIds.reduce((sum, id) => sum + (houses[id] + houseBonus(data, id)) * (equipment[id] || 0), huts);
        return Math.floor(places * (1 + (data.civ.improvements.districts ? urbanBonus(organization) : 0)));
    }
    const housingCapacity = (homes, equipment, data = player(), organization) => Math.floor(
        (startingSettlement.shelter + buildingHousing(homes, equipment, data, organization) *
            (chosen("earth",data.empire) ? 10 : 1) * [1,3,10][age("shelter",data.empire)]) *
        mathFactor("housing", data) * mathFactor("engineeringHousing", data) + 1e-9);
    const basicHuts = (homes, equipment) => homes - equipment.roofs - equipment.bricks;
    function updateHousing() { player().shelter.points = new Decimal(housingCapacity(player().shelter.homes, player().civ.equipment)); }
    const foodPerPerson = 1.25;
    function harvestTimeFactor(level) {
        return 0.5 + 0.5 / (level + 1);
    }
    function sickleEffect(level) {
        const percent = n => Math.round((1 - harvestTimeFactor(n)) * 1000) / 10 + "%";
        if (!level) return "Harvest time −" + percent(1);
        return "Harvest time −" + percent(level) + (level < equipmentCap() ? " → −" + percent(level + 1) : "");
    }
    const personUpkeep = () => 1 / (1 + amount("organization") * 0.06 + amount("culture") * 0.04);
    const vesselDiscount = () => Math.pow(0.75, equipmentLevel("clayPots") + equipmentLevel("copperPots"));
    const cookingBonusFactor = () => 1 + 0.25 * equipmentLevel("copperPots");
    const buyableNames = {
        longhouse: "Longhouses", roundhouse: "Roundhouses", domus: "Domus",
        "gather-tools": "Explore farther afield", "hunt-tools": "Hunt bigger game", "shelter-home": "Huts",
        ...Object.fromEntries(equipmentIds.filter(id => !["roofs", "bricks"].includes(id)).map(id => [id, id === "water-storage" ? "Tightly woven baskets" : improvementDefinitions[id].name])),
    };
    // Keep stable equipment IDs for costs, queues, research and saves.
    const toolLabels = {copperAxes: "Axes", sickles: "Sickles", bellows: "Bellows"};
    function buyableName(id) {
        const tool = toolLabels[id];
        if (tool && owns("iron" + tool)) return improvementDefinitions["iron" + tool].name;
        if (tool && owns("bronze" + tool)) return improvementDefinitions["bronze" + tool].name;
        if (id === "butchery" && owns("bronzeKnives")) return "Bronze knives";
        const upgrade = upgradeForProduct[id];
        if (upgrade && owns(upgrade.id)) {
            const item = improvementDefinitions[upgrade.id];
            if (item.clay && discovered("glazing")) return "Glazed " + upgrade.label;
            if (!item.clay && discovered("annealing")) return "Tempered bronze " + upgrade.label;
            return item.name;
        }
        return buyableNames[id] || improvementDefinitions[id]?.name;
    }
    // This progression table owns unlock gates and specific retention.
    const organizationRewards = [
        {id: "hut-building", requirement: 1, name: "Build huts", upgrades: ["wattleDaub", "dryStone", "rootCellars"], retains: "", reward: "Build basic huts. Unlock Root cellars (2 Craft, +5 Food storage per hut), Wattle and daub (1 Craft): base hut work −20%; Dry stone walls (2 Craft): keep 1 hut per 2 Organization; Crafting unlocks material improvements."},
        {id: "hunting", requirement: 2, name: "Hunting", upgrades: [], retains: "", reward: "Unlock Hunt, Explore farther afield and Hunt bigger game. Each new route level requires 2 + its current level in held Organization, without spending it."},
        {id: "reservoir-records", requirement: 3, name: "Fire", upgrades: ["hearth", "dancingFirelight", "chimneys"], retains: "", reward: "Assign 0–5 Fire tenders and 0–5 Cooks from shared workers. Fueled Cooking strengthens ingredient and processing bonuses. Gathering and hunting yields stay unchanged. Unlock Shared hearths (3 Fire, +1 Fire storage per hut) and Chimneys (3 Craft + 1 Fire, growth +20% × √huts), and Dancing firelight (1 Fire, growth +25% × √current Fire)."},
        {id: "overseers", requirement: 4, name: "Overseers", upgrades: [], benefits: ["preparedMaterials", "workRosters"], retains: "", reward: "Queue Food expeditions and huts. Automatically gain Prepared materials (automatic hut work −25%) and Work rosters (assign more overseers)."},
        {id: "storehouse-records", requirement: 5, name: "Gravity-fed spring", upgrades: ["gravity", "waterReserves"], retains: "", reward: "Unlock Gravity-fed spring and Emergency cistern."},
        {id: "well-records", requirement: 6, name: "Farming", upgrades: ["farming", "cropTending"], retains: "", reward: "Unlock Cultivated fields and Crop tending. Equipment levels reset on prestige unless protected by active retention supplies."},
        {id: "gathering-records", requirement: 7, name: "Abundance", upgrades: [], benefits: ["abundance"], retains: "gather-tools", reward: "Surplus Food, Water and spare housing automatically accelerate growth, up to 4×. Keep exploration levels."},
        {id: "hunting-records", requirement: 8, name: "Communal labor", upgrades: ["joinery", "rationing", "workSongs", "laborerCrews", "workQueue"], retains: "hunt-tools", reward: "Unlock Houses, Timber frames, Laborers, Work songs, Work queue and Emergency rations. Keep bigger-game levels."},
        {id: "irrigation", requirement: 9, name: "Village leadership", upgrades: [], retains: "", reward: "Reveal Council staffing. Each 5 held Organization permits one Council worker. Zero gives 1× worker limits; one gives 1.5×, two gives 2×, then 3×, 4× and so on."},
        {id: "settlement-orders", requirement: 10, name: "Money and Time", upgrades: ["autonomousFood"], retains: "", reward: "Unlock Money and Time."},
        {id: "farming-irrigation", requirement: 15, name: "Irrigation", upgrades: ["sluice"], retains: "", reward: "Irrigate growing crops and unlock the Automatic sluice."},
        {id: "schools", requirement: 20, name: "School", upgrades: [], retains: "", reward: "Found one School. Convert Study into Mathematical, Written or Scientific Knowledge."},
        {id: "administration", requirement: 25, name: "Public administration", upgrades: [], retains: "", reward: "Unlock Administrative upgrades in Money."},
        {id: "quartermasters", requirement: 30, name: "Trade administration", upgrades: [], retains: "", reward: "Each Quartermaster adds five Caravan office repeats."},
        {id: "registrars", requirement: 40, name: "Academic administration", upgrades: [], retains: "", reward: "Each Registrar queues five semesters."},
        {id: "architects", requirement: 50, name: "Public works", upgrades: [], retains: "", reward: "Commission multiple buyables. Each Architect adds five construction slots."},
        {id: "servants", requirement: 60, name: "Civil service", upgrades: [], retains: "", reward: "Each Civil servant supports every unlocked queue."},
        {id: "orders", requirement: 80, name: "Standing orders", upgrades: [], retains: "", reward: "Maintain stock, construction, trade and classes with staffed orders."},
        {id: "statecraft", requirement: 100, name: "Statecraft", upgrades: [], retains: "", reward: "Permanently unlock Authority and Laws."},
    ];
    const milestoneIds = Object.fromEntries(organizationRewards.map(item => [item.requirement, item.id]));
    function resourceMilestoneAvailable(resource, requirement, data = player(), held = data[resource].points.toNumber()) {
        if (resource === "organization" && requirement === 100 && data.empire?.authority) return true;
        return held >= requirement || (resource === "organization" && data.civ.school.writing.kept[milestoneIds[requirement]] === true);
    }
    function milestoneBenefitAvailable(id, data = player()) {
        return organizationRewards.some(reward => reward.benefits?.includes(id) && resourceMilestoneAvailable("organization", reward.requirement, data));
    }
    function organizationMilestones(held = amount("organization")) {
        return organizationRewards.map(reward => ({...reward, retained: player().civ.school.writing.kept[reward.id], earned: resourceMilestoneAvailable("organization", reward.requirement, player(), held)}));
    }
    function amountTotal(id) { return player()[id].total.toNumber(); }
    // Layer flags track action access; retained progress keeps a locked node visible.
    function syncResourceAccess(data) {
        if (data.tab === "energy" && !resourceVisible("energy", data)) data.tab = "food";
        for (const id of ["money", "freeTime"]) {
            data[id].unlocked = resourceAvailable(id, data);
            if (data.tab === id && !resourceVisible(id, data)) data.tab = "food";
        }
        if (Object.hasOwn(schools, data.tab) && !resourceVisible(data.tab, data)) {
            data.tab = data.civ.school.founded ? "school" : "food";
        }
    }
    function retention(buyable, held = amount("organization")) {
        return organizationRewards.some(reward => reward.retains === buyable && resourceMilestoneAvailable("organization", reward.requirement, player(), held));
    }
    function featureAvailable(id) {
        if (id === "hunting") return resourceMilestoneAvailable("organization", 2);
        if (id === "buyables") return owns("crafting");
        if (id === "huts") return resourceMilestoneAvailable("organization", 1);
        return !!player().civ.features[id];
    }
    function foodOrdersAvailable() { return milestoneBenefitAvailable("workRosters"); }
    function hutOrdersAvailable() { return milestoneBenefitAvailable("workRosters"); }
    function councilAvailable(data = player()) { return resourceMilestoneAvailable("organization", 9, data); }
    // One worker earns a useful bonus; zero leaves the normal baseline intact.
    const workerMultiplier = workers => workers === 1 ? 1.5 : Math.max(1, workers);
    function councilWorkerCap(data = player()) {
        return Math.floor(data.organization.points.toNumber() / 5);
    }
    function workerLimit(baseMaximum = 5, data = player(), scale = data.civ.councilScale) {
        return Math.floor(baseMaximum * workerMultiplier(councilAvailable(data) && scale <= councilWorkerCap(data) ? scale : 0));
    }
    function councilScaleProblem(scale) {
        if (!Number.isSafeInteger(scale) || scale < 0 || scale > councilWorkerCap()) return "Council allows one worker per 5 held Organization (maximum " + councilWorkerCap() + ").";
        if (!councilAvailable()) return "Council of Elders requires nine held Organization.";
        if (scale > player().civ.councilScale + occupiedWorkers().availableWorkers) {
            return "Council needs more free workers. Release other assignments or wait for a crew.";
        }
        return "";
    }
    function setCouncilScale(scale) {
        if (councilScaleProblem(scale)) return false;
        player().civ.councilScale = scale;
        trimStaffing(player());
        return true;
    }
    function repeatCap(kind) { return 5 * (milestoneBenefitAvailable("workRosters") ? Math.min(player().civ.overseers[kind], workerLimit()) + player().civ.offices.servants : 1); }
    function upgradeRequirement(id) {
        if (materialItem(id)) return 0;
        if (["overseer", "hutForeman"].includes(id)) return 7;
        if (id === "buckets") return 0;
        const milestone = organizationRewards.find(reward => reward.upgrades.includes(id));
        return milestone ? milestone.requirement : Infinity;
    }
    function buyableLevel(id) {
        if (equipmentIds.includes(id)) return equipmentLevel(id);
        if (id === "shelter-home") return player().shelter.homes;
        return player().food.routes[id.split("-")[0]];
    }
    function setBuyableLevel(id, level) {
        if (equipmentIds.includes(id)) { player().civ.equipment[id] = level; return; }
        if (id === "shelter-home") player().shelter.homes = level;
        else player().food.routes[id.split("-")[0]] = level;
    }
    function buyableRetentionText(resource) {
        if (player().civ.trade.active.retention > 0) return "Keep up to " + player().civ.trade.active.retention + " copies of each buyable tier and route on Craft/Organization prestige; adds to Dry stone walls and Timber frames; milestones can keep more.";
        if (scrollSubjects(player().civ.school.writing.equipped).some(item => item.material)) {
            return "Equipped writing protects additional completed levels by edition. See prestige preview.";
        }
        const listed = projects(resource).filter(project => project.available !== false || buyableLevel(project.id) > 0).map(project => project.id);
        const kept = listed.filter(id => retention(id)).map(buyableName);
        const resets = listed.filter(id => !retention(id)).map(buyableName);
        return (kept.length ? "Keep: " + kept.join(", ") + ". " : "") +
            (resets.length ? "Reset on prestige: " + resets.join(", ") + "." : "");
    }
    function emptyAction() {
        return {remaining: 0, duration: 0, workers: 0, reward: 0, jobs: 0, completed: 0, repeat: 0};
    }
    function defaults() {
        return {offices: emptyOrders(), school: {founded: false, study: 0, classrooms: {}, ...Object.fromEntries(subjectIds.map(id => [id, emptySubject(id)]))},
            trade: {merchants: 1, caravan: emptyCaravan(), pending: emptySupplies(), active: emptySupplies(), unlocks: {retention: false, slots: false, speed: false, depot: false}, upgrades: emptyTradeUpgrades(), repeat: 0, runs: 0},
            festival: {bonus: 1, elapsed: 0, earned: 0, challenge: "", started: Object.fromEntries(festivalTargets.map(target => [target.id, false])), levels: Object.fromEntries(festivalTargets.map(target => [target.id, 0])), runs: 0}, councilScale: 0, equipment: Object.fromEntries(equipmentIds.map(id => [id, 0])), fire: 0, fireTenders: 0, cooks: 0, growth: 0, tickRemainder: 0, project: "", projectTier: "", projectRequiredWork: 0, projectWork: 0, laborers: 1, projectJobs: 1, projectQueue: [], queueHeadPaused: false, hutRepeat: 0,
            features: {huts: false, hunting: false, buyables: false},
            waterWorkers: 1, overseers: {food: 1, huts: 1}, routeLevels: {gather: null, hunt: null},
            harvests: 0, ranch: emptyRanch(), fermentationTarget: "beer", pausedStages: {smoke:false, mills:false, ovens:false, vats:false},
            ingredients: {produce: 1, meat: 0, grain: 0}, fireExposure: 0, farmers: 0, field: emptyField(),
            preparedHut: false, priority: "balanced", autoIrrigate: false, shortage: {elapsed: 0, losses: 0},
            improvements: Object.fromEntries(Object.keys(improvementDefinitions).filter(id => !equipmentIds.includes(id)).map(id => [id, false])),
            actions: Object.fromEntries(Object.keys(actionBase).map(id => [id, emptyAction()])),
            message: "Send a Food expedition and collect Water. Busy workers return when their action finishes."};
    }
    // One canonical owner for currency, run effects, deadlines and trip contracts.
    const festivalTargets = [
        ["spring", "Spring", null, "", 1, ""],
        ["summer", "Summer", null, "spring", 1, ""],
        ["autumn", "Autumn", null, "summer", 1, ""],
        ["winter", "Winter", null, "autumn", 1, ""],
        ["year", "Year", 365 * 86400, "winter", 1, "1 year (365 days)"],
        ["month", "Month", 30 * 86400, "year", 12, "1 month (30 days)"],
        ["week", "Week", 7 * 86400, "month", 4, "1 week (7 days)"],
        ["day", "Day", 86400, "week", 7, "1 day (24 hours)"],
        ["hour", "Hour", 3600, "day", 24, "1 hour"],
        ["minute", "Minute", 60, "hour", 60, "1 minute"],
        ["second", "Second", 1, "minute", 60, "1 second"],
    ].map(([id, name, deadline, predecessor, maxLevels, deadlineLabel]) => ({id, name, deadline, predecessor, maxLevels, deadlineLabel}));
    const calendarTargets = festivalTargets.filter(target => target.deadline !== null);
    const calendarLevels = levels => calendarTargets.reduce((sum, target) => sum + levels[target.id], 0);
    const supplyDefinitions = {
        food: {name: "Food supplies", description: "+100 starting Food per active level. Each level also costs 100 Food.", resource: "food", price: 1, max: 5},
        water: {name: "Water supplies", description: "+100 starting Water per active level. Each level also costs 100 Water.", resource: "water", price: 1, max: 5},
        retention: {name: "Buyable retention", description: "Keep up to one completed copy of each equipment and hut tier and each route per active level on Craft/Organization prestige. Adds to Timber frames; milestones can keep more.", resource: "", price: 1, max: 5},
        slots: {name: "Equipment slots", description: "Each active level adds one copy to every equipment and hut tier.", resource: "", price: 1, max: 5},
        speed: {name: "Worker speed", description: "Each active level gives +25% worker speed for future trips and buyables.", resource: "", price: 1, max: 5},
        depot: {name: "Supply depot", description: "Each active level adds one to every supply cap, including its own. Funding replaces active depots for the next run; selection alone changes no cap.", resource: "", price: 1, max: 5},
    };
    // 309 levels are the largest geometric manifest whose Money price is finite.
    const maximumPaidSupplyLevels = 309;
    const supplyUnlockDefinitions = {
        "supply-depots": {supply: "depot", name: "Supply depots", effect: "Unlock supply depots", description: "Unlock next-run Supply depot supplies. Each active depot adds one to every supply cap, including its own. Selected or pending depots do not change current caps. Survives all prestiges.", cost: 10000},
        "supply-retention": {supply: "retention", name: "Buyable-retention supplies", effect: "Unlock buyable retention supplies", description: "Unlock supplies that keep completed buyables on Craft/Organization prestige. Each active level keeps one copy of each tier and route, added to Timber frames. Milestones can keep more. This unlock survives all prestiges.", cost: 10},
        "supply-slots": {supply: "slots", name: "Equipment-slot supplies", effect: "Unlock buyable-cap supplies", description: "Unlock equipment-slot supplies. Each activated level adds one copy to every buyable tier. This unlock survives all prestiges.", cost: 100},
        "supply-speed": {supply: "speed", name: "Worker-speed supplies", effect: "Unlock work-speed supplies", description: "Unlock worker-speed supplies. Each activated level adds 25% worker speed. This unlock survives all prestiges.", cost: 1000},
    };
    const tradeUpgradeDefinitions = {
        treasury: {name: "Public treasury", administrative: true, effect: "Protect a Money reserve", description: "Set a Money floor for automatic spending.", cost: 5000},
        census: {name: "Census", administrative: true, effect: "Restore staffing after prestige", description: "Restore tenders, cooks, farmers and Laborers as Population returns. Leave one worker free.", cost: 10000},
        "crafting-guild": {name: "Crafting Guild", administrative: true, effect: "Gain 1% of Craft prestige per second", description: "Earn 1% of your current Develop Craft gain every second without resetting. Income stops at twice your current prestige gain. Manual prestige can exceed this cap.", cost: 1500},
        "civic-administration": {name: "Civil administration", administrative: true, effect: "Maximum available Organization per prestige", description: "Gain the maximum available Organization on each prestige.", cost: 500},
        "market-contacts": {name: "Market contacts", effect: "+1 Money / 5 Organization / Merchant", description: "Each five currently held Organization adds 1 to the base 5 Money per Merchant on future departures. Bigger wagons doubles the total. Paid trips keep their quoted reward. Survives all prestiges.", cost: 25},
        "bigger-wagons": {name: "Bigger wagons", effect: "Caravan Food cost and Money ×2", description: "Future departures cost 200 Food per Merchant and return twice the Money. Travel time and staffing stay unchanged. Survives all prestiges.", cost: 50},
        "trade-delegation": {disabled: true, name: "Trade delegation", effect: "+0.5 Money per other Merchant", description: "Every pair of Merchants earns 1 extra Money, with no cap. Five Merchants earn 10 extra Money. Bigger wagons doubles this bonus. Food and travel time stay the same.", cost: 75},
        "mapped-trade-routes": {name: "Mapped trade routes", effect: "24s base travel time", description: "Reduce the base travel time from 30 to 24 seconds before worker speed effects. Paid trips keep their timing.", cost: 250},
        "caravan-office": {name: "Caravan office", effect: "Caravan repeats: 5", description: "Queue five caravans plus five per Quartermaster or Civil servant using the selected Merchants. Each successful automatic departure uses one repeat. Waits for Organization 10, free workers and Food. Zero lets a paid trip finish; Recall cancels it and clears the queue. Survives all prestiges.", cost: 1000},
    };
    function emptyTradeUpgrades() { return Object.fromEntries(Object.keys(tradeUpgradeDefinitions).map(id => [id, false])); }
    function tradeUpgradeView(id) {
        const definition = tradeUpgradeDefinitions[id], owned = player().civ.trade.upgrades[id];
        if (definition.disabled) return {id, ...definition, owned, canBuy: false, effect: "Temporarily disabled",
            description: "Purchases and bonuses are paused. Existing ownership is saved.", costText: ""};
        return {id, ...definition, owned, canBuy: !owned && (!definition.administrative || institution(25)) && resourceAvailable("money") && player().money.points.gte(definition.cost), costText: definition.cost + " Money"};
    }
    function supplyMaximum(id, data = player()) {
        return supplyDefinitions[id].max + data.civ.trade.active.depot;
    }
    function emptySupplies() { return {food: 0, water: 0, retention: 0, slots: 0, speed: 0, depot: 0}; }
    function settlementStart(manifest = player().civ.trade.active) {
        return {...startingSettlement, food: startingSettlement.food + 100 * manifest.food, water: startingSettlement.water + 100 * manifest.water};
    }
    const supplyEffects = {
        food: ["Food", level => "+" + 100 * level],
        water: ["Water", level => "+" + 100 * level],
        retention: ["Keep per buyable", level => String(level)],
        slots: ["Buyable cap", level => "+" + level],
        speed: ["Worker speed", level => (1 + 0.25 * level) + "×"],
        depot: ["Supply caps", level => "+" + level],
    };
    function supplyManifestText(manifest) {
        return Object.keys(supplyDefinitions).filter(id => manifest[id] > 0).map(id => {
            const [label, format] = supplyEffects[id];
            const value = format(manifest[id]);
            return id === "retention" ? "Keep " + value + " of each buyable" : label + " " + value;
        }).join(" · ") || "None";
    }
    function supplyComparison(active, incoming) {
        return Object.keys(supplyDefinitions).filter(id => supplyUnlocked(id) || active[id] || incoming[id]).map(id => {
            const [label, format] = supplyEffects[id];
            return {id, label, current: format(active[id]), next: format(incoming[id])};
        });
    }
    function supplyUnlocked(id) { return ["food", "water"].includes(id) || player().civ.trade.unlocks[id] === true; }
    function supplyUpgradeView(id) {
        const definition = supplyUnlockDefinitions[id], owned = player().civ.trade.unlocks[definition.supply];
        return {id, ...definition, owned, canBuy: !owned && resourceAvailable("money") && player().money.points.gte(definition.cost), costText: definition.cost + " Money"};
    }
    function emptyCaravan() { return {remaining: 0, duration: 0, workers: 0, reward: 0, economics: 0, quality: 1}; }
    const intervalMultiplier = (strength, level) => 1 + 0.1 * (strength - 1) * level;
    function seasonalEffects(strength = player().civ.festival.bonus, levels = player().civ.festival.levels) {
        const {challenge} = player().civ.festival;
        const bonus = strength - 1;
        return {growth: 1 + bonus * (1 + levels.spring), construction: challenge === "spring" ? 0.5 : 1,
            waterProduction: challenge === "summer" ? 0.5 : 1,
            foodProduction: ["autumn", "winter"].includes(challenge) ? 0.5 : 1,
            workSpeed: challenge === "winter" ? 0.5 : 1,
            timeProduction: calendarTargets.reduce((product, target) =>
                product * intervalMultiplier(strength, levels[target.id]), 1),
            waterConsumption: 1 / (1 + 0.1 * bonus * levels.summer),
            foodStorage: 1 + 0.1 * bonus * levels.autumn, foodConsumption: 1 / (1 + 0.1 * bonus * levels.winter)};
    }
    function workerSpeed() { return (1 + 0.25 * player().civ.trade.active.speed) * seasonalEffects().workSpeed * mathFactor("workersSpeed") * mathFactor("applied"); }
    function equipmentCap() { return 3 + player().civ.trade.active.slots + mathValue("slots"); }
    function delegationBonus(upgrades, merchants) {
        return upgrades["trade-delegation"] ? Math.max(0, merchants - 1) / 2 : 0;
    }
    function caravanBaseSeconds(upgrades) {
        return upgrades["mapped-trade-routes"] ? 24 : 30;
    }
    function caravanPayout(base, economics, quality) {
        return Math.round(base * (1000 + economics) * quality) / 1000;
    }
    function caravanView() {
        const p = player(), trade = p.civ.trade, trip = trade.caravan;
        const wagonMultiplier = trade.upgrades["bigger-wagons"] ? 2 : 1;
        const foodPerMerchant = chosen("commerce") ? 0 : 100 * wagonMultiplier / mathFactor("provisions");
        const marketBonus = trade.upgrades["market-contacts"] ? Math.floor(p.organization.points.toNumber() / 5) : 0;
        // Historical paid trips still use delegationBonus during save validation.
        const crewBonus = tradeUpgradeDefinitions["trade-delegation"].disabled ? 0 : delegationBonus(trade.upgrades, trade.merchants);
        const economics = Math.round((mathFactor("economics") * mathFactor("merchants") - 1) * 1000);
        // Keep the departure multiplier in the existing paid contract field.
        const nextQuality = 1 + fireStatus().tradeValue;
        const base = (5 + marketBonus + crewBonus) * wagonMultiplier;
        const moneyPerMerchant = base * (1000 + economics) / 1000 * nextQuality;
        const nextReward = caravanPayout(base * trade.merchants, economics, nextQuality);
        const baseSeconds = caravanBaseSeconds(trade.upgrades);
        const cost = Math.ceil(foodPerMerchant * trade.merchants);
        const problem = !resourceAvailable("money") ? "Reach Organization milestone 10." : trip.remaining > 0 ? "Caravan already traveling." :
            trade.merchants === 0 ? "Select at least one Merchant." : trade.merchants > workerLimit() ? "Merchant selection exceeds the current Council worker limit." : (!Number.isFinite(nextReward) || nextReward > Number.MAX_SAFE_INTEGER) ? "Caravan reward is too large." : occupiedWorkers().availableWorkers < trade.merchants ?
                "Needs free workers. Choose fewer Merchants." : p.food.points.lt(cost) ? "Needs " + cost + " Food provisions." : "";
        return {...trip, commerce:commerceFactor(), speed:speed("money"), merchants: trade.merchants, cost, foodPerMerchant, moneyPerMerchant, crewBonus, baseSeconds, nextEconomics: economics, nextQuality, repeatAvailable: trade.upgrades["caravan-office"], repeat: trade.repeat, repeatCap: queueCapacity("quartermasters"), nextDuration: baseSeconds / workerSpeed() / mathFactor("caravan"), nextReward, canSend: !problem, problem};
    }
    function setMerchants(value) {
        if (!resourceAvailable("money") || !Number.isSafeInteger(value) || value < 0 || value > workerLimit()) return false;
        player().civ.trade.merchants = value;
        return true;
    }
    function setCaravanRepeat(value) {
        if (!Number.isSafeInteger(value) || value < 0 || value > queueCapacity("quartermasters") || !player().civ.trade.upgrades["caravan-office"]) return false;
        const c = player().civ;
        if (value && !c.trade.repeat && !c.offices.caravan && c.offices.quartermasters > occupiedWorkers().availableWorkers) return false;
        player().civ.trade.repeat = value;
        resumeCaravan();
        return true;
    }
    function resumeCaravan() {
        const trade = player().civ.trade;
        if (trade.repeat > 0 && sendCaravan()) trade.repeat--;
        else if (!trade.repeat && standing("caravan") && amount("food") - caravanView().cost >= player().civ.offices.foodReserve) sendCaravan();
    }
    function sendCaravan() {
        const view = caravanView();
        if (!view.canSend) return false;
        player().food.points = player().food.points.sub(view.cost);
        Object.assign(player().civ.trade.caravan, {remaining: view.nextDuration, duration: view.nextDuration, workers: view.merchants, reward: view.nextReward, economics: view.nextEconomics, quality: view.nextQuality});
        player().civ.message = "Caravan departed. Food paid; Merchants traveling.";
        return true;
    }
    function recallCaravan() {
        if (!player().civ.trade.caravan.remaining) return false;
        player().civ.trade.repeat = 0;
        player().civ.offices.caravan = 0;
        Object.assign(player().civ.trade.caravan, emptyCaravan());
        syncResourceAccess(player());
        player().civ.message = "Caravan recalled without payout or refund. Merchants released.";
        return true;
    }
    function supplyPurchase(id, quantity = 1) {
        const def = supplyDefinitions[id], p = player();
        const unlocked = !!def && supplyUnlocked(id);
        const pending = def ? p.civ.trade.pending[id] : 0;
        const total = pending + quantity;
        // Paid pending levels may exceed a reduced cap. Zero keeps that contract;
        // new purchases must fit the currently active cap and finite price range.
        const eligible = !!def && Number.isSafeInteger(quantity) && quantity >= 0 &&
            (unlocked || quantity === 0) && total <= maximumPaidSupplyLevels &&
            (quantity === 0 || total <= supplyMaximum(id));
        // At most 309 terms: keeps small integer prices exact and avoids a
        // geometric formula's overflowing 10^309 intermediate.
        let quote = 0;
        if (eligible) for (let level = pending; level < total; level++) quote += def.price * Math.pow(10, level);
        const valid = eligible && Number.isFinite(quote);
        const price = valid ? quote : 0;
        const resourceCost = valid && def.resource ? 100 * quantity : 0;
        return {id, name: def?.name || "Unknown supply", description: def?.description || "", resource: def?.resource || "", resourceCost, unlocked,
            quantity, price, valid, max: def ? supplyMaximum(id) : 0, pending: def ? p.civ.trade.pending[id] : 0,
            active: def ? p.civ.trade.active[id] : 0, canBuy: valid && unlocked && quantity > 0 && resourceAvailable("money") && p.money.points.gte(price) && (!resourceCost || p[def.resource].points.gte(resourceCost))};
    }
    function buySupply(id, quantity = 1) {
        const purchase = supplyPurchase(id, quantity);
        if (!purchase.canBuy) return false;
        player().money.points = player().money.points.sub(purchase.price);
        if (purchase.resourceCost) player()[purchase.resource].points = player()[purchase.resource].points.sub(purchase.resourceCost);
        player().civ.trade.pending[id] += quantity;
        player().civ.message = purchase.name + " purchased for the next Money run; current effects unchanged.";
        return true;
    }
    // Completed levels and the active attempt are also proof of entry.
    function challengeStarted(id, festival = player().civ.festival) {
        return festival.started[id] || festival.levels[id] > 0 || festival.challenge === id;
    }
    function challengeView(id) {
        const p = player(), target = festivalTargets.find(item => item.id === id);
        if (!target) return null;
        const level = p.civ.festival.levels[id];
        const completed = target.maxLevels !== null && level >= target.maxLevels;
        const research = calendarResearch[id];
        const previousComplete = !target.predecessor || p.civ.festival.levels[target.predecessor] > 0;
        const researched = !research || discovered(research.id);
        const revealed = target.deadline === null || challengeStarted(id) || challengeStarted(target.predecessor);
        const visible = revealed && (id !== "year" || researched);
        const access = target.deadline === null ? resourceVisible("freeTime") : resourceAvailable("freeTime");
        const unlocked = access && previousComplete && researched;
        const nextLevel = completed ? level : level + 1;
        const required = nextLevel * nextLevel;
        const seasonal = seasonalEffects();
        const season = {
            spring: {constraint: "Rain: housing construction speed ×0.5", reward: "Festival growth bonus ×2", effect: seasonal.growth},
            summer: {constraint: "Drought: Water output ×0.5", reward: "Festival Water efficiency: +10% × strength bonus", effect: seasonal.waterConsumption},
            autumn: {constraint: "Lean harvest: Food output ×0.5", reward: "Festival Food storage: +10% × strength bonus", effect: seasonal.foodStorage},
            winter: {constraint: "Cold: Food output and work speed ×0.5", reward: "Festival Food efficiency: +10% × strength bonus", effect: seasonal.foodConsumption},
        }[id];
        let requirement = "";
        if (!access) requirement = "Reach Organization milestone 10";
        else if (!previousComplete) requirement = "Complete a level of " + festivalTargets.find(item => item.id === target.predecessor).name;
        else if (!researched) requirement = "Discover " + research.name + " · " + research.required + " Scientific Knowledge";
        return {...target, ...season, level, nextLevel, required, visible, unlocked, completed, requirement,
            timeMultiplier: season ? 1 : intervalMultiplier(p.civ.festival.bonus, level),
            canStart: unlocked && !completed && Number.isFinite(required), active: p.civ.festival.challenge === id};
    }
    function festivalMultiplier(time, levels = player().civ.festival.levels) {
        return 1 + Math.sqrt(time / 100) * (1 + 0.1 * calendarLevels(levels));
    }
    function schoolTierAvailable(data = player()) {
        return resourceMilestoneAvailable("organization", 20, data);
    }
    // IDs 0–4 retain the original pair keys so an existing library needs no re-keying.
    const workUpgradeIds = ["workSongs", "laborerCrews", "workQueue", "foundations", "molds", "ironAxes"];
    function milestoneComponent(id, name, requirement, bonus, unlock = 0) {
        const milestone = organizationRewards.find(entry => entry.requirement === requirement);
        return {id, name, milestone, keep: milestone.name + " milestone and related upgrades", bonus, unlock};
    }
    const components = [
        milestoneComponent("0", "Guild Customs", 8, "+3% Work per Laborer"),
        milestoneComponent("1", "Hearth Lore", 3, "+5% Fire per tender"),
        milestoneComponent("2", "Waterworks", 5, "+5% spring and pipe output"),
        milestoneComponent("3", "Timber Framing", 1, "+5% housing Work"),
        {id: "4", name: "Civic Charter", keep: "3 Organization", organization: 3, bonus: "+5% Population growth"},
        milestoneComponent("5", "Fieldcraft", 6, "+5% Food expedition yield", 2),
        {id: "6", name: "Toolmaking", keep: "Crafting and +1 level per Crafting buyable", bonus: "+5% Crafting Work", unlock: 2, material: "crafting"},
        {id: "7", name: "Kilncraft", keep: "Clay and +1 level per Clay buyable", bonus: "+5% Clay Work", unlock: 4, material: "clay"},
        {id: "8", name: "Coppersmithing", keep: "Copper working and +1 level per Copper buyable", bonus: "+5% Copper Work", unlock: 6, material: "copper"},
        {id: "9", name: "Seasonal Rites", keep: "completed seasons", bonus: "Spring through Winter", research: "solar", seasons: true},
        {id: "a", name: "Agricultural Almanac", keep: "1 seeded plot", bonus: "From Seed Selection", research: "seeds"},
        milestoneComponent("b", "Administrative Records", 25, "Access Administrative upgrades", 7),
        milestoneComponent("c", "Merchant Ledger", 30, "Keep Caravan office", 8),
        milestoneComponent("d", "Academic Register", 40, "Keep classroom selections", 9),
        milestoneComponent("e", "Architectural Plans", 50, "Keep Work queue and Laborer crews", 10),
        milestoneComponent("f", "Civil Code", 60, "Shared supervision", 11),
        milestoneComponent("g", "Book of Ordinances", 80, "Keep order settings", 12),
    ];
    const formats = [
        {name: "Scroll", plural: "scrolls", size: 2, cost: 20},
        {name: "Codex", plural: "codices", size: 3, cost: 50},
        {name: "Bound Book", plural: "bound books", size: 4, cost: 100},
    ];
    const editionNames = ["I", "II", "III"];
    const editionPrices = [20, 50];
    const titles = {
        "146": "The Founders’ Codex", "02a": "The River Valley Almanac", "36": "The Carpenter’s Handbook",
        "0146": "The Book of the First City", "59a": "The Farmer’s Calendar",
        "09": "The Guild Almanac", "19": "Fires of the Solstice", "29": "The Flood Calendar",
        "39": "A Roof for Every Season", "49": "The Festival Charter", "59": "Seedtime and Harvest",
        "69": "Tools for Every Season", "79": "The Potter’s Year", "89": "The Sundial Maker",
        "01": "Songs of the Night Shift", "02": "The Ditch Diggers’ Almanac", "03": "The Master Laborer’s Handbook",
        "04": "Articles of the Free Guilds", "07": "The Potter’s Wheel", "12": "On Steam and Boiling Water",
        "13": "A House for Winter", "14": "The Oath of the First Flame", "18": "The Copper Kettle",
        "23": "Bridges, Mills and Aqueducts", "24": "The Law of Wells and Rivers", "28": "The Copper Conduit",
        "34": "A Charter for the Common Hall",
    };
    const scrolls = Object.fromEntries(components.flatMap((first, i) => components.slice(i + 1).map(second => {
        const id = first.id + second.id;
        return [id, titles[id] || "On " + first.name + " and " + second.name];
    })));
    const componentById = Object.fromEntries(components.map(item => [item.id, item]));
    const scrollSubjects = id => [...id].map(key => componentById[key]);
    function workTitle(id) {
        return titles[id] || scrolls[id] || "On " + scrollSubjects(id).map(item => item.name).join(", ");
    }
    // The original pair flags record lifetime composition. Rebinding removes
    // a work from the shelf without erasing its credit toward unlocks.
    function writtenWorks(writing) {
        return Object.keys(scrolls).filter(id => writing.library[id]).concat(writing.books);
    }
    function unlockedFormat(history) {
        if (history.filter(key => key.length === 2).length < 3) return 0;
        return history.filter(key => key.length === 3).length < 3 ? 1 : 2;
    }
    // Rebound works count toward milestones. Only their replacements hold value.
    function libraryValue(writing) {
        const retired = new Set(writing.rebound);
        const works = writtenWorks(writing).reduce((sum, key) =>
            sum + (retired.has(key) ? 0 : formats[key.length - 2].cost), 0);
        const editions = Object.values(writing.editions).reduce((sum, rank) =>
            sum + editionPrices.slice(0, rank).reduce((total, price) => total + price, 0), 0);
        return {works, editions, total: works + editions};
    }
    function validWork(id) {
        return typeof id === "string" && id.length >= 2 && id.length <= 4 &&
            [...id].every((key, i) => componentById[key] && (!i || key > id[i - 1]));
    }
    function editionSubject(item, rank) {
        let keep = item.keep;
        const count = [0, 1, 3][rank];
        if (item.organization) keep = (3 + 2 * rank) + " Organization";
        else if (item.material) keep = item.keep.replace("1 level", (rank + 1) + (rank ? " levels" : " level"));
        else if (item.id === "a") keep = (rank + 1) + " seeded plot" + (rank ? "s" : "");
        else if (item.milestone?.requirement >= 25) keep = item.milestone.name + (rank ? " · +" + rank + " starting Organization" : "");
        else if (rank) {
            const extra = {
                "0": rank + (rank === 1 ? " Laborer" : " Laborers"),
                "1": count + " Bellows",
                "2": count + " clay pipe" + (count === 1 ? "" : "s"),
                "3": (rank === 1 ? 2 : 5) + " huts",
                "5": count + " levels per Food route",
                "9": count + " calendar level" + (count === 1 ? "" : "s"),
            };
            keep += " · +" + extra[item.id];
        }
        return {...item, keep, rank, label: item.name + " " + editionNames[rank]};
    }
    const emptyKeeps = () => Object.fromEntries(organizationRewards.map(item => [item.id, false]));
    function knowledgeFactors(data) {
        const {writing} = data.civ.school;
        const pair = writing.equipped;
        return {
            hearth: pair.includes("1") ? 1.05 : 1,
            waterworks: pair.includes("2") ? 1.05 : 1,
            growth: pair.includes("4") ? 1.05 : 1,
            fieldcraft: pair.includes("5") ? 1.05 : 1,
            arithmetic: mathFactor("arithmetic", data),
            geometry: mathFactor("geometry", data),
            statistics: mathFactor("statistics", data),
            economics: mathFactor("economics", data),
            algebra: mathFactor("algebra", data),
            calculus: mathFactor("calculus", data),
        };
    }
    function writingWork(civ, project, tier) {
        const pair = civ.school.writing.equipped;
        if (!pair) return 1;
        const material = materialFor(project === "shelter-home" ? tier : project)?.id;
        let percent = pair.includes("0") ? 3 : 0;
        if (pair.includes("3") && isHousingProject(project)) percent += 5;
        if (material && scrollSubjects(pair).some(item => item.material === material)) percent += 5;
        return 1 + percent / 100;
    }
    function protectedMilestones(subjects, active) {
        const named = subjects.map(item => item.milestone).filter(Boolean);
        return active.filter(entry => named.some(item => item.id === entry.id));
    }
    // Existing saves can still carry the previous Charter's five milestone flags
    // until the next higher reset. Never use this allowance to award new Keeps.
    function validSavedMilestones(pair, active) {
        const subjects = scrollSubjects(pair);
        const named = protectedMilestones(subjects, active);
        if (!pair.includes("4")) return named;
        return named.concat(active.filter(entry => !named.includes(entry)).slice(0, 5));
    }
    // A higher reset starts empty. Lower prestiges pass in their ordinary retained
    // equipment after supplies, Dry stone walls and Timber frames have been applied.
    function scrollKeep(ordinaryEquipment = null, basicKept = 0) {
        const p = player(), writing = p.civ.school.writing;
        const milestones = emptyKeeps(), upgrades = {}, equipment = {}, changes = [];
        const subjects = scrollSubjects(writing.equipped);
        const rank = id => writing.equipped.includes(id) ? writing.editions[id] : 0;
        const allowance = id => [0, 1, 3][rank(id)];
        const routes = {};
        let basic = 0, laborers = 0, plots = 0;
        let organization = 0;
        if (!ordinaryEquipment) {
            const charter = subjects.find(item => item.organization);
            if (charter) {
                organization = Math.min(amount("organization"), charter.organization + 2 * rank("4"));

            }
            for (const item of subjects) if (item.milestone?.requirement >= 25) organization += rank(item.id);
            if (organization) changes.push(organization + " Organization");
            const active = organizationMilestones().filter(entry => entry.earned);
            const retained = protectedMilestones(subjects, active);
            for (const entry of retained) {
                milestones[entry.id] = true;
                for (const id of entry.upgrades) if (owns(id)) upgrades[id] = true;
            }
            if (retained.length) changes.push(retained.length + " Organization milestone" +
                (retained.length === 1 ? "" : "s") + " (" + retained.map(entry => entry.name).join(", ") + ")");
            const purchased = Object.keys(upgrades).map(id => improvementDefinitions[id].name);
            if (purchased.length) changes.push("Upgrades: " + purchased.join(", "));
        }
        // Add each allowance only to copies not already covered by another Keep.
        function protect(id, limit) {
            const before = equipment[id] ?? ordinaryEquipment?.[id] ?? 0;
            const extra = Math.min(limit, equipmentLevel(id) - before);
            if (extra <= 0) return 0;
            equipment[id] = before + extra;
            if (!ordinaryEquipment) upgrades[materialFor(id).id] = true;
            changes.push(buyableName(id) + " " + before + " → " + equipment[id]);
            return extra;
        }
        for (const item of subjects) {
            if (!item.material || !owns(item.material)) continue;
            if (!ordinaryEquipment) {
                upgrades[item.material] = true;
                changes.push(improvementDefinitions[item.material].name);
            }
            const row = materialDefinitions.find(row => row.id === item.material);
            for (const id of row.items) protect(id, 1 + rank(item.id));
        }
        protect("bellows", allowance("1"));
        protect("pipes", allowance("2"));
        let huts = [0, 2, 5][rank("3")];
        for (const tier of ["bricks", "roofs"]) huts -= protect(tier, huts);
        basic = Math.min(huts, basicHuts(p.shelter.homes, p.civ.equipment) - basicKept);
        if (basic) changes.push(basic + " basic huts");
        if (!ordinaryEquipment && upgrades.laborerCrews) {
            laborers = Math.min(rank("0"), p.civ.laborers, startingSettlement.population);
            if (laborers) changes.push(laborers + " assigned Laborers");
        }
        if (writing.equipped.includes("a") && owns("farming")) {
            const field = p.civ.field;
            plots = Math.min(1 + rank("a"), field.plots + field.plan.slice(field.plots).filter(Boolean).length);
            if (plots) {
                if (!ordinaryEquipment) upgrades.farming = true;
                changes.push(plots + " seeded plots");
            }
        }
        for (const route of ["gather", "hunt"]) {
            const levels = Math.min(p.food.routes[route], allowance("5"));
            if (levels) {
                routes[route] = levels;
                changes.push(levels + " " + route + " route levels");
            }
        }
        return {organization, milestones, upgrades, equipment, basic, laborers, plots, routes,
            text: changes.length ? workTitle(writing.equipped) + " · " + changes.join(", ") : ""};
    }
    function restoreScrollKeep(p, keep) {
        p.civ.school.writing.kept = keep.milestones;
        Object.assign(p.civ.improvements, keep.upgrades);
        Object.assign(p.civ.equipment, keep.equipment);
        if (p.civ.improvements.laborerCrews) p.civ.laborers = keep.laborers;
        p.civ.field = emptyField(keep.plots);
        Object.assign(p.food.routes, keep.routes);
        p.shelter.homes = keep.basic + p.civ.equipment.roofs + p.civ.equipment.bricks;
        updateHousing();
        p.shelter.best = p.shelter.total = p.shelter.points;
    }
    // Rates are percentages per point unless a flat amount, divisor or step is specified.
    const disciplines = {
        arithmetic: {name: "Arithmetic", unlockAt: 0, effects: [
            {key: "arithmetic", at: 1, label: "Food and Water yields", rate: 1},
            {key: "flatYield", at: 20, label: "Base yield per expedition", rate: 0.25, kind: "flat"},
            {key: "yieldBonus", at: 50, label: "Yield multiplier", rate: 0.5},
            {key: "upkeep", at: 150, label: "Upkeep divisor", rate: 0.5, kind: "divide"},
        ]},
        geometry: {name: "Geometry", unlockAt: 10, effects: [
            {key: "geometry", at: 1, label: "Construction speed", rate: 1},
            {key: "storage", at: 25, label: "Storage capacity", rate: 0.5},
            {key: "housing", at: 75, label: "Housing capacity", rate: 0.25},
            {key: "workCost", at: 200, label: "Construction Work cost", rate: 0.2, kind: "divide"},
            {key: "slots", at: 500, label: "Buyable capacity", rate: 100, kind: "step"},
        ]},
        algebra: {name: "Algebra", unlockAt: 25, effects: [
            {key: "algebra", at: 1, label: "Population growth", rate: 0.5},
            {key: "workersSpeed", at: 30, label: "Worker speed", rate: 0.25},
            {key: "workers", at: 100, label: "Available workers", rate: 50, kind: "step"},
        ]},
        statistics: {name: "Statistics", unlockAt: 50, effects: [
            {key: "statistics", at: 1, label: "Craft prestige", rate: 1},
            {key: "craftCap", at: 50, label: "Craft capacity", rate: 0.5},
            {key: "guild", at: 125, label: "Crafting Guild income", rate: 0.25},
        ]},
        economics: {name: "Economics", unlockAt: 75, effects: [
            {key: "economics", at: 1, label: "Merchant payouts", rate: 0.5},
            {key: "caravan", at: 75, label: "Caravan speed", rate: 0.25},
            {key: "provisions", at: 150, label: "Provision cost", rate: 0.1, kind: "divide"},
        ]},
        calculus: {name: "Calculus", unlockAt: 150, effects: [
            {key: "calculus", at: 1, label: "Passive production", rate: 0.5},
            {key: "harvest", at: 100, label: "Harvest speed", rate: 0.25},
            {key: "time", at: 250, label: "Time generation", rate: 0.2},
        ]},
        numberTheory: {name: "Number Theory", unlockAt: 250, effects: [
            {key: "numberTheory", at: 1, label: "Organization prestige", rate: 0.1},
            {key: "requirement", at: 150, label: "Population requirement", rate: 0.05, kind: "divide"},
            {key: "study", at: 300, label: "Study production", rate: 0.1},
        ]},
        engineering: {name: "Engineering", unlockAt: 400, effects: [
            {key: "engineering", at: 1, label: "Construction speed", rate: 0.5},
            {key: "engineeringHousing", at: 200, label: "Housing capacity", rate: 0.2},
        ]},
        probability: {name: "Probability", unlockAt: 600, effects: [
            {key: "probability", at: 1, label: "Expedition yields", rate: 0.5},
            {key: "merchants", at: 250, label: "Merchant payouts", rate: 0.25},
        ]},
        applied: {name: "Applied Mathematics", unlockAt: 1000, effects: [
            {key: "applied", at: 1, label: "Worker speed", rate: 0.2},
            {key: "appliedStudy", at: 500, label: "Study production", rate: 0.1},
        ]},
    };
    const mathEffects = Object.fromEntries(Object.entries(disciplines).flatMap(([id, item]) =>
        item.effects.map(effect => [effect.key, {...effect, id}])));
    const emptyAllocations = () => Object.fromEntries(Object.keys(disciplines).map(id => [id, 0]));
    const mathShares = [
        {label: "1", divisor: 0}, {label: "10%", divisor: 10}, {label: "25%", divisor: 4},
        {label: "50%", divisor: 2}, {label: "All", divisor: 1},
    ];
    // Each family is a chain. Cross-family requirements are named separately.
    const discoveries = [];
    function family(name, rows, parent = "") {
        let previous = parent;
        let depth = parent ? discoveries.find(item => item.id === parent).depth + 1 : 0;
        for (const [id, title, required, reward, goals = [], also = [], calendar] of rows) {
            const needs = previous ? [previous, ...also] : also;
            discoveries.push({family: name, parent: previous, depth, id, name: title, required, reward, goals, needs, calendar});
            previous = id;
            depth++;
        }
    }
    family("Agriculture", [
        ["seeds", "Seed Selection", 5, "Improve Grain yield with every harvest and unlock Agricultural Almanac in Writing.", [["grain",100000]]],
        ["husbandry", "Animal Husbandry", 10, "Replace Hunting with Ranching and unlock Grazing lands.", [["meat",250000],["grain",200000]]],
        ["breeding", "Selective Breeding", 80, "Choose a breed. Its bonus grows with livestock births.", [["livestock",2000]]],
    ]);
    family("Food Science", [
        ["preservation", "Food Preservation", 5, "Cooks turn Meat into Smoked Meat for trade value and slower spoilage. Costs 1 Fire per 100.", [["meat",50000],["fuel",1000]]],
        ["fermentation", "Fermentation", 10, "Brew Beer from Grain or Wine from Berries. Baking also unlocks Leavened bread.", [["water",250000]]],
    ]);
    family("Food Science", [
        ["milling", "Milling", 10, "Unlock Grinding stones and Flour.", [["grain",250000]]],
        ["baking", "Baking", 20, "Unlock Bread ovens and Flatbread. Fermentation adds Leavened bread.", [["flour",250000],["fuel",5000]], ["kilns"]],
    ], "preservation");
    family("Pyrotechnology", [
        ["charcoal", "Charcoal", 5, "Unlock Charcoal burning to strengthen low fires.", [["fire",5000]]],
        ["kilns", "Kilns", 20, "Unlock separate High-temperature firing upgrades for food jars, water jars and clay pipes in Energy.", [["fire",15000],["construction",100]]],
        ["glazing", "Glazing", 125, "Doubles the bonuses from **High-temperature firing**.", [["fire",50000],["water",1000000]]],
        ["refractory", "Refractory Masonry", 400, "Unlock Firebricks and Firebrick lining.", [["fire",150000],["construction",500]]],
    ]);
    family("Metallurgy", [
        ["smelting", "Smelting", 50, "Unlock Refined Copper and copper fittings.", [["fire",25000],["copperTools",50]], ["kilns"]],
        ["casting", "Casting", 150, "Unlock Cast metal and Reusable molds.", [["metal",100],["construction",250]], ["mortar"]],
        ["alloying", "Alloying", 260, "Learn Bronze in Craft to unlock tool upgrades and individual Bronze working upgrades for granaries, cisterns and pipes.", [["metal",450],["fire",100000]]],
        ["annealing", "Heat Treatment", 500, "Doubles the bonuses from **Bronze working**. Unlocks Tempered bronze and reinforced bellows.", [["bronzeTools",750]]],
        ["ironworking", "Ironworking", 850, "Learn Iron to upgrade axes, sickles and bellows.", [["metal",1800],["fire",300000]], ["refractory"]],
    ]);
    family("Construction", [
        ["mortar", "Mortar", 10, "Unlock Mortared foundations to speed construction.", [["construction",100],["water",50000]]],
        ["walls", "Load-bearing Walls", 65, "Unlock Upper storeys on existing Houses.", [["houses",100]]],
        ["arches", "Arch Construction", 220, "Unlock Vaulted ceilings to improve upper storeys.", [["houses",200],["construction",400]], ["kilns"]],
        ["surveying", "Surveying", 350, "Unlock Urban planning to scale Shelter with Organization.", [["houses",300],["construction",800]]],
        ["monuments", "Monumental Masonry", 600, "Unlock Monuments to scale Time with completed construction.", [["houses",500],["construction",1500]]],
    ]);
    family("Astronomy", [
        ["solar", "Solar Calendar", 30, "Unlock Year in Time and Seasonal Rites in Writing.", [["winter", 1]], [], "year"],
        ["lunar", "Lunar Cycles", 100, "Unlock the Month challenge in Time.", [["year", 1]], [], "month"],
        ["divisions", "Calendar Divisions", 180, "Unlock the Week challenge in Time.", [["month", 1]], [], "week"],
        ["gnomon", "Gnomon", 300, "Unlock the Day challenge in Time.", [["week", 1]], [], "day"],
        ["shadows", "Shadow Clocks", 450, "Unlock the Hour challenge in Time.", [["day", 1]], [], "hour"],
        ["waterClock", "Water Clocks", 700, "Unlock the Minute challenge in Time.", [["hour",1],["water",2500000]], ["glazing"], "minute"],
        ["precision", "Precision Timekeeping", 1000, "Unlock the Second challenge in Time.", [["minute", 1]], [], "second"],
    ]);
    const discoveryById = Object.fromEntries(discoveries.map(item => [item.id, item]));
    const calendarResearch = Object.fromEntries(discoveries.filter(item => item.calendar).map(item => [item.calendar, item]));
    const discovered = id => player().civ.school.science.earned[id];
    // Counters measure actual output or completed work, never holdings or editor changes.
    const goalNames = {grain: "Grain grown", meat: "Meat produced", livestock: "animals born", fuel: "Fire used by Cooks",
        flour: "Grain milled", flatbread: "bread baked", fire: "Fire generated", water: "Water produced",
        copperTools: "Copper buyables built", construction: "builds completed", metal: "metal XP",
        bronzeTools: "metal XP from Bronze or better", houses: "houses built"};
    const blankProgress = () => Object.fromEntries(Object.keys(goalNames).map(key => [key, 0]));
    function recordResearch(key, value) {
        const science = player().civ.school.science;
        if (science.knowledge && value > 0) science.progress[key] += value;
    }
    function researchStock(data, key) {
        return data.civ.festival.levels[key] ?? data.civ.school.science.progress[key];
    }
    function emptySubject(id) {
        const school = {knowledge: 0};
        const flags = ids => Object.fromEntries(ids.map(key => [key, false]));
        if (id === "writing") return {...school, library: flags(Object.keys(scrolls)), books: [], rebound: [],
            editions: Object.fromEntries(components.map(item => [item.id, 0])), equipped: "", kept: emptyKeeps()};
        if (id === "science") return {...school, progress: blankProgress(), earned: flags(discoveries.map(item => item.id))};
        return {...school, unlockedThrough: 0, invested: emptyAllocations(), carry: 0, studyCarry: 0};
    }
    function writingView(selection = "", format = 0, binding = "") {
        const school = player().civ.school, writing = school.writing;
        const history = writtenWorks(writing);
        const learned = unlockedFormat(history);
        const count = size => history.filter(id => id.length === size).length;
        const scrollCount = count(2);
        const available = components.filter(item => (!item.unlock || item.unlock <= scrollCount) &&
            (!item.research || discovered(item.research)));
        const subjects = available.map(item => editionSubject(item, writing.editions[item.id]));
        const byId = Object.fromEntries(subjects.map(item => [item.id, item]));
        const next = components.find(item => item.unlock > scrollCount)?.unlock;
        const nextUnlock = [
            next && next + " scrolls unlock " + components.filter(item => item.unlock === next).map(item => item.name).join(" and "),
            scrollCount >= 6 && !discovered("solar") && "Solar Calendar unlocks Seasonal Rites"
        ].filter(Boolean).join(" · ");
        const rebound = new Set(writing.rebound);
        const shelf = history.filter(id => !rebound.has(id));
        const onShelf = new Set(shelf);
        const work = id => {
            const parts = [...id].map(key => byId[key]);
            const tier = id.length - 2;
            return {id, title: workTitle(id), subjects: parts, format: formats[tier].name,
                effects: parts.map(item => "Keep " + item.keep + " · " + item.bonus),
                labels: parts.map(item => item.label).join(" · "),
                rebindCost: tier < learned ? formats[tier + 1].cost - formats[tier].cost : 0,
                owned: onShelf.has(id), equipped: writing.equipped === id};
        };
        const current = formats[format];
        const id = [...selection].sort().join("");
        const validBinding = !binding || (onShelf.has(binding) && binding.length === current.size - 1 &&
            [...binding].every(key => id.includes(key)));
        const draft = validWork(id) && id.length === current.size && [...id].every(key => byId[key]) ? work(id) : null;
        const cost = current.cost - (binding && format > 0 ? formats[format - 1].cost : 0);
        const nextFormat = formats[learned + 1];
        const progress = Math.min(3, count(learned + 2));
        const editions = subjects.filter(item => shelf.some(key => key.includes(item.id))).map(item => {
            const rank = item.rank + 1;
            const price = editionPrices[item.rank];
            const ready = !!price && shelf.some(key => key.includes(item.id) && key.length > rank);
            return {...item, price, ready, canBuy: ready && writing.knowledge >= price,
                next: price && editionSubject(item, rank), numeral: editionNames[rank]};
        });
        return {components: subjects, selection, draft, library: shelf.map(work).sort((a, b) => Number(b.equipped) - Number(a.equipped)),
            total: Object.keys(scrolls).length, nextUnlock, cost, editions,
            editionCount: Object.values(writing.editions).reduce((a,b) => a+b, 0),
            formats: formats.slice(0, learned + 1), current, nextFormat, progress,
            selected: [...selection].map(key => byId[key]).filter(Boolean),
            canCompose: !!draft && !draft.owned && validBinding && format <= learned && school.founded && writing.knowledge >= cost};
    }
    function upgradeEdition(id) {
        const writing = player().civ.school.writing;
        const row = writingView().editions.find(item => item.id === id);
        if (!row?.canBuy) return false;
        writing.knowledge -= row.price;
        writing.editions[id]++;
        return true;
    }
    function composeScroll(id, binding = "") {
        const writing = player().civ.school.writing;
        if (!validWork(id) || typeof binding !== "string") return false;
        const view = writingView(id, id.length - 2, binding);
        if (!view.canCompose) return false;
        writing.knowledge -= view.cost;
        if (binding) {
            writing.rebound.push(binding);
            if (writing.equipped === binding) writing.equipped = id;
        }
        if (id.length === 2) writing.library[id] = true;
        else if (!writing.books.includes(id)) writing.books.push(id);
        writing.rebound = writing.rebound.filter(key => key !== id);
        return true;
    }
    function equipScroll(id) {
        const writing = player().civ.school.writing;
        if (id === writing.equipped || (id !== "" && (!writtenWorks(writing).includes(id) || writing.rebound.includes(id)))) return false;
        writing.equipped = id;
        return true;
    }
    // An active threshold uses the entire allocation, including the points that opened it.
    function effectValue(effect, points) {
        if (points < effect.at) return 0;
        if (effect.kind === "step") return Math.floor(points / effect.rate);
        return points * effect.rate;
    }
    function mathValue(key, data = player()) {
        const effect = mathEffects[key];
        return effectValue(effect, data.civ.school?.math?.invested?.[effect.id] || 0);
    }
    function mathFactor(key, data = player()) {
        return 1 + mathValue(key, data) / 100;
    }
    function investedTotal(math) {
        return Object.values(math.invested).reduce((sum, points) => sum + points, 0);
    }
    function mathKnown(math, id) { return math.unlockedThrough >= disciplines[id].unlockAt; }
    function unlockDisciplines(math) {
        const total = investedTotal(math);
        for (const {unlockAt} of Object.values(disciplines)) {
            if (total >= unlockAt) math.unlockedThrough = Math.max(math.unlockedThrough, unlockAt);
        }
    }
    function mathAmount(math, id, share, withdraw) {
        const balance = withdraw ? math.invested[id] : math.knowledge;
        const amount = share.divisor ? Math.floor(balance / share.divisor) : Math.min(balance, 1);
        // Never strand assigned workers by withdrawing their Algebra bonus.
        if (withdraw && id === "algebra") {
            const workers = effectValue(mathEffects.workers, balance - amount);
            if (occupiedWorkers().laborUsed > player().points.toNumber() + workers) return 0;
        }
        return Number.isSafeInteger((withdraw ? math.knowledge : math.invested[id]) + amount) ? amount : 0;
    }
    function investMath(id, label, withdraw = false) {
        const school = player().civ.school, math = school.math;
        if (!school.founded || typeof id !== "string" || !Object.hasOwn(disciplines, id) || typeof withdraw !== "boolean") return false;
        const share = mathShares.find(item => item.label === label);
        if (!share || !mathKnown(math, id)) return false;
        const amount = mathAmount(math, id, share, withdraw);
        if (!amount) return false;
        const delta = withdraw ? -amount : amount;
        math.knowledge -= delta;
        math.invested[id] += delta;
        if (!withdraw) unlockDisciplines(math);
        if (id === "geometry" || id === "engineering") updateHousing();
        return true;
    }
    function score(effect, points) {
        const value = effectValue(effect, points);
        if (effect.kind === "divide") return "÷" + Number((1 + value / 100).toFixed(4));
        return "+" + Number(value.toFixed(4)) + (effect.kind ? "" : "%");
    }
    function mathView(modes = {}) {
        const math = player().civ.school.math;
        return Object.entries(disciplines).map(([id, item]) => {
            const invested = math.invested[id], withdraw = modes[id] === true;
            const active = item.effects.filter(e => e.at <= invested);
            const next = item.effects[active.length];
            return {id, name: item.name, unlockAt: item.unlockAt, invested, withdraw, unlocked: mathKnown(math, id),
                active: active.map(e => ({label: e.label, value: score(e, invested)})),
                next: next && {...next, value: score(next, next.at)},
                shares: mathShares.map(share => {
                    const amount = mathAmount(math, id, share, withdraw);
                    const after = invested + (withdraw ? -amount : amount);
                    const changes = item.effects.filter(e => (e.at <= invested) !== (e.at <= after))
                        .map(e => e.label + (withdraw ? " off" : " on"));
                    const preview = (withdraw ? "Withdraw " : "Invest ") + amount + " · " + invested + " → " + after;
                    return {label: share.label, amount, preview: preview + (changes.length ? " · " + changes.join(" · ") : "")};
                })};
        });
    }
    function scienceView() {
        const p = player(), {science, study} = p.civ.school;
        return discoveries.filter(item => item.required <= science.knowledge + study * (age("science") ? 2 : 1) &&
            (!item.parent || science.earned[item.parent])).map(item => {
            const {id, family, name, required, reward} = item;
            const preview = required > science.knowledge, earned = science.earned[id];
            const missing = item.needs.filter(key => !science.earned[key]);
            const notes = [];
            if (earned) {
                if (id === "breeding") notes.push("Breed specialization ×" + rounded(breedingExperience()));
                if (id === "seeds") notes.push(p.civ.harvests + " harvests", "×" + seedFactor().toFixed(2) + " Grain");
                if (id === "preservation") {
                    notes.push(processingRate("smoke"));
                }
            } else if (!preview) {
                for (const key of missing) notes.push("Needs " + discoveryById[key].name);
                for (const [key, target] of item.goals) {
                    const stock = researchStock(p, key);
                    const challenge = festivalTargets.find(entry => entry.id === key);
                    if (challenge) notes.push((stock ? "✓ " : "Complete ") + challenge.name + (key === "winter" ? " festival" : ""));
                    else notes.push(Math.floor(stock).toLocaleString("en-US") + " / " + target.toLocaleString("en-US") + " " + (goalNames[key] || buyableNames[key]));
                }
            }
            const status = earned ? "✓ Earned" : preview ? "Undiscovered" : missing.length ? "Prerequisite missing" : "Research available";
            return {id, family, depth: item.depth, name, required, reward, preview, earned, status, blocked: missing.length > 0, detail: notes.join(" · ")};
        });
    }
    // Check cumulative production and current challenge completions. A discovery never consumes its requirements.
    function awardDiscoveries(data) {
        const c = data.civ, {science, founded} = c.school;
        if (!founded || science.knowledge < 5) return;
        // Cross-family dependencies may be listed after their dependants.
        let changed;
        do {
            changed = false;
            for (const item of discoveries) {
                if (science.earned[item.id] || science.knowledge < item.required ||
                    !item.needs.every(key => science.earned[key]) ||
                    !item.goals.every(([key, target]) => researchStock(data, key) + 1e-8 >= target)) continue;
                science.earned[item.id] = true;
                changed = true;
                if (item.id === "husbandry") c.actions.hunt.repeat = 0;
            }
        } while (changed);
    }
    function validateKnowledge(data) {
        const {writing, math, science} = data.civ.school;
        if (Object.keys(writing.library).some(key => !Object.hasOwn(scrolls, key) || typeof writing.library[key] !== "boolean") ||
            Object.keys(writing.editions).length !== components.length ||
            !Array.isArray(writing.books) || !Array.isArray(writing.rebound) ||
            writing.books.some(id => !validWork(id) || id.length < 3) ||
            new Set(writing.books).size !== writing.books.length || new Set(writing.rebound).size !== writing.rebound.length) {
            throw new Error("Invalid book format");
        }
        const history = writtenWorks(writing);
        const owned = history.filter(id => !writing.rebound.includes(id));
        if (writing.rebound.some(id => !history.includes(id) || !history.some(book =>
            book.length === id.length + 1 && [...id].every(key => book.includes(key))))) throw new Error("Invalid rebinding");
        const highest = unlockedFormat(history);
        if (writing.books.some(id => id.length > highest + 2)) throw new Error("Unavailable book format");
        for (const item of components) {
            const rank = writing.editions[item.id];
            if (!Number.isInteger(rank) || rank < 0 || rank > 2 ||
                (rank && !owned.some(id => id.includes(item.id) && id.length > rank))) throw new Error("Invalid edition");
        }
        if (history.some(id => scrollSubjects(id).some(item => item.research && !science.earned[item.research]))) {
            throw new Error("Missing research for scroll");
        }
        // A locked subject cannot count its own scroll toward its unlock.
        const unlocks = history.filter(id => id.length === 2).map(id => Math.max(...scrollSubjects(id).map(item => item.unlock || 0))).sort((a, b) => a - b);
        if (unlocks.some((required, index) => required > index) ||
            writing.books.some(id => scrollSubjects(id).some(item => item.unlock > unlocks.length))) {
            throw new Error("Unavailable scroll component");
        }
        // Swapping after prestige leaves the previous scroll's protection in force.
        const kept = organizationRewards.filter(entry => writing.kept[entry.id]);
        if (kept.length) {
            const possible = new Set(owned.flatMap(id => validSavedMilestones(id, organizationRewards)));
            if (kept.some(entry => !possible.has(entry)) ||
                !owned.some(id => validSavedMilestones(id, kept).length === kept.length))
                throw new Error("Invalid kept milestones");
        }
        const validScroll = typeof writing.equipped === "string" && (!writing.equipped ||
            owned.includes(writing.equipped));
        if (!validScroll || (!data.civ.school.founded && history.length)) throw new Error("Invalid scroll library");
        if (!Object.values(disciplines).some(item => item.unlockAt === math.unlockedThrough) ||
            (math.unlockedThrough && !data.civ.school.founded) || !Number.isSafeInteger(investedTotal(math)))
            throw new Error("Invalid Math milestone");
        for (const [id, points] of Object.entries(math.invested)) {
            if (!Object.hasOwn(disciplines, id) || !Number.isSafeInteger(points) || points < 0 ||
                (points && (!data.civ.school.founded || !mathKnown(math, id))))
                throw new Error("Invalid Math investment");
        }
        if (!Number.isInteger(math.studyCarry) || math.studyCarry < 0 || math.studyCarry >= 1000000) throw new Error("Invalid Study carry");
        if (!Number.isInteger(math.carry) || math.carry < 0 || math.carry >= 1000 ||
            (math.carry && !mathKnown(math, "numberTheory"))) throw new Error("Invalid Organization carry");
        if (!Object.values(science.progress).every(n => Number.isFinite(n) && n >= 0)) throw new Error("Invalid research progress");
        for (const item of discoveries) {
            if (science.earned[item.id] && (science.knowledge < item.required || !item.needs.every(key => science.earned[key]))) throw new Error("Invalid discovery");
        }
    }


    function idleClassroom() { return {remaining: 0, study: 0}; }
    function classroomCost(count) { return count < maximumClassrooms ? 100 ** (count + 1) : null; }
    // Keep fractional Study between semesters. Room records still hold the
    // base amount because they also determine the reserved student count.
    function studyAward(base, data = player()) {
        const math = data.civ.school.math;
        const multiplier = factor("Study",data.empire) * (chosen("wisdom",data.empire) ? 25 : 1) *
            (age("school",data.empire) ? 5 : 1) * (age("energy",data.empire) >= 3 ? 10 : 1);
        const units = base * multiplier * (1000 + mathValue("study", data) * 10) * (1000 + mathValue("appliedStudy", data) * 10);
        const total = Math.round(units) + math.studyCarry;
        return {whole: Math.floor(total / 1000000), carry: total % 1000000};
    }
    function classQuote(teachers, students) {
        const valid = Number.isInteger(teachers) && teachers >= 0 && teachers <= classRules.teachers &&
            Number.isInteger(students) && students >= 0 && students <= classRules.students;
        return {valid, speed:speed("school") * (age("school") >= 2 ? 5 : 1), money: valid ? teachers * classRules.moneyPerTeacher : 0,
            time: valid ? students * classRules.timePerStudent : 0,
            workers: valid ? teachers + students : 0, baseStudy: valid ? students * classRules.studyPerStudent : 0, study: valid ? studyAward(students * classRules.studyPerStudent).whole : 0,
            seconds: classRules.seconds};
    }
    function classCost() { return classQuote(classRules.teachers, classRules.students); }
    function classWorkers(room) { return classRules.teachers + room.study / classRules.studyPerStudent; }
    function classStartProblem(school, cost = classCost(), workers = classRules.teachers + classRules.students, study = classStudy) {
        if (!schoolTierAvailable()) return "Reach Organization milestone 20.";
        if (!school.founded) return "Found this school.";
        if (Object.values(school.classrooms).some(room => room.remaining > 0)) return "Semester in progress. Wait for all classes to finish.";
        if (!Number.isSafeInteger(school.study + study)) return "Convert Study in a subject node.";
        const p = player();
        if (p.money.points.lt(cost.money) || p.freeTime.points.lt(cost.time)) return "Needs " + cost.money + " Money and " + cost.time + " Time.";
        if (occupiedWorkers().availableWorkers < workers) return "Needs " + workers + " free workers.";
        return "";
    }
    function pendingSchoolStudy(school) {
        return Object.values(school.classrooms).reduce((total, room) => total + room.study, 0);
    }
    function schoolNode(id) {
        const p = player(), school = p.civ.school, available = schoolTierAvailable(p);
        const common = {...schools[id], id, tier: tier(id), school: true, founded: school.founded,
            unlocked: resourceVisible(id, p), study: school.study, available,
            requirement: "Reach Organization milestone 20."};
        if (id !== "school") {
            const knowledge = school[id].knowledge;
            const library = id === "writing" ? libraryValue(school.writing) : null;
            const invested = id === "math" ? investedTotal(school.math) : library?.total ?? 0;
            return {...common, value: knowledge + invested, knowledge, library, canPrestige: canConvertStudy(id),
                conversion: conversion(id), allSubjects:chosen("wisdom")};
        }
        const cost = schools.school.cost;
        const classroomEntries = Object.entries(school.classrooms);
        const nextClassroomCost = classroomCost(classroomEntries.length);
        const startCost = classCost();
        const problem = !available || classroomEntries.length ? classStartProblem(school) : "";
        const classrooms = classroomEntries.map(([roomId, room]) => ({
            id: roomId, remaining: room.remaining, study: room.study || classStudy,
        }));
        return {...common, value: school.study, classrooms,
            teachers: classRules.teachers, students: classRules.students, startCost, nextClassroomCost, classProblem: problem,
            canFound: available && !school.founded && p.money.points.gte(cost),
            canBuild: available && school.founded && nextClassroomCost !== null && p.money.points.gte(nextClassroomCost)};
    }
    function foundSchool(id) {
        const p = player();
        if (id !== "school" || !schoolTierAvailable(p) || p.civ.school.founded) return false;
        const school = schools[id];
        if (p.money.points.lt(school.cost)) return false;
        p.money.points = p.money.points.sub(school.cost);
        p.civ.school.founded = true;
        return true;
    }
    function buildClassroom(id) {
        const p = player();
        if (id !== "school" || !schoolTierAvailable(p) || !p.civ.school.founded) return false;
        const classrooms = p.civ.school.classrooms;
        const count = Object.keys(classrooms).length;
        const cost = classroomCost(count);
        if (cost === null || p.money.points.lt(cost)) return false;
        p.money.points = p.money.points.sub(cost);
        classrooms[count + 1] = idleClassroom();
        return true;
    }
    /** Quote the whole semester before charging or reserving any classroom crew. */
    function semesterPreview(id, selections) {
        const classes = [], seen = new Set();
        const cost = {money: 0, time: 0};
        let workers = 0, study = 0;
        const school = id === "school" ? player().civ.school : null;
        let valid = !!school && Array.isArray(selections) && selections.length <= Object.keys(school.classrooms).length;
        if (valid) for (const selection of selections) {
            if (!selection || typeof selection.id !== "string" || seen.has(selection.id) ||
                !Object.hasOwn(school.classrooms, selection.id)) { valid = false; break; }
            seen.add(selection.id);
            const quote = classQuote(selection.teachers, selection.students);
            if (!quote.valid) { valid = false; break; }
            if (school.classrooms[selection.id].remaining || !selection.teachers || !selection.students) continue;
            classes.push({id: selection.id, ...quote});
            cost.money += quote.money;
            cost.time += quote.time;
            workers += quote.workers;
            study += quote.baseStudy;
        }
        study = studyAward(study).whole;
        let problem = valid ? classStartProblem(school, cost, workers, study) : "Invalid classroom selection.";
        if (valid && !problem && !classes.length) problem = "Select a teacher and students.";
        return {classes, cost, workers, study, problem, canStart: valid && !problem};
    }
    function startSemester(id, selections) {
        const plan = semesterPreview(id, selections);
        if (!plan.canStart) return false;
        const p = player(), school = p.civ.school;
        p.money.points = p.money.points.sub(plan.cost.money);
        p.freeTime.points = p.freeTime.points.sub(plan.cost.time);
        // Spend older banked Time first and keep Festival eligibility within held Time.
        p.civ.festival.earned = Math.min(p.civ.festival.earned, amount("freeTime"));
        for (const room of plan.classes) school.classrooms[room.id] = {remaining: room.seconds, study: room.baseStudy};
        return true;
    }
    function startClass(id, roomId) {
        return startSemester(id, [{id: roomId, teachers: classRules.teachers, students: classRules.students}]);
    }
    function activeClasses(p) {
        return Object.values(p.civ.school.classrooms).filter(room => room.remaining);
    }
    function stopClass(room) { Object.assign(room, idleClassroom()); }
    function advanceClasses(seconds) {
        const p = player();
        for (const room of activeClasses(p)) {
            room.remaining = Math.max(0, room.remaining - seconds);
            if (room.remaining) continue;
            const award = studyAward(room.study);
            p.civ.school.study += award.whole;
            p.civ.school.math.studyCarry = award.carry;
            stopClass(room);
        }
    }
    function conversion(id) {
        const study = player().civ.school.study;
        const grants = chosen("wisdom") ? subjectIds : [id];
        return grants.map(subject => ({id:subject, field:subjects[subject].field, amount:study * (age(subject) ? 2 : 1)}));
    }
    function canConvertStudy(id) {
        const school = player().civ.school;
        return Object.hasOwn(subjects, id) && school.founded && schoolTierAvailable() &&
            school.study > 0 && conversion(id).every(grant => Number.isSafeInteger(school[grant.id].knowledge + grant.amount));
    }
    function schoolPrestigePreview(id) {
        const keep = scrollKeep();
        const seasons = scrollSubjects(player().civ.school.writing.equipped).some(item => item.seasons)
            ? festivalTargets.filter(target => target.deadline === null && player().civ.festival.levels[target.id])
            : [];
        keep.seasons = seasons;
        keep.calendar = {};
        let allowance = seasons.length ? [0, 1, 3][player().civ.school.writing.editions["9"]] : 0;
        for (const target of calendarTargets) {
            const count = Math.min(allowance, player().civ.festival.levels[target.id]);
            if (count) {
                keep.calendar[target.id] = count;
                allowance -= count;
            }
        }
        if (seasons.length) {
            const names = seasons.map(target => target.name).join(", ");
            keep.text += (keep.text ? " · " : "") + "Seasonal Rites keeps " + names;
            for (const [interval, levels] of Object.entries(keep.calendar)) keep.text += " · " + interval + " ×" + levels;
        }
        return {canPrestige: canConvertStudy(id), gain: player().civ.school.study, keep,
            resetText: "Restart Population, Food, Water, Shelter, Craft and Organization" + (keep.organization ? " (keep " + keep.organization + ")" : "") + ". " +
                (seasons.length ? "Clear Money, Time, supplies, upgrades, Festival strength and unprotected calendar levels." :
                    "Clear all Money and Time progress, including supplies, upgrades, Festival bonuses and challenge rewards.") + " End running classes.",
            keepText: "Keep School, classrooms, Knowledge, Math investments and discoveries. Reset unfinished research progress." + (keep.text ? " " + keep.text : "")};
    }
    function prestigeSubject(id) {
        const plan = schoolPrestigePreview(id);
        if (!plan.canPrestige) return false;
        const p = player(), school = p.civ.school;
        const grants = conversion(id);
        for (const grant of grants) school[grant.id].knowledge += grant.amount;
        progression.record();
        school.study = 0;
        school.science.progress = blankProgress();
        resetLowerLayers(plan.keep, true);
        p.civ.message = "Gained " + grants.map(grant => grant.amount + " " + grant.field).join(", ") + " Knowledge.";
        return true;
    }
    function festivalView() {
        const p = player(), state = p.civ.festival, target = challengeView(state.challenge), time = amount("freeTime");
        const minimum = target ? Math.min(1, target.required) : 1;
        const qualifies = !!target && !target.completed && (target.deadline === null || state.elapsed <= target.deadline + 1e-9) &&
            state.earned + 1e-9 >= target.required && time + 1e-9 >= target.required;
        const hasFestival = state.runs > 0;
        const canApply = hasFestival || qualifies;
        const nextLevels = {...state.levels};
        if (qualifies) nextLevels[target.id]++;
        const bonus = canApply ? festivalMultiplier(time, nextLevels) : 1;
        return {effects: seasonalEffects(), nextEffects: seasonalEffects(bonus, nextLevels), time, rate: resourceAvailable("freeTime") ? passiveTimeRate() : 0, minimum, bonus,
            currentBonus: seasonalEffects().growth, elapsed: state.elapsed, earned: state.earned, target, qualifies,
            hasFestival, canHold: canApply && resourceAvailable("freeTime") && Number.isFinite(time) && Number.isFinite(bonus) && time >= minimum,
            targets: festivalTargets.map(item => challengeView(item.id))};
    }
    function tierThreePreview(id, supplyQuantities = emptySupplies()) {
        const p = player(), isMoney = id === "money", festival = festivalView();
        const purchases = Object.keys(supplyDefinitions).map(kind => supplyPurchase(kind,
            supplyQuantities && Object.hasOwn(supplyQuantities, kind) ? supplyQuantities[kind] : 0));
        const valid = !!supplyQuantities && typeof supplyQuantities === "object" && !Array.isArray(supplyQuantities) &&
            Object.keys(supplyQuantities).every(kind => Object.hasOwn(supplyDefinitions, kind)) && purchases.every(purchase => purchase.valid);
        const totalPrice = purchases.reduce((total, purchase) => total + purchase.price, 0);
        const finitePrice = Number.isFinite(totalPrice);
        const price = finitePrice ? totalPrice : 0;
        const resourceCosts = {food: 0, water: 0};
        for (const purchase of purchases) if (purchase.resourceCost) resourceCosts[purchase.resource] += purchase.resourceCost;
        const incoming = Object.fromEntries(purchases.map(purchase => [purchase.id, purchase.pending + (purchase.valid ? purchase.quantity : 0)]));
        const canFund = resourceAvailable("money") && valid && finitePrice && Object.values(incoming).some(level => level > 0) && p.money.points.gte(price) &&
            Object.entries(resourceCosts).every(([resource, cost]) => p[resource].points.gte(cost));
        const canPrestige = isMoney ? canFund : festival.canHold;
        const start = settlementStart(isMoney ? incoming : p.civ.trade.active);
        const keep = scrollKeep();
        return {gain: canPrestige ? 1 : 0, canPrestige, keep, title: isMoney ? "Fund expedition" : "Hold festival", spent: amount(id),
            incoming: isMoney ? incoming : festival.bonus,
            supplyRows: isMoney ? supplyComparison(p.civ.trade.active, incoming) : [], resourceCosts, startingSettlement: start, price: isMoney ? price : 0, festival,
            resetText: "all lower-layer progress: Population to " + start.population + ", Food to " + start.food + ", Water to " + start.water + ", " + (keep.text ? "keep base housing, clear buildings, milestones, upgrades and equipment except listed Keeps" : "housing to " + start.shelter + ", upgrades, materials, milestones, equipment and huts cleared") + "; " + (keep.organization ? "Organization restarts at " + keep.organization + ", Craft" : "Craft/Organization amounts, best/total") + ", construction, trips and staffing cleared; all remaining " + (isMoney ? "Money" : "Time") + " spent; caravans recalled without payout; challenge clock and newly earned Time restart" +
                (activeClasses(p).length ? "; running classes end without Study" : ""),
            keepText: "supply unlocks, active supplies, the other branch's currency and active bonus, completed challenge levels" +
                (p.civ.school.founded ? ", School, classrooms, Study and Knowledge" : "") +
                (keep.text ? ", " + keep.text : "") + "; re-earn Organization milestone 10 for Money and Time actions"};
    }
    function resetLowerLayers(keep, clearMoneyTime = false) {
        const p = player(), fresh = defaults();
        const trade = clearMoneyTime ? fresh.trade : p.civ.trade;
        const festival = clearMoneyTime ? fresh.festival : p.civ.festival;
        // Each completed season represents one Festival. Restore access with fresh strength.
        if (clearMoneyTime) {
            for (const season of keep.seasons) {
                festival.started[season.id] = true;
                festival.levels[season.id] = 1;
                festival.runs++;
            }
            for (const [id, level] of Object.entries(keep.calendar)) {
                festival.started[id] = true;
                festival.levels[id] = level;
                festival.runs += level;
            }
        }
        const old = p.civ, orders = fresh.offices;
        for (const [id,definition] of Object.entries(tradeUpgradeDefinitions)) {
            if (definition.administrative || (id === "caravan-office" && keep.milestones.quartermasters)) trade.upgrades[id] = old.trade.upgrades[id];
        }
        orders.reserve = old.offices.reserve;
        if (keep.milestones.registrars) orders.classes = old.offices.classes;
        if (keep.milestones.architects) {
            orders.project = old.offices.project;
            for (const key of ["workQueue","laborerCrews"]) fresh.improvements[key] = old.improvements[key];
            if (fresh.improvements.laborerCrews) fresh.laborers = 0;
        }
        if (keep.milestones.orders) for (const key of [...orderKeys,"project","foodReserve","timeReserve"]) orders[key] = old.offices[key];
        if (trade.upgrades.census) orders.census = staffingGoals(old);
        const supplies = settlementStart(trade.active);
        const resetIds = ["food", "water", "shelter", "craft", "organization"];
        if (clearMoneyTime) resetIds.push("money", "freeTime");
        for (const id of resetIds) {
            const start = id === "organization" ? keep.organization :
                id === "shelter" ? startingSettlement.shelter : ["food", "water"].includes(id) ? supplies[id] : 0;
            Object.assign(p[id], {first: 0, unlocked: ["food", "water", "shelter"].includes(id), points: new Decimal(start), best: new Decimal(start), total: new Decimal(start),
                buyables: {}, clickables: {}, spentOnBuyables: new Decimal(0), upgrades: [], milestones: [], primeMiles: [], achievements: [], challenges: {}, activeChallenge: null, unlockOrder: 0, timePlayed: 0});
        }
        Object.assign(p.food, {sites: 0, storage: 0, routes: {gather: 0, hunt: 0, farm: 0}});
        Object.assign(p.water, {sites: 0, storage: 0});
        Object.assign(p.shelter, {homes: 0, comfort: 0});
        p.points = new Decimal(startingSettlement.population);
        for (const room of activeClasses(p)) stopClass(room);
        p.civ = {...fresh, trade, festival, school: p.civ.school};
        restoreScrollKeep(p, keep);
        awardDiscoveries(p);
        Object.assign(p.civ.trade.caravan, emptyCaravan());
        trimStaffing(p);
        p.civ.festival.elapsed = 0;
        p.civ.festival.earned = 0;
        syncResourceAccess(p);
    }
    function tierThreePrestige(id, supplyQuantities) {
        const plan = tierThreePreview(id, supplyQuantities);
        if (!plan.canPrestige) return false;
        const p = player();
        if (id === "money") {
            for (const [resource, cost] of Object.entries(plan.resourceCosts)) p[resource].points = p[resource].points.sub(cost);
            p.civ.trade.active = {...plan.incoming};
            p.civ.trade.pending = emptySupplies();
            p.civ.trade.runs++;
        } else {
            const festival = p.civ.festival;
            if (plan.festival.qualifies) {
                festival.levels[festival.challenge]++;
                festival.challenge = "";
                awardDiscoveries(p);
            }
            festival.bonus = plan.incoming;
            festival.runs++;
        }
        p[id].points = new Decimal(0);
        resetLowerLayers(plan.keep);
        p.civ.message = plan.title + " complete. Lower layers restart; the other branch is preserved.";
        return true;
    }
    function startFestivalChallenge(id) {
        const target = challengeView(id);
        if (!target?.canStart) return false;
        player().freeTime.points = new Decimal(0);
        player().civ.festival.challenge = id;
        player().civ.festival.started[id] = true;
        resetLowerLayers(scrollKeep());
        player().civ.message = target.name + " level " + (target.level + 1) + " started. Fresh Time run; previous Festival bonus retained.";
        return true;
    }
    function craftingGuildIncome() {
        if (!player().civ.trade.upgrades["crafting-guild"]) return null;
        const gain = prestigeGain("craft");
        const cap = 2 * gain * mathFactor("craftCap");
        const room = Math.max(0, cap - amount("craft"));
        return {cap, room, rate: room > 0 ? gain * mathFactor("calculus") * mathFactor("guild") / 100 : 0};
    }
    function passiveTimeRate() {
        // Above 10^42 Time the crystal quote is already at its per-reset limit.
        // Bound the feedback from continuous Festivals before crediting a second.
        const beer = player().civ.ingredients.beer ? fireStatus().beerTime : 0;
        return Math.min(6e43, (1 + beer) * occupiedWorkers().availableWorkers * mathFactor("calculus") * mathFactor("time") *
            (owns("monument") ? 1 + monumentBonus() : 1) * seasonalEffects().timeProduction *
            [1,100,1e6,1e12][age("freeTime")] * (age("organization") >= 2 ? 2 : 1) *
            speed("freeTime") * factor("Time"));
    }
    function advanceTierThree(seconds) {
        const guild = craftingGuildIncome();
        if (guild?.rate) addResource("craft", Math.min(guild.room, guild.rate * seconds));
        const p = player(), trip = p.civ.trade.caravan;
        if (resourceAvailable("freeTime")) {
            const earned = passiveTimeRate() * seconds / 60;
            addResource("freeTime", earned);
            p.civ.festival.earned = Math.min(amount("freeTime"), p.civ.festival.earned + earned);
        }
        p.civ.festival.elapsed += seconds;
        if (trip.remaining > 0) {
            trip.remaining = Math.max(0, trip.remaining - seconds * speed("money"));
            if (trip.remaining === 0) {
                addResource("money", trip.reward * commerceFactor());
                Object.assign(trip, emptyCaravan());
                p.civ.message = "Caravan returned. Money received; Merchants released.";
            }
        }
    }
    const knowledgeEffect = () => 1 + amount("education") * 0.12;
    const firingPercent = () => discovered("glazing") ? 10 : 5;
    const firingBonus = () => fireCapacity() * firingPercent();
    const metalExperience = () => player().civ.school.science.progress.metal;
    // One Bronze build is still one unit of Bronze working.
    const metalWeight = () => metalWeights[metalGrades.find(owns)] || 1;
    const bronzePercent = () => discovered("annealing") ? 40 : 20;
    const bronzeBonus = () => bronzePercent() / 100 * Math.sqrt(metalExperience() / 5);
    function productBonus(id) {
        const upgrade = upgradeForProduct[id];
        if (!upgrade || !owns(upgrade.id)) return 0;
        return upgrade.clay ? firingBonus() : 100 * bronzeBonus();
    }
    const productOutput = (id, base) => base * (100 + productBonus(id)) / 100;
    const copperPipeFlow = () => productOutput("copperPipes", 10) * equipmentLevel("copperPipes");
    const clayPipeFlow = () => productOutput("pipes", 5) * equipmentLevel("pipes");
    const waterFlow = () => personUpkeep() * 8 * knowledgeEffect() * (owns("fittings") ? 1 + fittingsBonus() : 1) +
        clayPipeFlow() + copperPipeFlow();
    function fireAvailable(data = player()) {
        return resourceMilestoneAvailable("organization", 3, data);
    }
    function fireTenderLimit(data) {
        const soleSurvivorInShortage = data.points.lte(1) && missingSurvivalSupplies(data).length > 0;
        return fireAvailable(data) && !soleSurvivorInShortage ? workerLimit(5, data) : 0;
    }
    function activeFireTenders(data) {
        return data.civ.fireTenders <= fireTenderLimit(data) ? data.civ.fireTenders : 0;
    }
    function activeCooks(data = player()) {
        return fireAvailable(data) && data.civ.cooks <= workerLimit(5, data) ? data.civ.cooks : 0;
    }
    const hearthStorage = () => owns("hearth") ? player().shelter.homes : 0;
    const fireCapacity = () => (10 + player().shelter.homes + hearthStorage()) * (chosen("sun") ? 10 : 1);
    const seedFactor = () => discovered("seeds") ? 1 + 0.1 * Math.sqrt(player().civ.harvests) : 1;
    const emptyRanch = () => ({herd: 2, workers: 0, target: 70, breed: "cattle"});
    const breeds = {cattle: "Cattle", sheep: "Sheep", goats: "Goats", oxen: "Oxen"};
    function configureRanch(key, value) {
        const c = player().civ;
        if (!discovered("husbandry")) return false;
        if (key === "workers") {
            if (!Number.isInteger(value) || value < 0 || value > workerLimit() ||
                value - c.ranch.workers > occupiedWorkers().availableWorkers) return false;
        } else if (key === "target") {
            if (!Number.isInteger(value) || value < 10 || value > 100) return false;
        } else if (key === "breed") {
            if (!discovered("breeding") || !Object.hasOwn(breeds, value)) return false;
        } else return false;
        c.ranch[key] = value;
        return true;
    }
    const grazingBonus = civ => 0.25 * Math.sqrt(civ.field.plots);
    const ranchCapacity = civ => Math.floor(10 * (1 + civ.equipment.hunting) *
        (1 + (civ.improvements.pastures ? grazingBonus(civ) : 0)));
    const breedingExperience = () => 1 + 0.01 * Math.sqrt(player().civ.school.science.progress.livestock);
    function ranchStatus() {
        const p = player(), {ranch, equipment: eq, ingredients} = p.civ;
        const capacity = ranchCapacity(player().civ);
        const specialization = 1 + 0.5 * breedingExperience();
        const target = Math.max(2, capacity * ranch.target / 100);
        const supported = Math.min(ranch.herd, 10 * ranch.workers);
        const demand = supported * (ranch.breed === "goats" ? 0.3 / (1 + breedingExperience()) : 0.3);
        const feed = Math.min(demand, amount("food") * ingredients.grain * 60);
        const growth = demand ? supported * 0.1 * feed / demand * (ranch.breed === "sheep" ? specialization : 1) : 0;
        const meat = 12 * yieldFactor("food") * (1 + 0.25 * p.food.routes.hunt) * 1.5 ** eq.butchery * (owns("bronzeKnives") ? 1 + bronzeTool("butchery") : 1) *
            (ranch.breed === "cattle" && discovered("breeding") ? specialization : 1) *
            seasonalEffects().foodProduction * knowledgeFactors(p).fieldcraft * mathFactor("arithmetic");
        return {...ranch, experience: breedingExperience(), capacity, targetCount: target, growth, feed, demand, meat, breeds,
            meatRate: ranch.herd >= target ? growth * meat : 0};
    }
    function advanceRanch(seconds) {
        const p = player(), c = p.civ;
        if (!discovered("husbandry") || !c.ranch.workers) return;
        const {feed, growth, meat, targetCount} = ranchStatus();
        const stock = amount("food"), shares = c.ingredients;
        const used = Math.min(stock * shares.grain, feed * seconds / 60);
        if (used > 0) {
            const remaining = Math.max(0, stock - used);
            p.food.points = new Decimal(remaining);
            if (remaining > 1e-8) {
                for (const id of Object.keys(shares)) {
                    const left = stock * shares[id] - (id === "grain" ? used : 0);
                    shares[id] = Math.max(0, left / remaining);
                }
            } else c.ingredients = {produce: 1, grain: 0, meat: 0};
        }
        const births = growth * seconds / 60;
        recordResearch("livestock", births);
        const herd = c.ranch.herd + births;
        c.ranch.herd = Math.min(herd, targetCount);
        deliverFood("meat", (herd - c.ranch.herd) * meat);
    }
    const recipes = [
        {id: "smoke", name: "Smoke", input: "meat", output: "smoked", fuel: true},
        {id: "mills", name: "Mill", input: "grain", output: "flour"},
        {id: "ovens", name: "Bake", input: "flour", output: "flatbread", fuel: true},
        {id: "vats", name: "Ferment", input: "grain", output: "beer"},
    ];
    const fermentationInputs = {beer: "grain", wine: "produce", bread: "flatbread"};
    function fermentationOptions() {
        return discovered("baking") && discovered("fermentation") ? ["bread", "beer", "wine"] : ["beer", "wine"];
    }
    function fermentationTarget() {
        const target = player().civ.fermentationTarget;
        return fermentationOptions().includes(target) ? target : "beer";
    }
    function recipeAvailable(id) {
        if (id === "smoke") return discovered("preservation");
        if (id === "vats") return owns("vats") && discovered("fermentation");
        return owns(id);
    }
    // Use starting stocks so a batch advances at most one stage per tick.
    function processingPlan(seconds = 1, fire = player().civ.fire) {
        const c = player().civ, stock = amount("food");
        const stages = [];
        const budget = activeCooks(player()) * seconds;
        for (const recipe of recipes) {
            if (!recipeAvailable(recipe.id)) continue;
            const output = recipe.id === "vats" ? fermentationTarget() : recipe.output;
            const input = recipe.id === "vats" ? fermentationInputs[output] : recipe.input;
            let limit = c.pausedStages[recipe.id] ? 0 : stock * (c.ingredients[input] || 0);
            if (recipe.id === "vats") limit = Math.min(limit, amount("water") * 10);
            stages.push({...recipe, input, output, limit, quantity: 0});
        }
        // Share both the available fuel and the crew evenly, redistributing unused capacity.
        function allocate(pool, capacity, key) {
            const ordered = pool.slice().sort((a,b) => a.limit - b.limit);
            ordered.forEach((stage, index) => {
                stage[key] = Math.min(stage.limit, capacity / (ordered.length - index));
                capacity -= stage[key];
            });
        }
        allocate(stages.filter(stage => stage.fuel), fire * 100, "limit");
        // Milling and brewing draw from the same starting Grain.
        allocate(stages.filter(stage => stage.input === "grain"), stock * (c.ingredients.grain || 0), "limit");
        allocate(stages, budget, "quantity");
        for (const stage of stages) {
            stage.fireCost = stage.fuel ? stage.quantity / 100 : 0;
            stage.waterCost = stage.id === "vats" ? stage.quantity / 10 : 0;
        }
        return stages;
    }
    function processingRate(id) {
        const stage = processingPlan().find(item => item.id === id);
        return rounded(stage?.quantity || 0) + " Food/s";
    }
    function advanceProcessing(seconds) {
        const p = player(), c = p.civ, stock = amount("food");
        if (!stock || !activeCooks(p)) return;
        const plan = processingPlan(seconds);
        for (const {input, quantity} of plan) {
            if (quantity) c.ingredients[input] = Math.max(0, (stock * c.ingredients[input] - quantity) / stock);
        }
        for (const {output, fireCost, waterCost, quantity} of plan) {
            if (!quantity) continue;
            c.ingredients[output] = (c.ingredients[output] || 0) + quantity / stock;
            if (fireCost) c.fire = Math.max(0, c.fire - fireCost);
            if (waterCost) p.water.points = p.water.points.sub(waterCost).max(0);
            if (output === "flour" || output === "flatbread") recordResearch(output, quantity);
        }
    }
    function toggleProcessing(id) {
        const stages = player().civ.pausedStages;
        if (!Object.hasOwn(stages, id) || !recipeAvailable(id)) return false;
        stages[id] = !stages[id];
        return true;
    }
    function toggleBrewing() {
        if (!recipeAvailable("vats")) return false;
        const options = fermentationOptions();
        const next = (options.indexOf(fermentationTarget()) + 1) % options.length;
        player().civ.fermentationTarget = options[next];
        return true;
    }
    // Shares stay constant on any proportional withdrawal, including spoilage.
    function deliverFood(ingredient, gain) {
        if (!gain) return;
        if (ingredient === "meat") recordResearch("meat", gain);
        const shares = player().civ.ingredients;
        const weight = gain / (amount("food") + gain);
        for (const id of Object.keys(shares)) shares[id] += ((id === ingredient ? 1 : 0) - shares[id]) * weight;
        addResource("food", gain);
    }
    const foods = {
        produce: {label: "Berries", foodGrowth: 0.5},
        grain: {label: "Grain", efficiency: 0.5},
        flour: {label: "Flour", efficiency: 0.5, tradeValue: 0.25},
        flatbread: {label: "Flatbread", efficiency: 0.5, tradeValue: 0.5, foodGrowth: 0.25},
        bread: {label: "Leavened bread", efficiency: 0.5, tradeValue: 1, foodGrowth: 0.5},
        wine: {label: "Wine", foodGrowth: 0.5, tradeValue: 2},
        beer: {label: "Beer", efficiency: 0.5, tradeValue: 2, beerTime: 0.5},
        meat: {label: "Meat", foodWork: 0.5},
        smoked: {label: "Smoked Meat", foodWork: 0.5, tradeValue: 1, preservation: 0.5},
    };
    const foodIds = Object.keys(foods);
    function foodQuality(cooks, suppliedFraction) {
        const base = cooks <= 5 ? [0, 20, 35, 47, 56, 63][cooks] : 63 + 21 * (1 - Math.pow(0.75, cooks - 5));
        const cooking = base / 100 * suppliedFraction * cookingBonusFactor();
        const quality = 1 + cooking;
        const totals = {quality, cooking, foodGrowth: 0, foodWork: 0, efficiency: 0, beerTime: 0, tradeValue: 0, preservation: 0};
        if (!amount("food")) return totals;
        const shares = player().civ.ingredients;
        for (const id of foodIds) {
            if (!shares[id]) continue;
            const scale = shares[id] * cooking;
            const food = foods[id];
            for (const key in food) if (key !== "label") totals[key] += food[key] * scale;
        }
        totals.preservation = Math.min(1, totals.preservation);
        return totals;
    }
    function foodMix(cooking) {
        const stock = amount("food"), shares = player().civ.ingredients;
        if (!stock) return [];
        return foodIds.filter(id => shares[id] > 0).map(id => {
            const share = shares[id], food = foods[id], effects = {};
            for (const key in food) if (key !== "label") effects[key] = food[key] * share * cooking;
            if (effects.preservation) effects.preservation = Math.min(1, effects.preservation);
            return {id, share, label: food.label, amount: stock * share, effects};
        });
    }
    function fireRisk(ratio, tenders) {
        const interval = ratio >= 1.5 ? 3 : ratio >= 1.25 ? 10 : ratio >= 1.1 ? 30 : 0;
        const state = interval === 3 ? "Inferno" : interval === 10 ? "Raging" : interval ? "Dangerous" :
            ratio > 1 ? "Overheating" : "Controlled";
        const exposed = !chosen("sun") && interval && tenders && player().points.gt(1);
        return {state, interval, countdown: exposed ? Math.ceil((1 - player().civ.fireExposure) * interval - 1e-9) : 0};
    }
    const bellowsFactor = () => (1 + (owns("bronzeBellows") ? bellowsBonus() : 0.5) * equipmentLevel("bellows")) *
        (owns("ironBellows") ? ironTool("bellows") : 1);
    function fireStatus() {
        const p = player(), maximum = fireCapacity(), fill = Math.min(1, p.civ.fire / maximum);
        const tenders = activeFireTenders(p);
        const factors = knowledgeFactors(p);
        const charcoalGain = owns("pits") ? charcoal(maximum, fill) : 0;
        const tenderBase = 0.5 + charcoalGain + 1.5 * fill * fill;
        const bellows = bellowsFactor();
        const gain = tenders * tenderBase * bellows * factors.hearth * factors.calculus *
            factor("Fire") * worldFactor("Fire") * (age("energy") ? 4 : 1) * (p.empire.champion ? 10 : 1);
        const foodBeforeModifiers = p.points.toNumber() * foodPerPerson;
        const baseFoodDemand = foodBeforeModifiers * personUpkeep() * seasonalEffects().foodConsumption / mathFactor("upkeep");
        const cooks = activeCooks(p);
        const consumption = cooks * (cooks + 3) / 8 * p.points.toNumber() / 30 * vesselDiscount();
        const burnoutThreshold = owns("insulation") ? threshold() : 30;
        const excessFire = Math.max(0, p.civ.fire - maximum);
        const burnout = chosen("sun") ? 0 : p.civ.fire ** 2 / 60 + excessFire +
            0.035 * Math.max(0, p.civ.fire - burnoutThreshold) ** 2;
        // Reserve natural burnout first, then fund Cooking from the remaining
        // stock and tender output. Rates describe the next one-second tick.
        const availablePerMinute = Math.max(0, p.civ.fire * 60 + gain - burnout);
        const suppliedFraction = consumption > 0 ? Math.min(1, availablePerMinute / consumption) : 1;
        const actualConsumption = consumption * suppliedFraction;
        const meals = foodQuality(cooks, suppliedFraction);
        return {available: fireAvailable(), current: p.civ.fire, maximum, fill, gain, bellowsFactor: bellows, tenderBase, charcoalGain, burnoutThreshold, consumption, actualConsumption, burnout,
            net: gain - Math.min(burnout, p.civ.fire * 60 + gain) - actualConsumption,
            tenders, tenderLimit: fireTenderLimit(p), foodBeforeModifiers, baseFoodDemand, ...meals, foodDemand: baseFoodDemand / (1 + meals.efficiency),
            risk: fireRisk(p.civ.fire / maximum, tenders),
            cookingAvailable: fireAvailable(), fuelLimited: suppliedFraction < 1};
    }
    function setFireTenders(workers) {
        const p = player();
        if (!Number.isInteger(workers) || workers < 0 || workers > fireTenderLimit(p)) return false;
        const staffing = occupiedWorkers(p);
        if (workers - staffing.fireTenders > staffing.availableWorkers) return false;
        delete player().civ.offices.census.fireTenders;
        p.civ.fireTenders = workers;
        if (!workers) p.civ.fireExposure = 0;
        return true;
    }
    function setCooks(workers) {
        const p = player();
        if (!Number.isInteger(workers) || workers < 0 || workers > workerLimit() || (workers > 0 && !fireAvailable()) ||
            workers - occupiedWorkers().cooks > occupiedWorkers().availableWorkers) return false;
        delete player().civ.offices.census.cooks;
        p.civ.cooks = workers;
        return true;
    }
    /** Use the same funded upkeep quoted by supply() for this simulation tick.
     * Cooking works while people eat, independently of Food expeditions. */
    function advanceFire(seconds, status) {
        const p = player(), minutes = seconds / 60;
        const available = Math.max(0, p.civ.fire + (status.gain - status.burnout) * minutes);
        const consumed = Math.min(available, status.consumption * minutes);
        recordResearch("fire", status.gain * minutes);
        recordResearch("fuel", consumed);
        p.civ.fire = available - consumed;
        // Carry fractional exposure across danger bands. Cooling or withdrawing the crew ends it.
        const risk = status.risk;
        p.civ.fireExposure = risk.countdown ? p.civ.fireExposure + seconds / risk.interval : 0;
        if (p.civ.fireExposure >= 1 - 1e-9) {
            p.civ.fireExposure = 0;
            p.civ.fireTenders--;
            p.points = p.points.sub(1);
            p.civ.growth = 0;
            releaseUnavailableWorkers(p, true);
            p.civ.message = "A Fire tender died in the " + risk.state.toLowerCase() + " Fire.";
        }
    }
    function hearthBenefits() {
        const enabled = owns("hearth");
        return {enabled, storage: hearthStorage()};
    }
    const storageBase = {food: 100, water: 50};
    const containerSize = id => productOutput(id, containerCapacity[id]);
    const containerStorage = id => containerSize(id) * equipmentLevel(id);
    const cellarStorage = () => owns("rootCellars") ? 5 * player().shelter.homes : 0;
    const storageCapacity = () => ({food: (storageBase.food + cellarStorage() + containerStorage("foodBaskets") + containerStorage("foodJars") +
        containerStorage("copperFoodVessels")) * seasonalEffects().foodStorage * mathFactor("storage") * storageFactor("food"),
        water: (storageBase.water + containerStorage("water-storage") + containerStorage("jars") + containerStorage("copperWaterVessels")) * mathFactor("storage") * storageFactor("water")});
    function missingSurvivalSupplies(data) {
        return ["food", "water"].filter(id => data[id].points.lte(0));
    }
    function shortageStatus() {
        const p = player(), state = p.civ.shortage;
        const resources = missingSurvivalSupplies(p);
        const graceFor = id => 10 * (owns(id === "food" ? "rationing" : "waterReserves") ? 2 : 1);
        const grace = resources.length ? Math.min(...resources.map(graceFor)) : 10;
        const decay = 0.8;
        const minimum = 2;
        const interval = state.losses ? Math.max(minimum, grace * Math.pow(decay, state.losses)) : grace;
        return {active: resources.length > 0, resources: resources.map(id => names[id]), grace, decay, minimum, interval,
            elapsed: state.elapsed, losses: state.losses, remaining: Math.max(0, interval - state.elapsed),
            progress: Math.min(1, state.elapsed / interval), lastSurvivor: p.points.lte(1)};
    }
    // Reduce the saved settings themselves. A later unlock or returning crew
    // must never silently reinstate workers or orders that no longer fit.
    function trimStaffing(p) {
        const c = p.civ;
        c.councilScale = Math.min(c.councilScale, councilAvailable(p) ? councilWorkerCap(p) : 0);
        const limit = workerLimit(5, p);
        // Water already in transit keeps its crew. Laborers work at the live limit.
        c.ranch.workers = Math.min(c.ranch.workers, limit);
        c.farmers = Math.min(c.farmers, c.improvements.farming ? limit : 0);
        c.waterWorkers = Math.min(c.waterWorkers, limit);
        if (c.improvements.laborerCrews) c.laborers = Math.min(c.laborers, limit);
        c.fireTenders = Math.min(c.fireTenders, fireTenderLimit(p));
        c.cooks = Math.min(c.cooks, fireAvailable(p) ? limit : 0);
        c.trade.merchants = Math.min(c.trade.merchants, limit);
        const rosters = milestoneBenefitAvailable("workRosters", p);
        for (const kind of ["food", "huts"]) {
            const queued = kind === "food" ? Object.values(c.actions).some(a => a.repeat) : c.hutRepeat > 0;
            c.overseers[kind] = Math.min(c.overseers[kind], rosters ? limit : queued ? 0 : 1);
        }
        for (const key of officeKeys) {
            if (c.offices[key]) c.offices[key] = institution(offices[key],p) ? Math.min(c.offices[key],limit) : 0;
        }
        if (c.trade.repeat > 5) c.trade.repeat = Math.min(c.trade.repeat,queueCapacity("quartermasters",p));
        if (c.offices.semesters) c.offices.semesters = Math.min(c.offices.semesters,queueCapacity("registrars",p));
        if (c.projectQueue.length > 5) c.projectQueue.splice(queueCapacity("architects",p));
        c.hutRepeat = Math.min(c.hutRepeat, 5 * (c.overseers.huts+c.offices.servants));
        for (const action of Object.values(c.actions)) action.repeat = Math.min(action.repeat, 5 * (c.overseers.food+c.offices.servants));
    }
    function workforce(p) {
        return Math.floor(p.points.toNumber() + mathValue("workers", p) + 1e-9);
    }
    function releaseUnavailableWorkers(p = player(), afterLoss = false, reservedCrew = 0) {
        const c = p.civ, returned = [];
        // At the final loss, free the survivor for recovery unless already
        // bringing supplies home. Do not cancel later manual assignments.
        const recovering = afterLoss && p.points.eq(1);
        const inTransit = recovering && Object.values(c.actions).some(action => action.workers === 1);
        const budget = recovering && !inTransit ? 0 : workforce(p) - reservedCrew;
        const deficit = () => Math.max(0, occupiedWorkers(p).laborUsed - budget);
        trimStaffing(p);
        if (!deficit()) return {returned, paused: false, overseerStopped: false, foremanStopped: false};
        // Manual orders use adjustable jobs before interrupting managers or paid crews.
        function releaseDirectJobs() {
            c.cooks = Math.max(0, c.cooks - deficit());
            c.fireTenders = Math.max(0, c.fireTenders - deficit());
            const before = c.laborers;
            if (reservedCrew && c.improvements.laborerCrews) c.laborers = Math.max(0, before - deficit());
            else if (deficit() && (c.project || c.improvements.laborerCrews)) c.laborers = 0;
            c.ranch.workers = Math.max(0, c.ranch.workers - deficit());
            c.farmers = Math.max(0, c.farmers - deficit());
            return before > 0 && !c.laborers;
        }
        let paused = false;
        if (reservedCrew) paused = releaseDirectJobs();
        for (const key of officeKeys) {
            if (reservedCrew && key === "quartermasters" && !c.trade.repeat && !c.offices.caravan) continue;
            c.offices[key] = Math.max(0,c.offices[key]-deficit());
        }
        trimStaffing(p);
        function releasePaidCrews() {
            for (const room of activeClasses(p).reverse()) {
                if (!deficit()) break;
                stopClass(room);
                returned.push("Classroom");
            }
            // An underway caravan is one indivisible job.
            if (deficit() && c.trade.caravan.remaining) {
                c.trade.repeat = 0;
                Object.assign(c.trade.caravan, emptyCaravan());
                c.trade.merchants = 0;
                returned.push("Caravan");
            }
        }
        if (!reservedCrew) releasePaidCrews();
        c.councilScale = Math.max(0, c.councilScale - deficit());
        trimStaffing(p);
        // Base tier: managers before direct jobs, Shelter before Food.
        const releaseManager = (kind, assigned) => {
            const count = Math.min(assigned, deficit());
            if (!count) return false;
            c.overseers[kind] -= count;
            trimStaffing(p);
            return !c.overseers[kind];
        };
        const foremanStopped = releaseManager("huts", occupiedWorkers(p).foremanWorkers);
        const overseerStopped = releaseManager("food", occupiedWorkers(p).overseerWorkers);
        if (!reservedCrew) paused = releaseDirectJobs();
        // Keep the closest Food return and Water until other supply crews run out.
        const food = ["gather", "hunt"].sort((a,b) => c.actions[b].remaining - c.actions[a].remaining);
        for (const id of [...food, "water"]) {
            if (!deficit()) break;
            if (!c.actions[id].workers) continue;
            clearTrip(c.actions[id]);
            if (!reservedCrew && id === "water") c.waterWorkers = 1;
            returned.push(actionNames[id]);
        }
        if (reservedCrew && deficit()) releasePaidCrews();
        return {returned, paused, overseerStopped, foremanStopped};
    }
    function advanceShortage(seconds) {
        const p = player(), state = p.civ.shortage;
        if (!shortageStatus().active) {
            if (state.elapsed || state.losses) p.civ.message = "Food and Water restored. The shortage countdown has reset.";
            state.elapsed = 0;
            state.losses = 0;
            return;
        }
        state.elapsed += seconds;
        while (p.points.gt(1) && state.elapsed + 1e-9 >= shortageStatus().interval) {
            state.elapsed = Math.max(0, state.elapsed - shortageStatus().interval);
            state.losses++;
            p.points = p.points.sub(1);
            p.civ.growth = 0;
            const released = releaseUnavailableWorkers(p, true);
            p.civ.message = "Shortage: Population fell to " + p.points.toString() + "." +
                (released.paused ? " Construction paused; progress kept." : "") +
                (released.overseerStopped ? " Food repeat orders switched off to release the Overseer." : "") +
                (released.foremanStopped ? " Hut repeat orders switched off to release the foreman." : "") +
                (released.returned.length ? " Returned crews: " + released.returned.join(", ") + "." : "");
        }
        if (p.points.lte(1)) state.elapsed = Math.min(state.elapsed, shortageStatus().interval);
    }
    function setLaborers(workers) {
        const p = player();
        if (!owns("laborerCrews") || !Number.isInteger(workers) ||
            workers < 0 || workers > workerLimit() || workers > p.civ.laborers + occupiedWorkers().availableWorkers) return false;
        // Active projects already pause at zero. Only an unpaid queue head needs
        // a separate opt-out so a later tick can distinguish it from waiting for staff.
        p.civ.queueHeadPaused = workers === 0 && !p.civ.project && p.civ.projectQueue.length > 0;
        delete player().civ.offices.census.laborers;
        p.civ.laborers = workers;
        return true;
    }
    function resumeConstruction() {
        const p = player();
        if (!p.civ.project || p.civ.laborers || occupiedWorkers().availableWorkers < p.civ.projectJobs) return false;
        p.civ.laborers = p.civ.projectJobs;
        return true;
    }
    function huntingCrew(base, level) {
        let workers = base;
        // Round each larger party up before planning the next tier. Stop once
        // a loaded extreme level exceeds any safely representable workforce.
        for (let tier = 0; tier < level; tier++) {
            workers = Math.ceil(workers * 1.5);
            if (!Number.isSafeInteger(workers)) return Infinity;
        }
        return workers;
    }
    function actionDefinition(id) {
        const base = actionBase[id];
        if (!base) return null;
        const p = player(), state = p.civ.actions[id];
        const routeAvailable = ["gather", "hunt"].includes(id);
        const routeMaximum = routeAvailable ? p.food.routes[id] : 0;
        const level = routeAvailable ? Math.min(p.civ.routeLevels[id] ?? routeMaximum, routeMaximum) : 0;
        let workers = base.workers;
        if (id === "water") workers = p.civ.waterWorkers;
        if (id === "hunt") {
            const largerCrew = huntingCrew(workers, level);
            workers = Number.isFinite(largerCrew) ? Math.max(1, Math.ceil(largerCrew / Math.pow(1.2, equipmentLevel("hunting")))) : largerCrew;
        }
        if (base.resource === "food" && owns("autonomousFood")) workers = 0;
        const unlocked = id !== "hunt" || (featureAvailable("hunting") && !discovered("husbandry"));
        let duration = base.duration;
        let yieldMultiplier = 1;
        if (id === "gather") {
            duration *= Math.pow(1.2, level);
            yieldMultiplier = Math.pow(1.5, level);
        } else if (id === "hunt") {
            duration /= Math.pow(1.1, equipmentLevel("hunting"));
            yieldMultiplier = Math.pow(2, level);
        } else {
            duration = Math.max(4, duration / (1 + level * 0.08));
            yieldMultiplier = 1 + level * 0.35;
        }
        duration /= workerSpeed();
        const toolBonus = id === "gather" ? Math.pow(1.5, equipmentLevel("digging")) :
            id === "hunt" ? Math.pow(1.5, equipmentLevel("butchery")) : 1;
        const carryingBonus = id === "water" ? ["water-storage", "jars", "copperWaterVessels"].reduce(
            (total, container) => total + containerCapacity[container] * Math.min(1, equipmentLevel(container)), 0) : 0;
        const productionFactor = base.resource === "food" ? seasonalEffects().foodProduction : seasonalEffects().waterProduction;
        const waterLoadMultiplier = id === "water" ? workers * (owns("buckets") ? 2 : 1) : 1;
        const reward = (base.reward + carryingBonus + mathValue("flatYield")) * waterLoadMultiplier * toolBonus * yieldMultiplier * knowledgeEffect() * productionFactor * yieldFactor(base.resource) *
            (base.resource === "food" ? knowledgeFactors(player()).fieldcraft : 1) * mathFactor("arithmetic") * mathFactor("yieldBonus") * mathFactor("probability");
        return {id, name: actionNames[id], ...base, workers, duration, reward, toolBonus, level, unlocked,
            automatic: false,
            repeatAvailable: base.resource === "food" && foodOrdersAvailable() && unlocked,
            repeatCap: repeatCap("food"), routeAvailable: routeAvailable && routeMaximum > 0, routeMaximum,
            repeatCanSet: state.repeat > 0 || occupiedWorkers().overseerWorkers > 0 || (occupiedWorkers().availableWorkers >= p.civ.overseers.food && p.points.gt(p.civ.overseers.food)),
            active: state.remaining > 0, remaining: state.remaining, crew: state.workers,
            progress: state.duration ? 1 - state.remaining / state.duration : 0,
            runningDuration: state.duration, runningReward: state.reward, jobs: state.jobs, repeat: state.repeat, completed: state.completed};
    }
    function orderStaffing(data) {
        if (!milestoneBenefitAvailable("workRosters", data)) return {food: 0, huts: 0};
        const c = data.civ;
        const staffed = (c.offices.gather || c.offices.hunt) && institution(80,data) && !c.offices.servants;
        return {food: staffed || Object.values(c.actions).some(action => action.repeat > 0) ? c.overseers.food : 0,
            huts: c.hutRepeat > 0 ? c.overseers.huts : 0};
    }
    function occupiedWorkers(p = player()) {
        const staffing = orderStaffing(p);
        const overseerWorkers = staffing.food;
        const foremanWorkers = staffing.huts;
        const workers = {food: overseerWorkers + p.civ.farmers + p.civ.ranch.workers, water: 0};
        for (const [id, action] of Object.entries(p.civ.actions)) {
            if (action.remaining > 0) workers[actionBase[id].resource] += action.workers;
        }
        const laborers = p.civ.project || p.civ.improvements.laborerCrews ? p.civ.laborers : 0;
        const fireTenders = activeFireTenders(p);
        const cooks = activeCooks(p);
        const merchants = p.civ.trade.caravan.workers;
        const schoolWorkers = activeClasses(p).reduce((total, room) => total + classWorkers(room), 0);
        const otherWorkers = workers.food + workers.water + laborers + foremanWorkers + fireTenders + cooks + merchants + schoolWorkers;
        const councilWorkers = councilAvailable(p) ? Math.min(p.civ.councilScale, councilWorkerCap(p)) : 0;
        const laborUsed = otherWorkers + councilWorkers + administrativeWorkers(p.civ);
        const spare = Math.max(0, p.points.toNumber() + mathValue("workers", p) - laborUsed);
        return {workers, overseerWorkers, foremanWorkers, laborers, fireTenders, cooks, merchants, schoolWorkers, councilWorkers, laborUsed, spare, availableWorkers: Math.floor(spare + 1e-9)};
    }
    function setWaterWorkers(workers) {
        if (!Number.isInteger(workers) || workers < 1 || workers > workerLimit()) return false;
        // This is the next crew selection; active trips retain their paid snapshot.
        player().civ.waterWorkers = workers;
        return true;
    }
    function canDispatch(id) {
        return dispatchAllowed(actionDefinition(id));
    }
    function dispatchAllowed(action) {
        return !!action && action.unlocked && !action.active && !action.automatic &&
            amount(action.resource) <= storageCapacity()[action.resource] && workforce(player()) >= action.workers;
    }
    // Repeats, automation and balance policies never interrupt another job.
    function dispatchIfFree(id) {
        const action = actionDefinition(id);
        return dispatchAllowed(action) && occupiedWorkers().availableWorkers >= action.workers && startTrip(action, 1);
    }
    function dispatch(id, requestedJobs = 1) {
        if (!Number.isInteger(requestedJobs) || requestedJobs < 1 || requestedJobs > 5 ||
            (requestedJobs > 1 && (id === "water" || !foodOrdersAvailable()))) return false;
        const definition = actionDefinition(id);
        if (!dispatchAllowed(definition)) return false;
        const jobs = definition.workers ? Math.min(requestedJobs, Math.floor(workforce(player()) / definition.workers)) : requestedJobs;
        return startTrip(definition, jobs);
    }
    function startTrip(definition, jobs) {
        const state = player().civ.actions[definition.id];
        const crew = definition.workers * jobs;
        const shortfall = crew - occupiedWorkers().availableWorkers;
        const released = shortfall > 0 ? releaseUnavailableWorkers(player(), false, crew) : null;
        state.remaining = definition.duration;
        state.duration = definition.duration;
        state.jobs = jobs;
        state.workers = crew;
        state.reward = definition.reward * jobs;
        player().civ.message = definition.name + ": " + jobs + " jobs started. " + crew + " workers assigned." +
            (released ? " Reassigned " + shortfall + "." : "") +
            (released?.paused && player().civ.project ? " Construction paused, progress kept." : "") +
            (released?.returned.length ? " Recalled: " + released.returned.join(", ") + "." : "");
        return true;
    }
    function clearTrip(state) {
        Object.assign(state, emptyAction(), {completed: state.completed});
    }
    function recall(id) {
        if (!actionBase[id] || !player().civ.actions[id].remaining) return false;
        const state = player().civ.actions[id];
        clearTrip(state);
        player().civ.message = actionNames[id] + " recalled. Workers are available; unfinished yield is lost.";
        return true;
    }
    function setRepeat(id, jobs) {
        const action = actionDefinition(id);
        if (!action || !Number.isInteger(jobs) || jobs < 0 || jobs > repeatCap("food") || id === "water") return false;
        if (jobs > 0 && (!action.repeatAvailable || !action.repeatCanSet)) return false;
        player().civ.actions[id].repeat = jobs;
        return true;
    }
    function setHutRepeat(jobs) {
        if (!Number.isInteger(jobs) || jobs < 0 || jobs > repeatCap("huts")) return false;
        if (jobs > 0 && (!hutOrdersAvailable() || player().points.lte(player().civ.overseers.huts) || (!player().civ.hutRepeat && occupiedWorkers().availableWorkers < player().civ.overseers.huts))) return false;
        player().civ.hutRepeat = jobs;
        return true;
    }
    function setRouteLevel(id, level) {
        const p = player();
        if (!Object.hasOwn(p.civ.routeLevels, id) || !Number.isSafeInteger(level) ||
            level < 0 || level > p.food.routes[id] || !actionDefinition(id).unlocked) return false;
        // Maximum follows newly purchased levels; lower selections remain fixed.
        // Dispatch owns immutable snapshots, so this only changes the next trip.
        p.civ.routeLevels[id] = level === p.food.routes[id] ? null : level;
        return true;
    }
    function setOverseers(kind, workers) {
        if (!["food", "huts"].includes(kind) || !Number.isInteger(workers) || workers < 0 || workers > workerLimit() ||
            (workers > 1 && !milestoneBenefitAvailable("workRosters")) || !(kind === "food" ? foodOrdersAvailable() : hutOrdersAvailable())) return false;
        const civ = player().civ;
        const occupied = kind === "food" ? occupiedWorkers().overseerWorkers : occupiedWorkers().foremanWorkers;
        if (occupied && workers - occupied > occupiedWorkers().availableWorkers) return false;
        civ.overseers[kind] = workers;
        trimStaffing(player());
        return true;
    }
    /** A bounded smoothstep, with an independently tunable input exponent. */
    function abundanceCurve(value, threshold, full, exponent) {
        if (full <= threshold) return 0;
        const normalized = Math.max(0, Math.min(1, (value - threshold) / (full - threshold)));
        const shaped = Math.pow(normalized, exponent);
        return shaped * shaped * (3 - 2 * shaped);
    }
    function growthAbundance(population, demand, storage) {
        const enabled = milestoneBenefitAvailable("abundance");
        function supplyBonus(id) {
            const curve = growthSettings[id];
            const resourceDemand = id === "food" ? fireStatus().foodDemand : demand * seasonalEffects().waterConsumption;
            const threshold = resourceDemand * curve.reserveSeconds / 60;
            const full = threshold + (storage[id] - threshold) * curve.fullSurplusFraction;
            return {bonus: enabled ? curve.maxBonus * abundanceCurve(amount(id), threshold, full, curve.exponent) : 0,
                threshold, full, maxBonus: curve.maxBonus, thresholdSeconds: curve.reserveSeconds,
                coverageSeconds: resourceDemand > 0 ? amount(id) / resourceDemand * 60 : Infinity};
        }
        const food = supplyBonus("food"), water = supplyBonus("water");
        const curve = growthSettings.shelter;
        const freePlaces = Math.max(0, housing() - population);
        const fillSeconds = Math.max(0, freePlaces - player().civ.growth) * growthSettings.secondsPerPerson;
        const shelter = {bonus: enabled ? curve.maxBonus * abundanceCurve(fillSeconds, curve.thresholdSeconds, curve.fullSeconds, curve.exponent) : 0,
            freePlaces, fillSeconds, maxBonus: curve.maxBonus, thresholdSeconds: curve.thresholdSeconds, fullSeconds: curve.fullSeconds};
        return {enabled, food, water, shelter, multiplier: 1 + food.bonus + water.bonus + shelter.bonus,
            maximumMultiplier: 1 + growthSettings.food.maxBonus + growthSettings.water.maxBonus + curve.maxBonus,
            secondsPerPerson: growthSettings.secondsPerPerson};
    }
    function hutGrowth() {
        const enabled = owns("chimneys");
        return {enabled, multiplier: 1 + (enabled ? Math.sqrt(player().shelter.homes) * growthSettings.hutGrowthBonus : 0)};
    }
    function firelightGrowth() {
        const enabled = owns("dancingFirelight");
        return {enabled, multiplier: 1 + (enabled ? 0.25 * Math.sqrt(Math.min(player().civ.fire, fireCapacity())) : 0)};
    }
    /** One derived ledger owns current upkeep, labor and growth inputs. */
    function supply() {
        const p = player(), population = p.points.toNumber(), labor = occupiedWorkers();
        const upkeep = personUpkeep() / mathFactor("upkeep");
        const demand = population * upkeep, storage = storageCapacity();
        const spoilage = {food: chosen("harvest") || age("food") >= 2 ? 0 : Math.max(0, amount("food") - storage.food), water: Math.max(0, amount("water") - storage.water)};
        const hearth = hearthBenefits();
        const season = seasonalEffects();
        const passiveProduction = {
            food: progression.location() === "bananas" ? population * 10 * yieldFactor("food") : 0,
            water: (owns("gravity") ? waterFlow() : age("water") ? 10 : 0) * season.waterProduction *
                knowledgeFactors(p).waterworks * mathFactor("calculus") * yieldFactor("water"),
        };
        const production = {...passiveProduction};
        if (p.civ.farmers) production.food += fieldStatus().rate * 60;
        const fire = fireStatus();
        spoilage.food *= 1 - fire.preservation;
        for (const [id, state] of Object.entries(p.civ.actions)) {
            if (state.remaining > 0) production[actionBase[id].resource] += state.reward / state.duration * 60;
        }
        const reserve = householdReserve();
        let bottleneck = "Growing";
        if (population >= housing()) bottleneck = "Shelter";
        else if (p.food.points.lt(reserve)) bottleneck = "Food reserves";
        else if (p.water.points.lt(reserve)) bottleneck = "Water reserves";
        return {population, upkeep, demand, consumption: {food: fire.foodDemand, water: demand * season.waterConsumption}, ...labor, fire, production, passiveProduction, hearth, storage, spoilage, reserve, bottleneck,
            abundance: growthAbundance(population, demand, storage), hutGrowth: hutGrowth(), firelightGrowth: firelightGrowth(), festivalGrowth: season.growth,
            growing: bottleneck === "Growing", support: housing(), capacity: production,
            efficiency: {food: 3 * knowledgeEffect(), water: 3.2 * knowledgeEffect()},
            idle: labor.spare, laborUsed: labor.laborUsed};
    }
    function needsSpring(id) {
        return (id === "pipes" || id === "copperPipes") && !owns("gravity");
    }
    function equipmentRequirement(id, stack) {
        if (equipmentLevel(id) >= equipmentCap()) return "All tiers complete.";
        const material = materialFor(id).id;
        if (!owns(material)) return "Learn " + improvementDefinitions[material].name + " in Craft.";
        for (const previous of stack.tiers.slice(0, stack.tiers.indexOf(id))) {
            if (equipmentLevel(previous) < equipmentCap()) return "Complete " + equipmentCap() + " " + buyableName(previous) + ".";
        }
        if (["jars", "foodJars", "pipes", ...copperStorageIds].includes(id) && !fireAvailable()) return "Reach Organization milestone 3 to unlock Fire.";
        if (needsSpring(id)) return "Buy Gravity-fed spring.";
        if (id === "clayPots" && !fireAvailable()) return "Needs Fire.";
        if (id === "sickles" && !owns("farming")) return "Buy Cultivated fields.";
        return "Needs its material and prerequisites.";
    }
    function equipmentProject(id) {
        const level = equipmentLevel(id);
        const stack = equipmentStacks.find(item => item.tiers.includes(id));
        const definition = id === "water-storage" ? {resource: "water", name: "Tightly woven baskets", costs: {craft: 0}} : improvementDefinitions[id];
        if (id === "hunting" && discovered("husbandry")) {
            const available = level < equipmentCap() && upgradeRequirementMet(id);
            return {id, resource: "food", name: "Fencing", stackName: "Ranch equipment", level, completed: level >= equipmentCap(),
                craftCost: 1, work: 12 * equipmentScale() ** level, available, tierCounts: "", effect: "+10 livestock capacity",
                description: "Enclose more grazing land.", requirement: available ? "" : equipmentRequirement(id, stack)};
        }
        const tier = stack.tiers.indexOf(id), craftCost = definition.costs.organization ? definition.costs.craft : materialFor(id).craftPerCopy;
        const effects = {
            bellows: "Fire per tender +50% per level (additive)",
            roofs: "+1 housing per hut per level.", bricks: "+2 housing per hut per level.",
            foodBaskets: "+40 Food storage per level", foodJars: "+" + containerSize("foodJars") + " Food storage per level",
            hunting: "Hunt speed ×1.1 · crew ÷1.2 per level",
            "water-storage": "+20 storage" + (level === 0 ? " · +20 carrying capacity" : ""), jars: "+" + containerSize("jars") + " storage" + (level === 0 ? " · +40 carrying capacity" : ""),
            copperFoodVessels: "+" + Number(containerSize("copperFoodVessels").toFixed(1)) + " Food storage per granary",
            copperWaterVessels: "+" + Number(containerSize("copperWaterVessels").toFixed(1)) + " Water storage per cistern" +
                (level === 0 ? " · +" + containerCapacity.copperWaterVessels + " carrying capacity" : ""),
            digging: "Gather yield ×1.5 per level", butchery: "Hunt yield ×1.5 per level",
            clayPots: "Cooking fuel ×0.75 per level", copperPots: "Fuel ×0.75 · Cooking quality bonus +25% per level",
            pipes: "Spring flow +" + productOutput("pipes", 5) + " Water/min per pipe.", copperPipes: "Spring flow +" + Number(productOutput("copperPipes", 10).toFixed(2)) + " Water/min per pipe.", copperAxes: "Construction speed ×2 per level",
        };
        if (houseIds.includes(id) && owns("storeys")) effects[id] = "+" + (houses[id] + houseBonus(player(), id)) + " housing before Urban planning";
        if (id === "bellows" && (owns("bronzeBellows") || owns("ironBellows"))) {
            effects[id] = "Tender output " + multiplier(bellowsFactor());
        }
        if (id === "butchery" && discovered("husbandry")) effects[id] = "Meat per animal ×1.5 per level";
        const descriptions = {
            bellows: improvementDefinitions.bellows.description,
            foodJars: "Each jar adds 80 base Food storage before firing bonuses. Earlier baskets keep their capacity.",
            hunting: "Each level makes new hunts 1.1 times faster and divides the bigger-game crew by 1.2. Round up to whole workers, minimum one. Yield is unchanged.",
            "water-storage": "Each basket adds 20 Water storage. Only the first also adds 20 to manual collection.",
            jars: "Each jar adds 40 base Water storage before firing bonuses. The first also adds 40 to manual collection.",
            copperFoodVessels: improvementDefinitions.copperFoodVessels.description,
            copperWaterVessels: improvementDefinitions.copperWaterVessels.description,
            copperPots: "Each vessel reduces Cooking fuel use by 25% and increases the Cooking quality bonus by 25%.",
            pipes: "Requires Gravity-fed spring. Each pipe adds 5 Water/min to spring flow before firing bonuses. Fire is paid once, with no ongoing fuel use.",
            copperPipes: "Requires Gravity-fed spring. Each pipe adds 10 Water/min before Bronze working. Clay pipes keep their bonus.",
            copperAxes: "Each copy doubles construction speed for Huts and Houses.",
        };
        const fireCost = definition.costs.fire || 0;
        const available = level < equipmentCap() && stack.tiers.slice(0, tier).every(previous => equipmentLevel(previous) >= equipmentCap()) && upgradeRequirementMet(id);
        const resource = ["water-storage", "jars"].includes(id) ? "water" : definition.resource;
        const completed = stack.tiers.reduce((total, item) => total + equipmentLevel(item), 0);
        return {id, resource, name: buyableName(id), stackName: stack.name, level, completed: level >= equipmentCap(), craftCost, fireCost, organizationCost: definition.costs.organization || 0, work: (id === "longhouse" ? 120 : 12) * Math.pow(equipmentScale(), completed),
            tierCounts: stack.tiers.filter(item => item !== id && equipmentLevel(item) > 0).map(item => buyableName(item) + ": " + equipmentLevel(item) + "/" + equipmentCap()).join(" · "),
            effect: id === "sickles" ? sickleEffect(level) : effects[id] ?? definition.effect, description: descriptions[id] ?? effects[id] ?? definition.description, available,
            requirement: available ? "" : equipmentRequirement(id, stack)};
    }
    function equipmentProjects(includeLocked = false) {
        return equipmentStacks.filter(stack => includeLocked || (stack.tiers !== houseIds || resourceMilestoneAvailable("organization", 8) || houseIds.some(id => equipmentLevel(id))) && stack.tiers.some(id => owns(materialFor(id).id)))
            .map(stack => {
                const next = stack.tiers.findIndex(id => equipmentLevel(id) < equipmentCap());
                const project = equipmentProject(stack.tiers[next < 0 ? stack.tiers.length - 1 : next]);
                return !project.available && next > 0 ? equipmentProject(stack.tiers[next - 1]) : project;
            });
    }
    function housingProject(tier = "") {
        const p = player(), equipment = p.civ.equipment;
        const counts = {basic: basicHuts(p.shelter.homes, equipment), roofs: equipment.roofs, bricks: equipment.bricks};
        const tiers = Object.keys(counts);
        let selectedTier = tier || tiers.find(id => counts[id] < equipmentCap()) || "bricks";
        const nextMaterial = {roofs: "crafting", bricks: "clay"}[selectedTier];
        if (!tier && nextMaterial && !owns(nextMaterial) && tiers.indexOf(selectedTier) > 0) {
            selectedTier = tiers[tiers.indexOf(selectedTier) - 1];
        }
        const craftCost = selectedTier === "basic" ? 0 : materialFor(selectedTier).craftPerCopy;
        const housingPerCopy = {basic: 4, roofs: 5, bricks: 6}[selectedTier];
        const name = {basic: "Build a new hut", roofs: "Build a thatched hut", bricks: "Build a brick hut"}[selectedTier];
        const material = {basic: "", roofs: "crafting", bricks: "clay"}[selectedTier];
        const available = featureAvailable("huts") && counts[selectedTier] < equipmentCap() && (!material || owns(material));
        return {id: "shelter-home", resource: "shelter", name, stackName: "Huts", tier: selectedTier, housingPerCopy, level: counts[selectedTier],
            available, completed: counts[selectedTier] >= equipmentCap(), craftCost, fireCost: selectedTier === "basic" ? 0 : (improvementDefinitions[selectedTier].costs.fire || 0), remaining: Math.max(0, equipmentCap() - counts[selectedTier]),
            tierCounts: [["basic", "Basic huts"], ["roofs", "Thatched huts"], ["bricks", "Brick huts"]]
                .filter(([id]) => id === selectedTier || counts[id] > 0).map(([id, label]) => label + ": " + counts[id] + "/" + equipmentCap()).join(" · "),
            effect: "+" + housingPerCopy + " housing for this hut",
            description: "+" + housingPerCopy + " housing for this hut. Existing huts keep their capacity. Owned: " + p.shelter.homes + ".",
            requirement: available ? "" : counts[selectedTier] >= equipmentCap() ? "All tiers complete." : material ? "Learn " + improvementDefinitions[material].name + " in Craft." : "Needs Organization milestone 1.",
            work: 16 * (owns("wattleDaub") ? 0.8 : 1) * Math.pow(owns("lashings") ? 1.25 : 1.35, p.shelter.homes) * (p.civ.preparedHut && p.civ.project === "shelter-home" ? 0.75 : 1)};
    }
    function projects(id, includeLocked = false) {
        if (!["food", "water", "shelter", "fire"].includes(id)) return [];
        const p = player(), work = (base, level) => base * Math.pow(equipmentScale(), level);
        const equipment = equipmentProjects(includeLocked).filter(item => item.resource === id);
        if (id === "food" && (includeLocked || resourceMilestoneAvailable("organization", 2))) return [
            {id: "gather-tools", effect: "Time 1.2× · yield 1.5× / level", name: buyableNames["gather-tools"], organizationRequired: 2 + p.food.routes.gather,
                description: "Each level multiplies trip time by 1.2 and yield by 1.5; crew unchanged.", work: work(14, p.food.routes.gather)},
            {id: "hunt-tools", effect: "Crew 1.5× · yield 2× / level", name: buyableNames["hunt-tools"], organizationRequired: 2 + p.food.routes.hunt,
                description: "Each level multiplies crew by 1.5, rounded up, and yield by 2; trip time unchanged.", work: work(14, p.food.routes.hunt)},
        ].map(project => {
            if (project.id === "hunt-tools" && discovered("husbandry")) {
                project.name = "Larger livestock";
                project.effect = "+25% Meat per animal";
                project.description = "Raise larger livestock for butchering.";
            }
            const level = p.food.routes[project.id.split("-")[0]], cap = equipmentCap();
            return {...project, level, stackName: project.name, available: level < cap,
                tierCounts: ""};
        }).concat(equipment);
        if (id === "shelter" && (includeLocked || featureAvailable("huts"))) return [
            housingProject(),
        ].concat(equipment);
        return equipment;
    }
    function projectDefinition(id) {
        const project = id === "shelter-home" ? housingProject(player().civ.project === id ? player().civ.projectTier : "") : equipmentIds.includes(id) ? equipmentProject(id) :
            ["food", "shelter"].flatMap(resource => projects(resource, true)).find(item => item.id === id);
        if (project && player().civ.project === id && player().civ.projectRequiredWork > 0) return {...project, work: player().civ.projectRequiredWork};
        if (project && id === "shelter-home" && player().civ.project === id) {
            let work = 0;
            for (let job = 0; job < player().civ.projectJobs; job++) work += project.work * Math.pow(owns("lashings") ? 1.25 : 1.35, job);
            return {...project, work, name: player().civ.projectJobs + " hut-building jobs"};
        }
        return project;
    }
    /** Show available purchases or the last built tier, without advertising locked tiers. */
    function projectViews(resource) {
        return projects(resource).flatMap(project => {
            let visible = project;
            if (project.available === false) {
                const stack = equipmentStacks.find(stack => stack.tiers.includes(project.id));
                if (stack) {
                    const builtTier = stack.tiers.findLast(id => equipmentLevel(id) > 0);
                    if (!builtTier) return [];
                    visible = equipmentProject(builtTier);
                } else if (project.id === "shelter-home") {
                    if (!player().shelter.homes) return [];
                    const equipment = player().civ.equipment;
                    let builtTier = "basic";
                    if (equipment.roofs > 0) builtTier = "roofs";
                    if (equipment.bricks > 0) builtTier = "bricks";
                    visible = housingProject(builtTier);
                } else if (!["gather-tools", "hunt-tools"].includes(project.id)) return [];
            }
            const canStart = visible.available !== false && canStartProject(visible.id);
            const canQueue = canQueueProject(visible);
            const willQueue = owns("workQueue") && (!!player().civ.project || player().civ.projectQueue.length > 0 || !canStart);
            return [{...visible, queueSpace: canQueue ? queueSpace(visible) : 0, work: visible.work / mathFactor("workCost"), maxLevel: visible.maxLevel ?? equipmentCap(), canStart, canQueue, willQueue,
                canBuild: willQueue ? canQueue : canStart}];
        });
    }
    function projectResource(id, project) {
        const prefix = id.split("-")[0];
        return equipmentIds.includes(id) ? project.resource : Object.hasOwn(actionBase, prefix) ? actionBase[prefix].resource : prefix;
    }
    function remainingProjectLevels(project) {
        return project.remaining ?? Math.max(0, equipmentCap() - project.level);
    }
    function queueSpace(project) {
        const p = player();
        if (!owns("workQueue") || p.civ.projectQueue.length >= queueCapacity("architects") || project.available === false) return 0;
        const reserved = p.civ.projectQueue.filter(id => id === project.id).length +
            (p.civ.project === project.id ? p.civ.projectJobs : 0);
        return Math.max(0,Math.min(queueCapacity("architects") - p.civ.projectQueue.length,remainingProjectLevels(project) - reserved));
    }
    function canQueueProject(project) {
        return queueSpace(project) > 0;
    }
    function staffQueueHead() {
        const c = player().civ;
        if (!c.project && c.projectQueue.length && owns("laborerCrews") && !c.laborers &&
            !c.queueHeadPaused && !shortageStatus().active && occupiedWorkers().availableWorkers > 0) {
            c.laborers = 1;
        }
    }
    function queueProject(id, copies = 1) {
        if (!Number.isSafeInteger(copies) || copies < 1 || (copies > 1 && !institution(50))) return false;
        if (!Object.hasOwn(buyableNames, id) || ["roofs", "bricks"].includes(id)) return false;
        const project = projectDefinition(id);
        if (!project || !projects(projectResource(id, project)).some(item => item.id === id) || !canQueueProject(project)) return false;
        const c = player().civ;
        if (copies > queueSpace(project)) return false;
        for (let i=0;i<copies;i++) c.projectQueue.push(id);
        staffQueueHead();
        return true;
    }
    /** A card starts immediately when possible, otherwise appends to the unpaid FIFO queue. */
    function buyProject(id) {
        if (typeof id !== "string" || !Object.hasOwn(buyableNames, id) || ["roofs", "bricks"].includes(id)) return false;
        if (owns("workQueue") && (player().civ.project || player().civ.projectQueue.length || !canStartProject(id))) return queueProject(id);
        return startProject(id);
    }
    function removeQueuedProject(index) {
        const queue = player().civ.projectQueue;
        if (!Number.isInteger(index) || index < 0 || index >= queue.length) return false;
        queue.splice(index, 1);
        if (index === 0) {
            player().civ.queueHeadPaused = false;
            staffQueueHead();
        }
        return true;
    }
    function canStartProject(id) {
        if (["roofs", "bricks"].includes(id)) return false;
        const project = projectDefinition(id);
        const c = player().civ;
        const crewReady = age("craft") >= 2 || (owns("laborerCrews") && c.laborers > 0) ||
            (!c.queueHeadPaused && occupiedWorkers().availableWorkers >= 1);
        return !!project && projects(projectResource(id, project)).some(item => item.id === id) && !player().civ.project && crewReady &&
            (project.available === undefined || project.available) &&
            Number.isFinite(project.organizationRequired || 0) && amount("organization") >= (project.organizationRequired || 0) &&
            Number.isFinite(project.work) && Number.isFinite(project.craftCost || 0) && Number.isFinite(project.fireCost || 0) &&
            player().craft.points.gte(project.craftCost || 0) && player().civ.fire >= (project.fireCost || 0) && amount("organization") >= (project.organizationCost || 0);
    }
    function startProject(id, requestedJobs = 1, supervised = false) {
        const p = player();
        if (!Number.isInteger(requestedJobs) || requestedJobs < 1 || requestedJobs > hutBatchLimit ||
            (requestedJobs > 1 && (id !== "shelter-home" || !hutOrdersAvailable())) || !canStartProject(id)) return false;
        if (supervised && (id !== "shelter-home" || !hutOrdersAvailable() || !p.civ.hutRepeat)) return false;
        const project = projectDefinition(id);
        const jobs = Math.min(requestedJobs, owns("laborerCrews") || age("craft") >= 2 ? hutBatchLimit : occupiedWorkers().availableWorkers, project.remaining ?? 1);
        if (p.craft.points.lt((project.craftCost || 0) * jobs) || p.civ.fire < (project.fireCost || 0) * jobs) return false;
        if (project.fireCost) p.civ.fire -= project.fireCost * jobs;
        if (project.craftCost) p.craft.points = p.craft.points.sub(project.craftCost * jobs);
        if (project.organizationCost) {
            spendCost("organization", project.organizationCost);
            if (owns("districts")) updateHousing();
            syncResourceAccess(p);
            trimStaffing(p);
        }
        p.civ.preparedHut = id === "shelter-home" && supervised && milestoneBenefitAvailable("preparedMaterials");
        p.civ.project = id;
        p.civ.projectTier = id === "shelter-home" ? project.tier : "";
        p.civ.projectRequiredWork = 0;
        for (let job = 0; job < jobs; job++) p.civ.projectRequiredWork += project.work * Math.pow(owns("lashings") ? 1.25 : 1.35, job);
        p.civ.projectRequiredWork /= mathFactor("workCost") * workerSpeed() * (isHousingProject(id) ? seasonalEffects().construction : 1);
        if (p.civ.preparedHut) p.civ.projectRequiredWork *= 0.75;
        p.civ.projectWork = 0;
        p.civ.projectJobs = jobs;
        if (!owns("laborerCrews")) p.civ.laborers = age("craft") >= 2 ? 0 : jobs;
        else if (!p.civ.laborers && age("craft") < 2) p.civ.laborers = 1;
        if (progression.owns("work")) { completeProject(id); return true; }
        p.civ.message = project.name + " started. " + p.civ.laborers + (p.civ.laborers === 1 ? " Laborer assigned." : " Laborers assigned.") + (project.craftCost ? " Spent " + project.craftCost + " Craft; canceling will not refund it." : "") + (project.fireCost ? " Spent " + project.fireCost + " Fire; canceling will not refund it." : "");
        return true;
    }
    function cancelProject() {
        player().civ.project = "";
        player().civ.projectTier = "";
        player().civ.projectRequiredWork = 0;
        player().civ.preparedHut = false;
        player().civ.projectWork = 0;
        if (!owns("laborerCrews")) player().civ.laborers = 1;
        player().civ.projectJobs = 1;
        player().civ.message = "Project canceled. " + (owns("laborerCrews") ? "Laborers stay assigned; " : "Laborers released; ") + "spent resources are not refunded.";
    }
    function completeProject(id) {
        const name = projectDefinition(id).name, [resource, kind] = id.split("-");
        recordResearch("construction", player().civ.projectJobs);
        if (isHousingProject(id) && id !== "shelter-home") recordResearch("houses", 1);
        const material = materialFor(id)?.id;
        if (material === "copper") {
            recordResearch("copperTools", 1);
            const xp = metalWeight();
            recordResearch("metal", xp);
            if (xp >= metalWeights.bronze) recordResearch("bronzeTools", xp);
        }
        if (equipmentIds.includes(id)) {
            player().civ.equipment[id]++;
            if (isHousingProject(id)) updateHousing();
        } else if (kind === "tools") player().food.routes[resource]++;
        else if (kind === "home") {
            player().shelter.homes += player().civ.projectJobs;
            if (player().civ.projectTier !== "basic") player().civ.equipment[player().civ.projectTier] += player().civ.projectJobs;
            updateHousing();
        }
        player().civ.project = "";
        player().civ.projectTier = "";
        player().civ.projectRequiredWork = 0;
        player().civ.preparedHut = false;
        player().civ.projectWork = 0;
        if (!owns("laborerCrews")) player().civ.laborers = 1;
        player().civ.projectJobs = 1;
        player().civ.message = name + (owns("laborerCrews") ? " completed. Laborers stay assigned." : " completed. Laborers available.");
    }
    const costAmount = resource => resource === "fire" ? player().civ.fire : amount(resource);
    function spendCost(resource, cost) {
        if (resource === "fire") player().civ.fire -= cost;
        else player()[resource].points = player()[resource].points.sub(cost);
    }
    function upgradeRequirementMet(id) {
        if (techniques[id]) {
            const {research, material} = techniques[id];
            return discovered(research) && (!material || owns(material)) && (id !== "courtyards" || owns("storeys"));
        }
        if (improvementDefinitions[id]?.product && !improvementDefinitions[id].clay) return owns("bronze");
        if (improvementDefinitions[id]?.research) return discovered(improvementDefinitions[id].research);
        if (houseIds.includes(id) && !resourceMilestoneAvailable("organization", 8)) return false;
        if (id === "masonry" && !owns("copper")) return false;
        const row = materialFor(id);
        if (row && !owns(row.id)) return false;
        if ((id === "foodJars" || copperStorageIds.includes(id)) && !fireAvailable()) return false;
        if (id === "jars" && (!fireAvailable() || equipmentLevel("water-storage") < 1)) return false;
        if (id === "bricks" && !owns("roofs")) return false;
        if (id === "clayPots" && !fireAvailable()) return false;
        if (id === "copperPots" && !owns("clayPots")) return false;
        if (needsSpring(id)) return false;
        if (id === "pipes" && !fireAvailable()) return false;
        if ((id === "sickles" || id === "cropTending") && !owns("farming")) return false;
        return resourceMilestoneAvailable("organization", upgradeRequirement(id));
    }
    function upgradeView(id) {
        const item = improvementDefinitions[id];
        const available = owns(id) || (upgradeRequirementMet(id) && Object.keys(item.costs).every(id => resourceAvailable(id)));
        const superseded = false;
        const prerequisite = id === "jars" ? "Needs a completed Water basket and Fire." : id === "bricks" ? "Needs Thatched roofs." :
            id === "copperPots" ? "Needs Clay cooking pots." : id === "clayPots" ? "Needs Fire." : id === "sickles" ? "Needs Farming." : "Needs its material capability.";
        let effect = item.effect;
        if (available && techniques[id]) effect = item.description + "\n" + item.formula + "\nCurrently " + item.current() + ".";
        if (available && item.product) {
            const percent = item.clay ? firingBonus() : Number((100 * bronzeBonus()).toFixed(1));
            const target = item.clay ? "clay " + upgradeForProduct[item.product].label : improvementDefinitions[item.product].name.toLowerCase();
            const rule = item.clay
                ? "maximum achievable firing temperature.\n+" + firingPercent() + "% per Fire capacity."
                : "metalworking experience.\n+" + bronzePercent() + "% × √(metal XP this Tier 4 reset ÷ 5).";
            effect = "Upgrades " + target + " based on " + rule + "\nCurrently " + percent + "%.";
        }
        const {current, ...details} = item;
        return {id, ...details, scaling: !!current || !!item.product, effect, available, owned: owns(id), superseded,
            requirement: available ? "" : id === "masonry" ? "Learn Copper working." : prerequisite,
            canBuy: available && !owns(id) && Object.entries(item.costs).every(([key, cost]) => costAmount(key) >= cost),
            costText: Object.entries(item.costs).map(([key, cost]) => cost + " " + (key === "fire" ? "Fire" : names[key])).join(" · ") || "Free"};
    }
    // Compare the highest-ranked currency first; absent currencies cost zero.
    // Equal prices retain their authored order, including after purchase.
    const upgradeCurrencyPriority = ["education", "freeTime", "money", "organization", "craft", "fire", "water", "food"];
    function compareUpgradeCosts(first, second) {
        for (const currency of upgradeCurrencyPriority) {
            const difference = (first[currency] || 0) - (second[currency] || 0);
            if (difference) return difference;
        }
        return 0;
    }
    function materialRows() {
        return materialDefinitions.filter(row => !row.research || discovered(row.research)).map(row => upgradeView(row.id));
    }
    function upgrades(resource) {
        if (resource === "money") return [...Object.keys(supplyUnlockDefinitions).map(supplyUpgradeView), ...Object.keys(tradeUpgradeDefinitions).map(tradeUpgradeView).filter(row=>!row.administrative || row.owned || institution(25))].sort((a, b) => compareUpgradeCosts({money: a.cost}, {money: b.cost}));
        return Object.entries(improvementDefinitions).filter(([id, item]) => item.resource === resource && !materialItem(id) && !["overseer", "hutForeman"].includes(id))
            .map(([id]) => upgradeView(id)).filter(item => item.available).sort((a, b) => compareUpgradeCosts(a.costs, b.costs));
    }
    function buyUpgrade(id) {
        if (Object.hasOwn(tradeUpgradeDefinitions, id)) {
            const upgrade = tradeUpgradeView(id);
            if (!upgrade.canBuy) return false;
            player().money.points = player().money.points.sub(upgrade.cost);
            player().civ.trade.upgrades[id] = true;
            player().civ.message = upgrade.name + " purchased. Existing paid trips and supplies are unchanged.";
            return true;
        }
        if (Object.hasOwn(supplyUnlockDefinitions, id)) {
            const upgrade = supplyUpgradeView(id);
            if (!upgrade.canBuy) return false;
            player().money.points = player().money.points.sub(upgrade.cost);
            player().civ.trade.unlocks[upgrade.supply] = true;
            player().civ.message = upgrade.name + " unlocked. Choose supplies for the next expedition.";
            return true;
        }
        if (equipmentIds.includes(id)) return startProject(id);
        if (!Object.hasOwn(improvementDefinitions, id) || ["overseer", "hutForeman"].includes(id)) return false;
        const upgrade = upgradeView(id);
        if (!upgrade.canBuy) return false;
        for (const [resource, cost] of Object.entries(upgrade.costs)) spendCost(resource, cost);
        syncResourceAccess(player());
        trimStaffing(player());
        player().civ.improvements[id] = true;
        if (id === "vats") player().civ.fermentationTarget = fermentationOptions()[0];
        if (id === "laborerCrews" && !player().civ.project) {
            player().civ.laborers = 0;
            if (occupiedWorkers().availableWorkers > 0) player().civ.laborers = 1;
        }
        if (["joinery", "roofs", "bricks", "storeys", "courtyards", "districts"].includes(id) || owns("districts")) updateHousing();
        player().civ.message = upgrade.name + " purchased. Existing equipment counts and paid work were kept.";
        return true;
    }
    const seedPerPlot = 5;
    function emptyField(plots = 0) {
        return {elapsed: 0, plots, plan: Array(plots).fill(1), tended: 0, irrigated: false};
    }
    function seedPrice(field) {
        const paid = field.plan.slice(field.plots).filter(Boolean).length;
        return seedPerPlot * 2 ** (field.plots + paid);
    }
    function togglePlot(index) {
        const field = player().civ.field;
        if (!owns("farming") || !Number.isInteger(index) || index < 0 || index >= field.plan.length) return false;
        // Standing plots use their own Grain. Only unplanted additions change Food stores.
        if (index >= field.plots) {
            if (field.plan[index]) {
                player().food.points = player().food.points.add(seedPrice(field) / 2);
            } else {
                const cost = seedPrice(field);
                if (!Number.isFinite(cost) || player().food.points.lt(cost)) return false;
                spendCost("food", cost);
            }
        }
        field.plan[index] = field.plan[index] ? 0 : 1;
        return true;
    }
    function changePlots(delta) {
        const field = player().civ.field;
        if (!owns("farming")) return false;
        if (delta === -1) return togglePlot(field.plan.lastIndexOf(1));
        if (delta !== 1) return false;
        const skipped = field.plan.indexOf(0);
        if (skipped >= 0) return togglePlot(skipped);
        const cost = seedPrice(field);
        if (!Number.isFinite(cost) || player().food.points.lt(cost)) return false;
        spendCost("food", cost);
        field.plan.push(1);
        return true;
    }
    function setFarmers(workers) {
        const c = player().civ;
        if (!owns("farming") || !Number.isInteger(workers) || workers < 0 ||
            workers > workerLimit() || workers > c.farmers + occupiedWorkers().availableWorkers) return false;
        delete player().civ.offices.census.farmers;
        c.farmers = workers;
        return true;
    }
    function irrigationAvailable() {
        return owns("farming") && resourceMilestoneAvailable("organization", 15);
    }
    function householdReserve() {
        return Math.max(3, (player().points.toNumber() + 1) * personUpkeep() * 0.25);
    }
    function canIrrigate() {
        const field = player().civ.field;
        return irrigationAvailable() && field.elapsed >= 15 && field.elapsed < 40 &&
            !field.irrigated && player().water.points.gte(20 + householdReserve());
    }
    function irrigate() {
        if (!canIrrigate()) return false;
        player().water.points = player().water.points.sub(20);
        player().civ.field.irrigated = true;
        player().civ.message = "Irrigated this crop. Harvest yield +50%.";
        return true;
    }
    function fieldStatus() {
        const {field, farmers} = player().civ;
        const {elapsed, plots, plan, irrigated, tended} = field;
        const next = plan.filter(Boolean).length;
        const phase = elapsed < 15 ? "Planting" : elapsed < 40 ? "Growing" : "Harvest";
        const end = phase === "Planting" ? 15 : phase === "Growing" ? 40 : 60;
        const count = plots || next;
        const oxen = player().civ.ranch.breed === "oxen" && player().civ.ranch.workers ? Math.floor(player().civ.ranch.herd / 10) * breedingExperience() : 0;
        const labor = count ? workerSpeed() * (farmers + oxen) / count : 0;
        const speed = phase === "Growing" ? (chosen("sun") && chosen("harvest") ? 1 + farmers : 1) : phase === "Harvest" ? labor * mathFactor("harvest") * (owns("bronzeSickles") ? 1 + bronzeTool("sickles") : 1) * (owns("ironSickles") ? ironTool("sickles") : 1) / harvestTimeFactor(equipmentLevel("sickles")) : labor;
        const tending = tended / 25 * 0.1;
        const harvest = 30 * count * seedFactor() * (1 + tending) * (irrigated || chosen("sea") ? 1.5 : 1) * yieldFactor("food") * knowledgeEffect() *
            seasonalEffects().foodProduction * knowledgeFactors(player()).fieldcraft * mathFactor("arithmetic");
        const seeds = seedPerPlot * (plots ? plan.slice(0, plots).filter(Boolean).length : next);
        const price = seedPrice(field);
        return {phase, end, speed, farmers, elapsed, irrigated, plots, plan: plan.map(Boolean), next, price, seeds, tending,
            canSeed: Number.isFinite(price) && player().food.points.gte(price),
            remaining: speed ? Math.ceil((end - elapsed) / speed) : 0, harvest,
            rate: phase === "Harvest" ? (harvest - plots * seedPerPlot) * speed / 20 : 0,
            canIrrigate: canIrrigate()};
    }
    function advanceField(seconds) {
        const c = player().civ;
        if (!owns("farming")) return;
        while (seconds > 1e-9) {
            if (!c.field.plots && c.farmers) {
                const selected = c.field.plan.filter(Boolean).length;
                if (!selected) return;
                c.field = emptyField(selected);
            }
            const field = c.field;
            if (!field.plots || (!c.farmers && (field.elapsed < 15 || field.elapsed >= 40))) return;
            if (c.autoIrrigate && owns("sluice")) irrigate();
            const status = fieldStatus();
            const work = Math.min(seconds * status.speed, status.end - field.elapsed);
            if (status.phase === "Growing" && owns("cropTending")) field.tended += c.farmers * work;
            if (status.phase === "Harvest") {
                // Hold back seed as Grain comes in. Release unused seed at the boundary
                // so even last-second selection changes cannot spend a harvest twice.
                recordResearch("grain", status.harvest * work / 20);
                deliverFood("grain", (status.harvest - field.plots * seedPerPlot) * work / 20);
            }
            seconds -= work / status.speed;
            field.elapsed += work;
            if (field.elapsed >= status.end - 1e-9) field.elapsed = status.end;
            if (field.elapsed === 60) {
                deliverFood("grain", field.plots * seedPerPlot - status.seeds);
                c.harvests++;
                c.field = emptyField(status.next);
                if (c.ranch.herd > ranchCapacity(c)) {
                    const surplus = c.ranch.herd - ranchCapacity(c);
                    c.ranch.herd -= surplus;
                    deliverFood("meat", surplus * ranchStatus().meat);
                }
            } else if (field.elapsed === 15 && c.autoIrrigate && owns("sluice")) irrigate();
        }
    }
    function addResource(id, gain) {
        const data = player()[id];
        data.points = data.points.add(gain);
        data.total = data.total.add(gain);
        // Fractional prestige, Guild income and Calculus can combine to seven decimal places.
        if (id === "craft") {
            data.points = new Decimal(Math.round(data.points.toNumber() * 1e7) / 1e7);
            data.total = new Decimal(Math.round(data.total.toNumber() * 1e7) / 1e7);
        }
        data.best = data.best.max(data.points);
    }
    function advanceActions(seconds) {
        const p = player();
        for (const [id, state] of Object.entries(p.civ.actions)) {
            if (state.remaining <= 0) continue;
            state.remaining = Math.max(0, state.remaining - seconds);
            if (state.remaining > 0) continue;
            // Storage gates dispatch. Every crew delivers its quote before upkeep and spoilage.
            if (id === "water") addResource("water", state.reward);
            else deliverFood(id === "hunt" ? "meat" : "produce", state.reward);
            if (id === "water") recordResearch("water", state.reward);
            state.completed += state.jobs;
            Object.assign(state, {duration: 0, workers: 0, reward: 0, jobs: 0});
            p.civ.message = actionNames[id] + " completed. Full haul returned.";
        }
    }
    function foodRepeatFits(id) {
        const {gather, hunt} = player().civ.actions;
        // Active trips already quote the total for every job in their crew.
        const incoming = (gather.remaining ? gather.reward : 0) + (hunt.remaining ? hunt.reward : 0);
        return amount("food") + incoming + actionDefinition(id).reward <= storageCapacity().food;
    }
    function automaticOrders() {
        const p = player();
        // Drop capped orders. Leave temporarily blocked orders in place while later work runs.
        while (!p.civ.project && p.civ.projectQueue.length &&
            remainingProjectLevels(projectDefinition(p.civ.projectQueue[0])) === 0) {
            p.civ.projectQueue.shift();
            p.civ.queueHeadPaused = false;
        }
        const a = p.civ.offices;
        if (standing("construction") && !p.civ.projectQueue.length && !p.civ.project &&
            buyableLevel(a.project) < a.construction) queueProject(a.project);
        // Construction reserves its Laborer before Food takes remaining workers.
        if (!p.civ.project && (p.civ.projectQueue.length || p.civ.hutRepeat > 0) && !shortageStatus().active) {
            if (p.civ.projectQueue.length) {
                staffQueueHead();
                const index = p.civ.projectQueue.findIndex(id=>canStartProject(id));
                if (index >= 0 && startProject(p.civ.projectQueue[index])) p.civ.projectQueue.splice(index,1);
            } else if (p.civ.hutRepeat > 0 && (occupiedWorkers().foremanWorkers || a.servants) && startProject("shelter-home", 1, true)) p.civ.hutRepeat--;
        }
        if (!foodOrdersAvailable() || !(occupiedWorkers().overseerWorkers || a.servants)) return;
        const order = p.civ.priority === "food" ? ["hunt", "gather"] : ["gather", "hunt"];
        // Consume a queued repeat only after its single job actually starts.
        // Busy routes, blocked storage and unavailable crews leave the count intact.
        for (const id of order) {
            const action = p.civ.actions[id];
            if ((action.repeat || standing(id)) && !action.remaining && foodRepeatFits(id) && dispatchIfFree(id) && action.repeat) action.repeat--;
        }
    }
    /** Spend only eligible growth time. Birth boundaries recheck the curves and
     * limits, so later tuning can exceed one person per simulation second. */
    const growthRate = growth => (1 + growth.fire.foodGrowth) * factor("Growth") * worldFactor("Growth") * (chosen("fertility") ? 25 : 1) * growth.abundance.multiplier * growth.hutGrowth.multiplier * growth.firelightGrowth.multiplier * growth.festivalGrowth * knowledgeFactors(player()).growth * mathFactor("algebra") / growthSettings.secondsPerPerson;
    function advanceGrowth(seconds) {
        const p = player();
        let remaining = seconds;
        while (remaining > 1e-9) {
            const growth = supply();
            if (!growth.growing) return;
            if (progression.owns("growth")) {
                p.points = new Decimal(housing());
                p.civ.growth = 0;
                return;
            }
            const rate = growthRate(growth);
            const untilBirth = (1 - p.civ.growth) / rate;
            if (remaining + 1e-9 < untilBirth) {
                p.civ.growth += remaining * rate;
                return;
            }
            remaining = Math.max(0, remaining - untilBirth);
            p.points = p.points.add(1);
            p.civ.growth = 0;
            p.civ.message = "Your population has grown to " + p.points.toString() + ".";
        }
    }
    const isHousingProject = id => id === "shelter-home" || houseIds.includes(id);
    const axeSpeed = () => 2 ** (equipmentLevel("copperAxes") + (owns("bronzeAxes") ? bronzeTool("copperAxes") : 0));
    const toolSpeed = () => (owns("foundations") ? 1 + mortarBonus() : 1) * (owns("ironAxes") ? ironTool("copperAxes") : 1);
    function buildingRate(p, meals) {
        const workSpeed = (1 + meals.foodWork) * (1 + amount("organization") * 0.15) * (owns("workSongs") ? 1.25 : 1);
        const constructionSpeed = isHousingProject(p.civ.project) ? axeSpeed() * (owns("constructionTools") ? 2 : 1) : 1;
        const factors = knowledgeFactors(p);
        const knowledgeSpeed = toolSpeed() * writingWork(p.civ, p.civ.project, p.civ.projectTier) * factors.geometry * mathFactor("engineering");
        return Math.max(p.civ.laborers, Number(age("craft") >= 2)) * workSpeed * constructionSpeed * knowledgeSpeed *
            (chosen("forge") ? 100 : 1) * speed("shelter") * factor("Construction") * (age("energy") >= 2 ? 5 : 1);
    }
    function step(seconds) {
        const p = player();
        releaseUnavailableWorkers(p);
        advanceTierThree(seconds);
        advanceClasses(seconds * speed("school") * (age("school") >= 2 ? 5 : 1));
        const fire = fireStatus();
        advanceFire(seconds * speed("energy"), fire);
        advanceActions(seconds);
        advanceField(seconds);
        advanceRanch(seconds);
        advanceProcessing(seconds);
        const before = supply(), minutes = seconds / 60;
        for (const id of ["food", "water"]) {
            const passive = before.passiveProduction[id];
            if (passive) addResource(id, passive * minutes);
            if (id === "water") recordResearch("water", passive * minutes);
            const consumption = id === "food" ? fire.foodDemand : before.consumption.water;
            p[id].points = p[id].points.sub((consumption + before.spoilage[id]) * minutes).max(0);
        }
        advanceShortage(seconds);
        if (p.civ.project && (p.civ.laborers || age("craft") >= 2)) {
            p.civ.projectWork += seconds * buildingRate(p,fire);
            if (progression.owns("work") || p.civ.projectWork >= projectDefinition(p.civ.project).work) completeProject(p.civ.project);
        }
        advanceGrowth(seconds);
        // A newly established Ranch cancels repeats before another Hunt can depart.
        awardDiscoveries(p);
        automaticOrders();
        // Dispatch only after this second's upkeep and existing work have reserved labor.
        // The normal guard makes repetition pause without spending when blocked.
        resumeCaravan();
        resumeSemester();
        restoreCensus();
        syncResourceAccess(p);
        progression.tick();
    }
    /** Persist the subsecond remainder so offline/online chunk sizes use the
     * same bounded one-second steps and never skip consumption or growth caps. */
    function advance(seconds) {
        if (!Number.isFinite(seconds) || seconds < 0) throw new Error("Expected finite nonnegative civilization seconds");
        const p = player();
        let remaining = p.civ.tickRemainder + seconds;
        while (remaining + 1e-9 >= 1) { if (p.empire.authority) progression.advance(step); else step(1);
            remaining -= 1; }
        p.civ.tickRemainder = Math.max(0, remaining);
    }
    const craftPopulationRequirement = 4;
    function prestigeGain(id) {
        if (["money", "freeTime"].includes(id)) return tierThreePreview(id).gain;
        if (id === "craft") {
            const population = player().points.toNumber();
            if (population < craftPopulationRequirement) return 0;
            return Math.round((1 + Math.floor(population / 2)) * mathFactor("statistics") *
                (chosen("forge") ? 100 : 1) * (age("craft") ? 5 : 1) * factor("Craft") * 100) / 100;
        }
        if (id === "organization") return organizationQuote().gain;
        return 0;
    }
    function organizationQuote() {
        const p = player(), math = p.civ.school.math;
        const surplus = p.points.toNumber() - organizationPopulationRequirement();
        const base = surplus < 0 ? 0 : p.civ.trade.upgrades["civic-administration"] ? 1 + Math.floor(surplus / 4) : 1;
        const bonus = math.carry + base * math.invested.numberTheory;
        const multiplier = (chosen("kings") ? 10 : 1) * (age("organization") ? 2 : 1) * factor("Organization");
        return {base, gain: base ? Math.max(1,Math.floor((base + Math.floor(bonus / 1000)) * multiplier)) : 0, carry: bonus % 1000};
    }
    function organizationPopulationRequirement() { return Math.ceil(4 * amount("organization") / mathFactor("requirement")); }
    function prestigeRequirements(id) {
        if (id === "organization" && mathKnown(player().civ.school.math, "numberTheory")) {
            return organizationPopulationRequirement() + " Population · Number Theory carries fractional gains";
        }
        if (id === "craft") return craftPopulationRequirement + " Population minimum · 1 Craft plus 1 per 2 people";
        return organizationPopulationRequirement() + " Population; " + (player().civ.trade.upgrades["civic-administration"] ? "+1 Organization per extra 4 Population" : "gain exactly 1 Organization");
    }
    /** The same prospective plan drives the UI, confirmation and reset. An
     * Organization reward earned by this prestige protects its buyables now. */
    function prestigePreview(id) {
        if (["money", "freeTime"].includes(id)) return tierThreePreview(id);
        const p = player(), gain = prestigeGain(id);
        const organizationTotal = amountTotal("organization") + (id === "organization" ? gain : 0);
        const organizationHeld = amount("organization") + (id === "organization" ? gain : 0);
        const kept = Object.fromEntries(Object.keys(buyableNames).map(buyable => [buyable, retention(buyable, organizationHeld)]));
        const retentionLevel = p.civ.trade.active.retention;
        const retainedBuyables = Object.fromEntries(Object.keys(kept).map(buyable =>
            [buyable, kept[buyable] ? buyableLevel(buyable) : Math.min(buyableLevel(buyable), retentionLevel)]));
        const retainedEquipment = Object.fromEntries(equipmentIds.map(buyable => [buyable, retainedBuyables[buyable] || 0]));
        // Apply supply retention before the separate hut and House allowances.
        const hutCounts = {basic: basicHuts(p.shelter.homes, p.civ.equipment), roofs: equipmentLevel("roofs"), bricks: equipmentLevel("bricks")};
        const retainedTiers = Object.fromEntries(Object.entries(hutCounts).map(([tier, count]) => [tier, Math.min(count, retentionLevel)]));
        // Independent allowances add after supply retention, without counting a hut twice.
        let shelterRemaining = owns("dryStone") ? Math.floor(organizationHeld / 2) : 0;
        let housesRemaining = owns("joinery") ? Math.floor(organizationHeld / 2) : 0;
        for (const id of houseIds) {
            const additional = Math.min(equipmentLevel(id) - retainedEquipment[id], housesRemaining);
            retainedEquipment[id] += additional;
            retainedBuyables[id] = retainedEquipment[id];
            housesRemaining -= additional;
        }
        for (const [tier, count] of Object.entries(hutCounts)) {
            const additional = Math.min(count - retainedTiers[tier], shelterRemaining);
            retainedTiers[tier] += additional;
            shelterRemaining -= additional;
        }
        retainedEquipment.roofs = retainedTiers.roofs;
        retainedEquipment.bricks = retainedTiers.bricks;
        const writingKeep = scrollKeep(retainedEquipment, retainedTiers.basic);
        retainedTiers.basic += writingKeep.basic;
        for (const [route, levels] of Object.entries(writingKeep.routes)) {
            const key = route + "-tools";
            retainedBuyables[key] = Math.max(retainedBuyables[key], levels);
        }
        Object.assign(retainedEquipment, writingKeep.equipment);
        Object.assign(retainedBuyables, writingKeep.equipment);
        retainedTiers.roofs = retainedEquipment.roofs;
        retainedTiers.bricks = retainedEquipment.bricks;
        const retainedHuts = Object.values(retainedTiers).reduce((total, count) => total + count, 0);
        retainedBuyables["shelter-home"] = retainedHuts;
        const retainedHousing = housingCapacity(retainedHuts, retainedEquipment, p, organizationHeld);
        const resetBuyables = Object.keys(kept).filter(resource => !kept[resource]);
        const keptBuyables = Object.keys(kept).filter(resource => kept[resource] || retainedBuyables[resource] > 0);
        const resetConstruction = !!p.civ.project && !kept[p.civ.project];
        const recalledActions = Object.keys(actionBase).filter(action => {
            if (!p.civ.actions[action].remaining) return false;
            if (action === "water") return false;
            return equipmentIds.some(buyable => retainedEquipment[buyable] < equipmentLevel(buyable)) ||
                (retainedBuyables[action + "-tools"] !== undefined && retainedBuyables[action + "-tools"] < p.food.routes[action]);
        });
        // Apply the same release order to a copy so the preview includes forced recalls.
        const next = copyStaffing(p.civ);
        for (const key of officeKeys) next.offices[key] = 0;
        next.ranch = emptyRanch();
        next.hutRepeat = next.fireTenders = next.cooks = next.farmers = 0;
        for (const action of Object.values(next.actions)) action.repeat = 0;
        for (const id of recalledActions) clearTrip(next.actions[id]);
        if (resetConstruction) next.project = "";
        const released = releaseUnavailableWorkers({...p, points: new Decimal(startingSettlement.population), civ: next});
        for (const id of Object.keys(actionBase)) {
            if (p.civ.actions[id].remaining && !next.actions[id].remaining && !recalledActions.includes(id)) recalledActions.push(id);
        }
        const recallTradeCaravan = p.civ.trade.caravan.remaining > 0 && !next.trade.caravan.remaining;
        const start = settlementStart();
        const reset = ["Population returns to " + startingSettlement.population, "stores restart at " + start.food + " Food / " + start.water + " Water", "growth, fields, Farmers, irrigation and shortage countdown", "stored Fire resets to 0; Fire tenders and Cooks released (0 assigned)", "Food and hut repeat orders switch off; Overseer and foreman released"];
        const ownedResetBuyables = resetBuyables.filter(buyable => buyable !== "shelter-home" && buyableLevel(buyable) > retainedBuyables[buyable]);
        reset.push(ownedResetBuyables.length ? "buyables: " + ownedResetBuyables.map(buyable => buyableName(buyable) + (retentionLevel ? " (" + buyableLevel(buyable) + " → " + retainedBuyables[buyable] + ")" : "")).join(", ") : "unprotected buyables (none currently owned)");
        if (p.shelter.homes > retainedHuts) reset.push((p.shelter.homes - retainedHuts) + " built huts");
        if (housing() !== retainedHousing) reset.push("housing capacity becomes " + retainedHousing);
        if (resetConstruction) reset.push("current construction progress");
        if (p.civ.projectQueue.length) reset.push("queued buyables");
        if (released.paused) reset.push("Laborers released, progress kept until Resume");
        if (next.councilScale < p.civ.councilScale) reset.push("Council workers reduced to " + next.councilScale);
        if (recallTradeCaravan) reset.push("Money caravan returns without Money payout or Food refund");
        if (activeClasses(p).length) reset.push("running classes end without Study");
        if (recalledActions.length) reset.push(recalledActions.map(action => actionNames[action]).join(", ") + " trips return without yield");
        const keep = ["material knowledge and permanent upgrades", "Craft, Organization and later resources"];
        if (writingKeep.text) keep.push(writingKeep.text);
        if (retainedHuts > 0) keep.push(retainedHuts + " built huts (" + buildingHousing(retainedHuts, {...retainedEquipment, longhouse: 0, roundhouse: 0, domus: 0}) + " housing)");
        if (retentionLevel) keep.push("retention supplies: up to " + retentionLevel + " of each buyable tier and route" + (owns("dryStone") || owns("joinery") ? ", plus Shelter upgrades" : ""));
        // The supply floor already describes ordinary retained copies. Only
        // list stronger milestone protection instead of repeating that inventory.
        const protectedBuyables = keptBuyables.filter(buyable => !Object.hasOwn(writingKeep.equipment, buyable) &&
            (!retentionLevel || (kept[buyable] && retainedBuyables[buyable] > retentionLevel)));
        if (protectedBuyables.length) keep.push("protected buyables: " + protectedBuyables.map(buyable => buyableName(buyable) + (retentionLevel ? " ×" + retainedBuyables[buyable] : "")).join(", "));
        if (p.civ.project && !resetConstruction) keep.push("current construction");
        return {gain, organization: id === "organization" ? organizationQuote() : null, writingKeep, retainedHousing, organizationTotal, organizationHeld, retainedHuts, retainedEquipment, retainedBuyables, kept, resetBuyables, keptBuyables, resetConstruction, recalledActions, recallTradeCaravan, startingSettlement: start,
            resetText: id === "organization" && chosen("kings") ? "nothing" : reset.join("; "),
            keepText: id === "organization" && chosen("kings") ? "all progress through Kings" : keep.join("; ")};
    }
    function prestige(id, supplyQuantities) {
        if (["money", "freeTime"].includes(id)) return tierThreePrestige(id, supplyQuantities);
        const plan = prestigePreview(id), gain = plan.gain;
        if (!gain) return false;

        if (plan.organization) player().civ.school.math.carry = plan.organization.carry;
        addResource(id, gain);
        if (id === "organization") progression.record();
        syncResourceAccess(player());
        player()[id].unlocked = true;
        if (id === "organization" && chosen("kings")) { refreshTown(); return true; }
        const p = player();
        if (milestoneBenefitAvailable("workRosters")) { p.civ.improvements.overseer = true; p.civ.improvements.hutForeman = true; }
        if (p.civ.trade.upgrades.census) p.civ.offices.census = staffingGoals(p.civ);
        for (const key of officeKeys) p.civ.offices[key] = 0;
        p.civ.offices.semesters = 0;
        for (const [buyable, level] of Object.entries(plan.retainedBuyables)) setBuyableLevel(buyable, level);
        p.shelter.homes = plan.retainedHuts;
        p.civ.equipment.roofs = plan.retainedEquipment.roofs;
        p.civ.equipment.bricks = plan.retainedEquipment.bricks;
        updateHousing();
        if (plan.resetConstruction) { p.civ.preparedHut = false; p.civ.project = ""; p.civ.projectTier = ""; p.civ.projectRequiredWork = 0; p.civ.projectWork = 0; p.civ.laborers = owns("laborerCrews") ? 0 : 1; p.civ.projectJobs = 1; }
        for (const action of plan.recalledActions) clearTrip(p.civ.actions[action]);
        p.points = new Decimal(startingSettlement.population);
        player().food.points = new Decimal(plan.startingSettlement.food);
        player().water.points = new Decimal(plan.startingSettlement.water);
        p.civ.shortage = {elapsed: 0, losses: 0};
        for (const action of Object.values(p.civ.actions)) action.repeat = 0;
        p.civ.hutRepeat = 0;
        p.civ.projectQueue = [];
        p.civ.queueHeadPaused = false;
        p.civ.fire = 0;
        p.civ.fireExposure = 0;
        p.civ.ingredients = {produce: 1, meat: 0, grain: 0};
        p.civ.farmers = 0;
        p.civ.field = emptyField(plan.writingKeep.plots);
        p.civ.harvests = 0;
        p.civ.fermentationTarget = "beer";
        p.civ.ranch = emptyRanch();
        p.civ.fireTenders = 0;
        p.civ.cooks = 0;
        releaseUnavailableWorkers();
        player().civ.growth = 0;
        awardDiscoveries(p);
        player().civ.message = names[id] + " increased by " + gain + ". " + (p.civ.trade.active.retention ? "Buyable retention applied. " : plan.resetBuyables.length ? "Unprotected buyables reset. " : "All buyables retained. ") +
            (plan.writingKeep.text || "The next Population requirement uses current held Organization.");
        return true;
    }
    function investments(id) {
        if (id === "education") return {money: 5 * Math.pow(1.6, amount(id)), freeTime: 2 * Math.pow(1.4, amount(id))};
        if (id === "culture") return {freeTime: 3 * Math.pow(1.4, amount(id)), craft: 1};
        return {};
    }
    function canInvest(id) {
        if (!["education", "culture"].includes(id) || !resourceAvailable(id) || !player()[id].unlocked) return false;
        return Object.entries(investments(id)).every(([resource, cost]) => costAmount(resource) >= cost);
    }
    function invest(id) {
        if (!canInvest(id)) return false;
        for (const [resource, cost] of Object.entries(investments(id))) player()[resource].points = player()[resource].points.sub(cost);
        addResource(id, 1);
        player().civ.message = id === "education" ? "Knowledge improves every worker's tools and techniques." : "Shared culture improves cooperation and reduces upkeep.";
        return true;
    }
    // Save validation must use its detached candidate, not the active player.
    function resourceAvailable(id, data = player()) {
        if (id === "fire" || id === "energy") return fireAvailable(data);
        if (Object.hasOwn(schools, id)) return schoolTierAvailable(data);
        if (["money", "freeTime"].includes(id)) return resourceMilestoneAvailable("organization", 10, data);
        return tier(id) <= 1;
    }
    function retainedRunEffects(id, data = player()) {
        if (id === "money") return data.civ.trade.runs > 0 || Object.values(data.civ.trade.upgrades).some(Boolean) || Object.values(data.civ.trade.active).some(level => level > 0) || Object.values(data.civ.trade.pending).some(level => level > 0);
        return id === "freeTime" && data.civ.festival.runs > 0;
    }
    function resourceVisible(id, data = player()) {
        if (Object.hasOwn(progression.nodes,id)) return progression.visible(id,data.empire);
        // Retained progress keeps the node visible. Seasonal preparation can start from a visible Time node.
        if (resourceAvailable(id, data) || retainedRunEffects(id, data)) return true;
        // Currency alone can accrue before the player starts either branch.
        if (id === "money") return data.civ.trade.caravan.remaining > 0;
        if (id === "freeTime") return !!data.civ.festival.challenge;
        const school = data.civ.school;
        if (id === "school") return school.founded;
        if (Object.hasOwn(subjects, id)) {
            if (id === "math" && (school.math.invested.arithmetic || school.math.unlockedThrough)) return true;
            return school[id].knowledge > 0 || (id === "writing" && Object.values(school.writing.library).some(Boolean));
        }
        return false;
    }
    function node(id) {
        if (Object.hasOwn(progression.nodes,id)) return progression.node(id);
        if (Object.hasOwn(schools, id)) return schoolNode(id);
        const p = player(), isEnergy = id === "energy", isPrestige = tier(id) === 1, isTierThree = ["money", "freeTime"].includes(id);
        const unlocked = (isTierThree && retainedRunEffects(id)) || resourceAvailable(id) && (tier(id) === 0 || isPrestige || isTierThree || p[id].unlocked);
        const colors = {energy:energyColor,food:"#4BDC13",water:"#31aeb0",shelter:"#c79b58",craft:"#f5b942",organization:"#b16fd6",money:"#f2cf54",freeTime:"#64d4f0",education:"#698df0",culture:"#e776b4"};
        const symbols = {energy:"E",food:"F",water:"W",shelter:"S",craft:"C",organization:"O",money:"$",freeTime:"T",education:"E",culture:"Cu"};
        const guild = id === "craft" ? craftingGuildIncome() : null;
        return {id, name: isEnergy ? "Energy" : names[id], color:colors[id], symbol:symbols[id], tier: tier(id), runAvailable: isTierThree && resourceAvailable(id), icon: icons[id], description: isEnergy ? "Manage Fire, Cooks and fuel." : descriptions[id], unlocked,
            value: isEnergy ? new Decimal(p.civ.fire) : p[id].points, unit: isEnergy ? "Fire" : id === "shelter" ? "housing" : id === "freeTime" ? "Time" :
                id === "money" ? "Money" : id === "organization" ? "Organization" : id === "education" ? "knowledge" : id === "culture" ? "influence" : "",
            requirement: isEnergy ? "Reach Organization 3 to unlock Fire." : isPrestige ? prestigeRequirements(id) : isTierThree ? "Reach Organization 10 to unlock " + names[id] + "." : "Earn 5 Money and 3 free hours in total",
            guildRate: guild?.rate ?? 0, guildCap: guild?.cap ?? 0,
            canPrestige: prestigeGain(id) > 0, prestigeGain: prestigeGain(id), prestigePreview: isPrestige || isTierThree ? prestigePreview(id) : null,
            organizationMilestones: id === "organization" ? organizationMilestones() : [], organizationEarned: amountTotal("organization"), organizationHeld: amount("organization"),
            buyableRetention: buyableRetentionText(id),
            projects: projectViews(id), upgrades: upgrades(id),
            actions: Object.keys(actionBase).filter(key => actionBase[key].resource === id && (actionDefinition(key).unlocked || player().civ.actions[key].remaining > 0)).map(key => ({...actionDefinition(key), canDispatch: canDispatch(key)})),
            costs: Object.entries(investments(id)).map(([resource, cost]) => ({resource, name: names[resource], cost})), canInvest: canInvest(id)};
    }
    // Only copy mutable staffing branches for slider and prestige previews.
    function copyStaffing(source) {
        return {...source, offices: {...source.offices}, projectQueue: [...source.projectQueue], ranch: {...source.ranch}, trade: {...source.trade, caravan: {...source.trade.caravan}}, overseers: {...source.overseers},
            school: {...source.school, classrooms: Object.fromEntries(
                Object.entries(source.school.classrooms).map(([id, room]) => [id, {...room}]))},
            routeLevels: {...source.routeLevels},
            actions: Object.fromEntries(Object.entries(source.actions).map(([id, action]) => [id, {...action}]))};
    }
    function previewSelection(apply) {
        const current = player(), civ = copyStaffing(current.civ);
        const preview = createCivilizationRules({saveState: {player: {...current, civ}}});
        return apply(preview) ? {civ, summary: preview.summary()} : null;
    }
    // Track continuous income only. Trips pay once on arrival, including queued trips.
    function trackerFacts(s, processing) {
        const processFire = processing.reduce((sum, stage) => sum + stage.fireCost, 0) * 60;
        const processWater = processing.reduce((sum, stage) => sum + stage.waterCost, 0) * 60;
        const p = player();
        const flows = {};
        for (const id of ["food", "water"]) {
            const room = s.storage[id] - amount(id);
            const ranch = id === "food" && discovered("husbandry") ? ranchStatus() : null;
            const passive = s.passiveProduction[id] + (id === "food" && p.civ.farmers ? fieldStatus().rate * 60 : 0)
                + (ranch ? ranch.meatRate - ranch.feed : 0);
            const net = Math.max(-amount(id) * 60, passive - s.consumption[id] - s.spoilage[id] - (id === "water" ? processWater : 0));
            flows[id] = {room, passive, net};
        }
        return {flows, storageBase, axeSpeed: axeSpeed(), toolSpeed: toolSpeed(),
            monumentFactor: owns("monument") ? 1 + monumentBonus() : 1, springFactor: owns("fittings") ? 1 + fittingsBonus() : 1,
            housePlaces: Object.fromEntries(houseIds.map(id => [id, houses[id] + houseBonus(p, id)])),
            urbanFactor: owns("districts") ? 1 + urbanBonus(amount("organization")) : 1, clayPipeFlow: clayPipeFlow(), copperPipeFlow: copperPipeFlow(),
            equipmentNames: Object.fromEntries(productUpgrades.map(({product}) => [product, buyableName(product)])),
            productBonuses: Object.fromEntries(productUpgrades.map(({product}) => [product, productBonus(product)])),
            cellarStorage: cellarStorage(), hutWriting: writingWork(p.civ, "shelter-home", p.civ.projectTier || housingProject().tier), schoolFactors: {...knowledgeFactors(p),
                yieldBonus: mathFactor("yieldBonus"), flatYield: mathValue("flatYield"), probability: mathFactor("probability"),
                storage: mathFactor("storage"), upkeep: mathFactor("upkeep"), housing: mathFactor("housing") * mathFactor("engineeringHousing"),
                caravan: mathFactor("caravan"), merchants: mathFactor("merchants"), engineering: mathFactor("engineering"),
                workersSpeed: mathFactor("workersSpeed") * mathFactor("applied"), time: mathFactor("time")}, containers: Object.fromEntries(Object.keys(containerCapacity).map(id => [id, containerStorage(id)])),
            start: settlementStart(), knowledge: knowledgeEffect(), cookingBonus: cookingBonusFactor(),
            growthRate: s.growing ? growthRate(s) : 0, buildingRate: buildingRate(p,s.fire), basic: basicHuts(p.shelter.homes, p.civ.equipment),
            craftRequired: craftPopulationRequirement, organizationRequired: organizationPopulationRequirement(),
            fireNet: s.fire.net - processFire, processFire, processWater,
            prepared: milestoneBenefitAvailable("preparedMaterials")};
    }
    function visibleNodes() {
        return ["energy", ...Object.keys(names), ...Object.keys(schools), ...Object.keys(progression.nodes)].filter(id => resourceVisible(id)).map(id => {
            const item = node(id);
            return player().empire.ages[id] ? {...item, advancedAge:player().empire.ages[id]} : item;
        });
    }
    function summary() {
        const p = player(), s = supply(), project = projectDefinition(p.civ.project);
        const next = s.bottleneck.startsWith("Water") ? "water" : s.bottleneck.startsWith("Food") || s.bottleneck === "Production" ? "food" : "shelter";
        const processing = processingPlan(1, Math.max(0, p.civ.fire + s.fire.net / 60));
        return {...s, foodMix: foodMix(s.fire.cooking), processing, fermentationLabel: foods[fermentationTarget()].label,
            ranch: discovered("husbandry") ? ranchStatus() : null, seedFactor: seedFactor(), start: startingSettlement, tracker: trackerFacts(s, processing), trade: {caravan: caravanView(), active: p.civ.trade.active, pending: p.civ.trade.pending, activeText: supplyManifestText(p.civ.trade.active), pendingText: supplyManifestText(p.civ.trade.pending), supplies: Object.keys(supplyDefinitions).filter(supplyUnlocked).map(id => supplyPurchase(id, 0)), speed: workerSpeed(), cap: equipmentCap()}, festival: festivalView(), councilAvailable: councilAvailable(), councilWorkerCap: councilWorkerCap(), councilMultiplier: workerMultiplier(councilAvailable() && p.civ.councilScale <= councilWorkerCap() ? p.civ.councilScale : 0), workerLimit: workerLimit(), cookingVessels: projectViews("fire"), fireUpgrades: upgrades("fire"), metalXP: metalExperience(), metalPerBuild: metalWeight(), materialRows: materialRows(), shortage: shortageStatus(), field: owns("farming") ? fieldStatus() : null, autoIrrigateAvailable: owns("sluice"), hutRepeatAvailable: hutOrdersAvailable(), foodOrdersAvailable: foodOrdersAvailable(), rostersAvailable: milestoneBenefitAvailable("workRosters"), hutRepeatCap: repeatCap("huts"), foodRepeatCap: repeatCap("food"), irrigationAvailable: irrigationAvailable(), housing: housing(), growth: p.civ.growth, nodes: visibleNodes(),
            construction: {crewAvailable: owns("laborerCrews"), queueAvailable: owns("workQueue"), workerLimit: workerLimit(), queueLimit: queueCapacity("architects"), queue: p.civ.projectQueue.map(buyableName)},
            project: project ? {...project, jobs: p.civ.projectJobs, workers: p.civ.laborers, paused: p.civ.laborers === 0, progress: Math.min(1, p.civ.projectWork / project.work)} : null,
            next, advice: s.growing ? "Your supplies and housing support another person." :
                s.bottleneck.includes("reserves") ? "Restore supplies before the shortage countdown runs out." :
                    "Build housing to support the next person."};
    }
    /** Convert historical action/upgrade records before typed hydration. Never
     * touch live state: the codec owns the detached candidate and atomic commit. */
    function migratePreviousData(data, migrationMode) {
        // Convert validated old housing on the detached codec candidate only.
        if (migrationMode === "prod" && Number(data.version || 0) < 0.91 && data.civ?.improvements?.joinery === true && data.shelter) {
            const homes = data.shelter.homes, perHut = 4 + (data.civ.improvements.bricks ? 2 : data.civ.improvements.roofs ? 1 : 0);
            if (!Number.isSafeInteger(homes) || homes < 0 || !new Decimal(data.shelter.points).eq(8 + homes * (perHut + 2))) throw new Error("Invalid historical housing capacity");
            data.shelter.points = String(8 + homes * perHut);
        }
        const old = data.civ;
        if (old && Number(data.version || 0) < 0.9) {
            if (Object.hasOwn(old, "features") && (!old.features || typeof old.features !== "object" || Array.isArray(old.features) ||
                Object.values(old.features).some(value => typeof value !== "boolean"))) throw new Error("Invalid historical feature discoveries");
            if (!Object.hasOwn(old, "improvements")) old.improvements = {};
            const improvements = old.improvements;
            if (improvements && typeof improvements === "object" && !Array.isArray(improvements)) {
                if (Object.values(improvements).some(value => typeof value !== "boolean")) throw new Error("Invalid historical improvement");
                const broadAccess = !Object.hasOwn(old, "features") || old.features?.buyables || Math.max(Number(data.organization?.points), Number(data.organization?.best || 0)) >= 6;
                const ownsEquipment = ["jars", "hunting", "digging", "butchery"].some(id => improvements[id]) ||
                    Number(data.water?.storage) > 0 || Number(data.water?.sites) > 0 || Number(data.food?.storage) > 0 ||
                    (old.project && old.project !== "shelter-home");
                if (broadAccess || ownsEquipment) improvements.crafting = true;
                if (improvements.jars) { improvements.clay = true; improvements.crafting = true; }
                if (improvements.butchery) improvements.copper = true;
                if (old.features) old.features.hunting = Math.max(Number(data.organization?.points), Number(data.organization?.best || 0)) >= 2;
            }
            if (old.features && Object.hasOwn(old.features, "buyables")) old.features.buyables = false;
        }
        if (Number(data.version || 0) < 0.92 && data.civ && !Object.hasOwn(data.civ, "features")) {
            data.civ.features = {huts: false, hunting: Math.max(Number(data.organization?.points), Number(data.organization?.best || 0)) >= 2, buyables: false};
        }
        if (Number(data.version || 0) >= 0.8) return;
        const civ = data.civ;
        if (!civ || typeof civ !== "object" || Array.isArray(civ)) return;
        const improvements = civ.improvements;
        for (const id of ["fishing", "wellLining"]) {
            if (improvements && Object.hasOwn(improvements, id)) {
                if (typeof improvements[id] !== "boolean") throw new Error("Invalid retired upgrade");
                delete improvements[id];
            }
        }
        if (Number(data.version || 0) >= 0.7) return;
        const waterRepeat = civ.actions?.water?.repeat === true;
        const oldKeeper = migrationMode === "prod" && waterRepeat && improvements?.waterOrders && Number(data.version) >= 0.5 ? 1 : 0;
        if (migrationMode === "prod" && waterRepeat && (!improvements?.waterOrders || improvements.gravity)) throw new Error("Invalid historical Water orders");
        if (improvements && Object.hasOwn(improvements, "waterOrders")) {
            if (typeof improvements.waterOrders !== "boolean") throw new Error("Invalid historical Water keeper");
            if (improvements.waterOrders) improvements.hutForeman = true;
            delete improvements.waterOrders;
        }
        if (!civ.actions || typeof civ.actions !== "object" || Array.isArray(civ.actions)) return;
        let crews = civ.project ? Number(civ.laborers ?? 1) : 0;
        for (const [id, action] of Object.entries(civ.actions)) {
            if (!action || typeof action !== "object" || Array.isArray(action)) continue;
            crews += Number(action.workers || 0);
            if (typeof action.repeat === "boolean") {
                if (id !== "water" && action.repeat && !improvements?.overseer) throw new Error("Invalid historical repeat order");
                action.repeat = id !== "water" && action.repeat ? 1 : 0;
            }
            if (id === "water") action.repeat = 0;
            if (!Object.hasOwn(action, "jobs")) action.jobs = action.remaining > 0 ? 1 : 0;
        }
        if (crews + oldKeeper > Number(data.points)) throw new Error("Overcommitted historical workers");
    }
    /** Retire fishing at detached ingress. The owner selected cancellation with
     * no Food or Craft compensation; removing its records releases its workers.
     * Validate retired values first so a damaged save still enters recovery. */
    function migrateFishingData(data, migrationMode = "prod") {
        if (data.civ && Object.hasOwn(data.civ, "message") && typeof data.civ.message !== "string") throw new Error("Invalid civilization message");
        if (migrationMode === "dev" && typeof data.civ?.project === "string" && data.civ.project && !Object.hasOwn(buyableNames, data.civ.project)) {
            // Removed construction simply ends: no replacement, yield or refund.
            Object.assign(data.civ, {project: "", projectWork: 0, laborers: 1, projectJobs: 1, preparedHut: false, projectTier: "", projectRequiredWork: 0,
                message: "Removed construction cancelled without compensation. Its Laborers are available again."});
        }
        migratePreviousData(data, migrationMode);
        if (Number(data.version || 0) >= 0.93 || !data.civ) return;
        const civ = data.civ;
        const hasCookStaffing = Object.hasOwn(civ, "cooks") && !Object.hasOwn(civ, "cookingLevel") &&
            !Object.hasOwn(civ.improvements || {}, "cooking");
        const retiredWork = civ.actions?.fish?.remaining > 0 || civ.actions?.fish?.repeat > 0 ||
            data.food?.routes?.fish > 0 || civ.project === "fish-tools";
        const count = value => Number.isSafeInteger(value) && value >= 0;
        const finite = value => Number.isFinite(value) && value >= 0;
        // Validate commitments even when the Fish record was omitted and would
        // hydrate as idle. Cancelling a trap build must not hide overbooking.
        const originalCrews = Object.values(civ.actions || {}).reduce((total, action) => total + Number(action?.workers || 0), 0) +
            Number(civ.fireTenders || 0) + Number(civ.cooks || 0) + (civ.project ? Number(civ.laborers ?? 1) : 0);
        if (originalCrews > Number(data.points)) throw new Error("Overcommitted historical workers");
        if (civ.features && Object.hasOwn(civ.features, "fishing")) {
            if (typeof civ.features.fishing !== "boolean") throw new Error("Invalid retired fishing discovery");
            delete civ.features.fishing;
        }
        if (civ.expeditionMultipliers && Object.hasOwn(civ.expeditionMultipliers, "fish")) {
            const factor = civ.expeditionMultipliers.fish;
            if (!Number.isInteger(factor) || factor < 1 || factor > (civ.improvements?.extendedExpeditions ? 5 : 1)) throw new Error("Invalid retired fishing multiplier");
            delete civ.expeditionMultipliers.fish;
        }
        if (data.food?.routes && Object.hasOwn(data.food.routes, "fish")) {
            if (!count(data.food.routes.fish)) throw new Error("Invalid retired river traps");
            delete data.food.routes.fish;
        }
        if (civ.actions && Object.hasOwn(civ.actions, "fish")) {
            const raw = civ.actions.fish, defaults = {...emptyAction(), cookingBonus: 0};
            if (!raw || typeof raw !== "object" || Array.isArray(raw) || Object.keys(raw).some(key => !Object.hasOwn(defaults, key))) throw new Error("Invalid retired fishing record");
            const state = {...defaults, ...raw};
            if (![state.remaining, state.duration, state.reward, state.cookingBonus].every(finite) ||
                state.remaining > state.duration || !count(state.workers) || !count(state.completed) ||
                !count(state.jobs) || state.jobs > 5 || state.workers > state.jobs * 2 ||
                (state.remaining > 0 && (!state.jobs || (!state.workers && !civ.improvements?.autonomousFood))) ||
                (!state.remaining && (state.duration || state.workers || state.reward || state.cookingBonus || state.jobs)) ||
                state.cookingBonus > state.reward * (civ.improvements?.copperPots ? 5 : 4) + 1e-8 ||
                (state.cookingBonus > 0 && !civ.improvements?.cooking && !hasCookStaffing) ||
                !count(state.repeat) || state.repeat > 5 * (civ.overseers?.food ?? 1)) throw new Error("Invalid retired fishing state");
            delete civ.actions.fish;
        }
        if (civ.project === "fish-tools") {
            const project = {projectWork: 0, laborers: 1, projectJobs: 1, preparedHut: false, ...civ};
            if (!finite(project.projectWork) || ![0, 1].includes(project.laborers) ||
                project.projectJobs !== 1 || project.preparedHut !== false) throw new Error("Invalid retired river trap construction");
            civ.project = "";
            civ.projectWork = 0;
            civ.laborers = 1;
            civ.projectJobs = 1;
        }
        // The pre-0.7 dedicated-Overseer conversion must use the remaining
        // workforce, after fishing crews and trap Laborers have been released.
        if (Number(data.version || 0) < 0.7 && civ.actions) {
            const crews = Object.values(civ.actions).reduce((total, action) => total + Number(action?.workers || 0), 0) +
                Number(civ.fireTenders || 0) + Number(civ.cooks || 0) + (civ.project ? Number(civ.laborers ?? 1) : 0);
            const repeating = ["gather", "hunt"].some(id => civ.actions[id]?.repeat > 0);
            if (repeating && Number(data.organization?.points) >= 3 && crews + 1 > Number(data.points)) {
                for (const id of ["gather", "hunt"]) if (civ.actions[id]) civ.actions[id].repeat = 0;
                civ.message = "Food repeat orders paused to make room for their dedicated Overseer. Existing crews and progress were kept.";
            }
        }
        if (retiredWork) civ.message = "Fishing removed: trips, repeat orders and river traps cancelled without compensation. Their workers are available again.";
    }
    function migrateEquipmentData(data) {
        migrateFishingData(data, "prod");
        if (Number(data.version || 0) === 0.93 && data.civ && !Object.hasOwn(data.civ, "equipment") && !Object.hasOwn(data.civ, "fireBuyables")) {
            throw new Error("Unrecognized 0.93 equipment format");
        }
        if (Number(data.version || 0) >= 0.94 || Number(data.version || 0) >= 0.93 && Object.hasOwn(data.civ || {}, "equipment")) {
            if (Object.keys(data.civ?.improvements || {}).some(id => equipmentIds.includes(id))) throw new Error("Obsolete equipment flags");
            return;
        }
        if (!data.civ) return;
        const civ = data.civ, improvements = civ.improvements || {};
        const retiringProject = ["fire-fuel", "fire-hearths", "fire-charcoal", "food-site", "food-storage", "water-site", "farm-tools"].includes(civ.project);
        if (retiringProject) {
            const project = {projectWork: 0, laborers: 1, projectJobs: 1, preparedHut: false, ...civ};
            if (!Number.isFinite(project.projectWork) || project.projectWork < 0 || ![0, 1].includes(project.laborers) ||
                project.projectJobs !== 1 || project.preparedHut !== false) throw new Error("Invalid retired construction");
        }
        const committedWorkers = Object.values(civ.actions || {}).reduce((total, action) => total + Number(action?.workers || 0), 0) +
            Number(civ.fireTenders || 0) + Number(civ.cooks || 0) + (civ.project ? Number(civ.laborers ?? 1) : 0);
        if (committedWorkers > Number(data.points)) throw new Error("Overcommitted historical workers");
        const fireLevels = Object.hasOwn(civ, "fireBuyables") ? civ.fireBuyables : {fuel: 0, hearths: 0, charcoal: 0};
        if (!fireLevels || typeof fireLevels !== "object" || Array.isArray(fireLevels) || Object.keys(fireLevels).sort().join() !== "charcoal,fuel,hearths" ||
            Object.values(fireLevels).some(value => !Number.isSafeInteger(value) || value < 0)) throw new Error("Invalid historical Fire buyables");
        let fireRefund = fireLevels.fuel + fireLevels.hearths + 2 * fireLevels.charcoal;
        if (["fire-fuel", "fire-hearths", "fire-charcoal"].includes(civ.project)) {
            fireRefund += civ.project === "fire-charcoal" ? 2 : 1;
            civ.project = ""; civ.projectWork = 0; civ.laborers = 1; civ.projectJobs = 1; civ.preparedHut = false;
        }
        delete civ.fireBuyables;
        if (civ.fire !== undefined) {
            if (typeof civ.fire !== "number" || !Number.isFinite(civ.fire) || civ.fire < 0 || civ.fire > 10 + 2 * (data.shelter?.homes || 0) + 10 * fireLevels.fuel) throw new Error("Invalid historical Fire");
            civ.fire = Math.min(civ.fire, 10 + 2 * (data.shelter?.homes || 0));
        }
        const staffedCooks = Object.hasOwn(civ, "cooks") && !Object.hasOwn(civ, "cookingLevel") && !Object.hasOwn(improvements, "cooking");
        if (improvements.bricks && !improvements.roofs || improvements.copperPots && !improvements.clayPots || improvements.clayPots && !improvements.cooking && !staffedCooks) throw new Error("Invalid historical equipment tier");
        if (data.shelter && !new Decimal(data.shelter.points).eq(8 + data.shelter.homes * (4 + (improvements.bricks ? 2 : improvements.roofs ? 1 : 0)))) throw new Error("Invalid historical housing capacity");
        if (Object.hasOwn(civ, "equipment")) throw new Error("Unexpected historical equipment");
        civ.equipment = Object.fromEntries(equipmentIds.map(id => [id, 0]));
        for (const id of equipmentIds.filter(id => id !== "water-storage")) {
            if (Object.hasOwn(improvements, id) && typeof improvements[id] !== "boolean") throw new Error("Invalid historical equipment");
            civ.equipment[id] = improvements[id] ? 1 : 0;
            delete improvements[id];
        }
        // The old roof/vessel tiers replaced their predecessors; transfer only
        // the effective bonus. New levels are independent physical purchases.
        if (civ.equipment.bricks) civ.equipment.roofs = 0;
        if (civ.equipment.copperPots && !civ.equipment.clayPots) throw new Error("Invalid historical vessel tier");
        const storage = data.water?.storage || 0;
        if (!Number.isSafeInteger(storage) || storage < 0) throw new Error("Invalid historical Water storage");
        civ.equipment["water-storage"] = storage;
        if (civ.project === "water-storage" && civ.equipment.jars) civ.project = "jars";
        for (const resource of ["food", "water"]) {
            for (const field of ["sites", "storage"]) {
                const value = data[resource]?.[field] ?? 0;
                if (!Number.isSafeInteger(value) || value < 0) throw new Error("Invalid retired infrastructure");
            }
        }
        // Retire removed purchases, refunding their known upfront Craft recipes.
        const baskets = data.food?.storage || 0;
        if (data.food?.routes && (!Number.isSafeInteger(data.food.routes.farm) || data.food.routes.farm < 0)) throw new Error("Invalid retired Farming tools");
        let refund = fireRefund + baskets;
        if (civ.project === "food-storage") refund += 1;
        if (data.craft) data.craft.points = new Decimal(data.craft.points).add(refund).toString();
        for (const resource of ["food", "water"]) if (data[resource]) { data[resource].sites = 0; data[resource].storage = 0; }
        if (data.food?.routes) { data.food.routes.farm = 0; }
        if (["food-site", "food-storage", "water-site", "farm-tools"].includes(civ.project)) {
            civ.project = ""; civ.projectWork = 0; civ.laborers = 1; civ.projectJobs = 1; civ.preparedHut = false;
        }
        if (data.shelter) data.shelter.points = String(8 + data.shelter.homes * (4 + civ.equipment.roofs + 2 * civ.equipment.bricks));
    }
    /** Convert the old global roof bonus into fixed completed hut cohorts.
     * Preserve exact housing, stocks and paid work, including historical counts
     * above today's three-copy cap. Those counts cannot be purchased again. */
    function migrateStackData(data, migrationMode) {
        const oldEnergyEquipment = Number(data.version) === 0.94 && data.civ &&
            Object.hasOwn(data.civ, "cooks") && !Object.hasOwn(data.civ, "projectRequiredWork");
        if (migrationMode === "dev") {
            migrateFishingData(data, "dev");
            if (!data.civ || Number(data.version || 0) >= 0.94 && !oldEnergyEquipment) return;
            const civ = data.civ;
            // Dev discards removed global improvements and infrastructure. Keep
            // surviving copies/jobs, without refunds or inferred replacements.
            if (!civ.equipment) civ.equipment = Object.fromEntries(equipmentIds.map(id => [id, 0]));
            civ.equipment.roofs = 0; civ.equipment.bricks = 0;
            if (data.shelter) data.shelter.points = String(8 + 4 * data.shelter.homes);
            for (const id of ["food", "water"]) if (data[id]) { data[id].sites = 0; data[id].storage = 0; }
            if (data.food?.routes) data.food.routes.farm = 0;
            if (Number.isFinite(civ.fire) && civ.fire >= 0) civ.fire = Math.min(civ.fire, 10 + 2 * (data.shelter?.homes || 0));
            snapshotMigratedWork(data);
            return;
        }
        migrateEquipmentData(data);
        if (!data.civ || Number(data.version || 0) >= 0.94 && !oldEnergyEquipment) return;
        const civ = data.civ, equipment = civ.equipment;
        // Older repeatable-equipment saves predate the added storage counters.
        if (equipment) {
            for (const id of ["foodBaskets", "foodJars", ...copperStorageIds]) {
                if (!Object.hasOwn(equipment, id)) equipment[id] = 0;
            }
        }
        if (Number(data.version || 0) < 0.6 && civ.project === "shelter-comfort") {
            if (!Number.isFinite(civ.projectWork) || civ.projectWork < 0) throw new Error("Invalid retired domestic work");
            civ.project = ""; civ.projectWork = 0; civ.laborers = 1; civ.projectJobs = 1; civ.preparedHut = false;
        }
        if (!equipment || Object.keys(equipment).sort().join() !== [...equipmentIds].sort().join() ||
            Object.values(equipment).some(value => !Number.isSafeInteger(value) || value < 0)) throw new Error("Invalid historical equipment levels");
        for (const row of materialDefinitions) if (row.items.some(id => equipment[id] > 0) && !civ.improvements?.[row.id]) throw new Error("Historical equipment material is locked");
        const homes = data.shelter?.homes || 0;
        if (civ.fire !== undefined && (typeof civ.fire !== "number" || !Number.isFinite(civ.fire) || civ.fire < 0 || civ.fire > 10 + 2 * homes)) throw new Error("Invalid historical Fire capacity");
        const oldCapacity = 8 + homes * (4 + equipment.roofs + 2 * equipment.bricks);
        if (!Number.isSafeInteger(homes) || homes < 0 || !Number.isSafeInteger(oldCapacity) || !new Decimal(data.shelter.points).eq(oldCapacity)) throw new Error("Invalid historical housing capacity");
        snapshotMigratedWork(data);
        const savedWork = civ.projectRequiredWork;
        const target = oldCapacity - 8, perHut = civ.improvements?.clay ? 6 : civ.improvements?.crafting ? 5 : 4;
        const convertedHomes = Math.max(homes, Math.ceil(target / perHut));
        const extraPlaces = target - 4 * convertedHomes;
        equipment.bricks = perHut === 6 ? Math.floor(extraPlaces / 2) : 0;
        equipment.roofs = extraPlaces - 2 * equipment.bricks;
        data.shelter.homes = convertedHomes;
        civ.projectTier = "";
        if (["roofs", "bricks"].includes(civ.project)) {
            civ.projectTier = civ.project;
            civ.project = "shelter-home";
        } else if (civ.project === "shelter-home") civ.projectTier = "basic";
        civ.projectRequiredWork = savedWork;
    }
    function snapshotMigratedWork(data) {
        const civ = data.civ, equipment = civ.equipment, homes = data.shelter?.homes || 0;
        let requiredWork = 0;
        if (civ.project) {
            const level = equipmentIds.includes(civ.project) ? equipment[civ.project] : civ.project === "shelter-home" ? homes : data.food.routes[civ.project.split("-")[0]];
            const base = civ.project === "shelter-home" ? 16 : equipmentIds.includes(civ.project) ? 12 : 14;
            const scale = civ.project === "shelter-home" && civ.improvements?.lashings ? 1.25 : 1.35;
            for (let job = 0; job < (civ.projectJobs || 1); job++) requiredWork += base * Math.pow(scale, level + job);
            if (civ.preparedHut) requiredWork *= 0.75;
        }
        civ.projectTier = civ.project === "shelter-home" ? (civ.projectTier || "basic") : "";
        civ.projectRequiredWork = requiredWork;
    }
    /** Normalize historical equipment and Cooking into the current staffed model.
     * Main's stack saves and the Energy candidate share version 0.94, so paid
     * construction snapshots distinguish those historical equipment layouts. */
    function migrateCookStaffingData(data) {
        if (Number(data.version || 0) >= 0.95 || !data.civ) return;
        const civ = data.civ, improvements = civ.improvements;
        const retiredCooking = Object.hasOwn(civ, "cookingLevel") || !!improvements && Object.hasOwn(improvements, "cooking");
        if (Object.hasOwn(civ, "cookingLevel") && (!Number.isInteger(civ.cookingLevel) || civ.cookingLevel < 1 || civ.cookingLevel > 5 ||
            (!improvements?.cooking && civ.cookingLevel !== 1))) throw new Error("Invalid historical Cooking setting");
        if (improvements && Object.hasOwn(improvements, "cooking")) {
            if (typeof improvements.cooking !== "boolean") throw new Error("Invalid historical Cooking purchase");
            delete improvements.cooking;
        }
        delete civ.cookingLevel;
        if (retiredCooking && Object.hasOwn(civ, "cooks") && civ.cooks !== 0) throw new Error("Invalid historical cook staffing");
        if (retiredCooking || !Object.hasOwn(civ, "cooks")) civ.cooks = 0;
    }
    /** Old calendar levels had different goals and a Winter prerequisite. Dev
     * retires that replaced content; prod preserves original bytes by rejecting
     * an unhandled conversion rather than inventing a Year completion. */
    function migrateCalendarChallenges(data, migrationMode) {
        const festival = data.civ?.festival;
        if (!festival?.levels || Object.hasOwn(festival.levels, "year")) return;
        const oldIds = festivalTargets.filter(target => target.id !== "year").map(target => target.id);
        for (const id of oldIds) {
            const level = festival.levels[id] ?? 0;
            if (!Number.isSafeInteger(level) || level < 0) throw new Error("Invalid historical Festival level");
        }
        if (festival.challenge && !oldIds.includes(festival.challenge)) throw new Error("Invalid historical Festival challenge");
        for (let index = 1; index < oldIds.length; index++) {
            if ((festival.levels[oldIds[index]] || festival.challenge === oldIds[index]) && !festival.levels[oldIds[index - 1]]) {
                throw new Error("Locked historical Festival target");
            }
        }
        const calendar = festivalTargets.filter(target => target.deadline !== null);
        const activeCalendar = calendar.some(target => target.id === festival.challenge);
        if (activeCalendar || calendar.some(target => festival.levels[target.id] > 0)) {
            if (migrationMode !== "dev") throw new Error("Calendar challenges changed; retain this save with its previous game artifact until a prod conversion is defined");
            for (const target of calendar) festival.levels[target.id] = 0;
            if (activeCalendar) {
                festival.challenge = "";
                festival.elapsed = 0;
                festival.earned = 0;
            }
        }
        festival.levels.year = 0;
    }
    /** One-time conversions; current expeditions only pay their saved reward. */
    // Merge former subject schools before dev-mode cleanup drops the old fields.
    function mergeSchools(school) {
        if (!school || typeof school !== "object" || Object.hasOwn(school, "classrooms")) return;
        if (typeof school.math === "boolean") school.math = {founded: school.math};
        const rooms = {};
        let study = 0, founded = false, next = 1;
        for (const id of subjectIds) {
            const subject = school[id];
            if (!subject) continue;
            const {classrooms = {}, study: amount = 0, founded: owned = false} = subject;
            if (typeof owned !== "boolean" || !Number.isSafeInteger(amount) || amount < 0 ||
                !classrooms || typeof classrooms !== "object" || Array.isArray(classrooms) ||
                Object.keys(classrooms).length > maximumClassrooms ||
                (!owned && (amount || subject.knowledge || Object.keys(classrooms).length)))
                throw new Error("Invalid historical school");
            founded ||= owned;
            study += amount;
            let expected = 1;
            for (const [key, room] of Object.entries(classrooms)) {
                if (key !== String(expected++)) throw new Error("Invalid historical classroom");
                rooms[next++] = room;
            }
            delete subject.founded;
            delete subject.classrooms;
            delete subject.study;
        }
        Object.assign(school, {founded, study, classrooms: rooms});
    }
    // Older saves bundled fees with investments. Version 3 recorded fees separately.
    // Return those fees once and preserve access through the highest purchase.
    function migrateMath(math) {
        if (!math || !Object.hasOwn(math, "spent")) return;
        const version = Object.hasOwn(math, "pricingVersion") ? math.pricingVersion : 1;
        if (![1, 2, 3].includes(version)) throw new Error("Invalid Math pricing version");
        const prices = {arithmetic: 5, geometry: 10, algebra: 15, statistics: 25, economics: 40, calculus: 60, numberTheory: 100};
        const original = {arithmetic: 15, statistics: 5, algebra: 30, economics: 20, calculus: 50};
        if (version !== 3) math.invested = emptyAllocations();
        math.unlockedThrough = 0;
        for (const [key, value] of Object.entries(math.spent)) {
            if (value === 0) continue;
            const id = version === 1 ? ({statistics: "arithmetic", arithmetic: "statistics"}[key] || key) : key;
            if (!Object.hasOwn(disciplines, id) || !Number.isSafeInteger(value)) throw new Error("Invalid Math investment");
            const threshold = disciplines[id].unlockAt;
            let fee = value;
            if (version === 3) {
                if (!threshold || ![threshold, prices[id], original[id]].includes(value)) throw new Error("Invalid Math fee");
            } else {
                fee = version === 1 ? original[id] ?? prices[id] : prices[id];
                if (!fee || value < fee) throw new Error("Invalid Math investment");
                math.invested[id] = value - fee;
            }
            math.knowledge += fee;
            math.unlockedThrough = Math.max(math.unlockedThrough, threshold);
        }
        unlockDisciplines(math);
        delete math.spent;
        delete math.pricingVersion;
    }
    // Rename before dev-mode cleanup can discard the previous save keys.
    function renameSaveFields(data) {
        const civ = data.civ;
        if (!civ) return;
        if (Object.hasOwn(civ, "brew")) {
            if (typeof civ.brew !== "boolean" || Object.hasOwn(civ, "fermentationTarget")) throw new Error("Invalid fermentation target");
            civ.fermentationTarget = civ.brew ? "beer" : "bread";
            delete civ.brew;
        }
        // Earlier saves stored processed products as fractions within Grain.
        if (civ.processing && civ.ingredients) {
            const grain = civ.ingredients.grain;
            for (const [id, fraction] of Object.entries(civ.processing)) {
                if (!fraction) continue;
                civ.ingredients[id] = grain * fraction;
                civ.ingredients.grain -= grain * fraction;
            }
            civ.ingredients.grain = Math.max(0, civ.ingredients.grain);
            delete civ.processing;
        }
        if (civ.pausedStages) civ.pausedStages.smoke ??= false;
        // Retire expedition-era Farm orders and timed irrigation on old saves.
        if (civ.field && Object.hasOwn(civ.field, "crop")) civ.field = emptyField();
        if (civ.field && !civ.field.plan && Object.hasOwn(civ.field, "next")) {
            const {plots, next} = civ.field;
            const size = Math.max(plots, next);
            if (!Number.isSafeInteger(next) || next < 0 || !Number.isSafeInteger(size) || size > 1024) throw new Error("Invalid plot plan");
            civ.field.plan = Array.from({length: size}, (_, index) => index < next ? 1 : 0);
            delete civ.field.next;
        }
        if (!civ.field) {
            if (civ.actions) delete civ.actions.farm;
            delete civ.irrigation;
        }
        if (!(Number(data.version) >= 1.13)) mergeSchools(civ.school);
        migrateMath(civ.school?.math);
        // Paid formats were cumulative. Removing the old field makes the refund one-time.
        const writing = civ.school?.writing;
        if (writing && Object.hasOwn(writing, "format")) {
            const tier = writing.format;
            if (![0, 1, 2].includes(tier) || tier > unlockedFormat(writtenWorks(writing)))
                throw new Error("Invalid paid book format");
            writing.knowledge += [0, 30, 105][tier];
            delete writing.format;
        }
        const earned = civ.school?.science?.earned;
        if (earned) {
            for (const old of ["combustion", "hydraulics", "steam"]) delete earned[old];
        }
        // Convert paid vessel work once, before the exact equipment inventory check.
        const retiredVessels = ["firedFood", "firedWater", "glazedFood", "glazedWater"];
        if (civ.equipment && retiredVessels.some(id => Object.hasOwn(civ.equipment, id))) {
            const building = retiredVessels.includes(civ.project);
            if (building || retiredVessels.some(id => civ.equipment[id] > 0)) civ.improvements.highFiring = true;
            for (const id of retiredVessels) delete civ.equipment[id];
            if (building) {
                Object.assign(civ, {project: "", projectRequiredWork: 0, projectWork: 0, projectJobs: 1});
                if (!civ.improvements.laborerCrews) civ.laborers = 1;
            }
            if (Array.isArray(civ.projectQueue)) {
                if (retiredVessels.includes(civ.projectQueue[0])) civ.queueHeadPaused = false;
                civ.projectQueue = civ.projectQueue.filter(id => !retiredVessels.includes(id));
            }
        }
        // Old purchases covered all three products. Split them before save hydration.
        for (const key of ["highFiring", "bronzeWorking"]) {
            if (!civ.improvements || !Object.hasOwn(civ.improvements, key)) continue;
            if (typeof civ.improvements[key] !== "boolean") throw new Error("Invalid material upgrade");
            if (civ.improvements[key]) {
                for (const {id, clay} of productUpgrades) {
                    if (clay === (key === "highFiring")) civ.improvements[id] = true;
                }
            }
            delete civ.improvements[key];
        }
        // Old Science projects became one-time purchases. Only paid work carries over.
        const retired = [...Object.keys(techniques), "bronzeValves"];
        if (civ.equipment && retired.some(id => Object.hasOwn(civ.equipment, id))) {
            for (const id of retired) {
                if (Object.hasOwn(civ.equipment, id) && (!Number.isSafeInteger(civ.equipment[id]) || civ.equipment[id] < 0)) {
                    throw new Error("Invalid retired Science equipment");
                }
                if (civ.equipment[id] > 0 || civ.project === id) {
                    civ.improvements[id === "bronzeValves" ? "bronzePipes" : id] = true;
                }
                delete civ.equipment[id];
            }
            if (civ.improvements.courtyards) civ.improvements.storeys = true;
            if (retired.includes(civ.project)) {
                Object.assign(civ, {project:"", projectWork:0, projectRequiredWork:0, projectJobs:1});
                if (!civ.improvements.laborerCrews) civ.laborers = 1;
            }
            if (Array.isArray(civ.projectQueue)) {
                if (retired.includes(civ.projectQueue[0])) civ.queueHeadPaused = false;
                civ.projectQueue = civ.projectQueue.filter(id => !retired.includes(id));
            }
            const progress = civ.school?.science?.progress;
            if (progress) {
                progress.metal = (progress.metal ?? 0) * 5;
                progress.bronzeTools = (progress.bronzeTools ?? 0) * 5;
                if (civ.improvements.districts || civ.improvements.storeys) {
                    data.shelter.points = String(housingCapacity(data.shelter.homes, civ.equipment, data));
                }
            }
            if (civ.ranch && civ.field) civ.ranch.herd = Math.min(civ.ranch.herd, ranchCapacity(civ));
        }
        if (Number(data.version) >= 1.12) return;
        function rename(record, previous, current) {
            if (!record || !Object.hasOwn(record, previous)) return;
            if (Object.hasOwn(record, current)) throw new Error("Conflicting save fields for " + current);
            record[current] = record[previous];
            delete record[previous];
        }
        rename(civ, "projectWorkers", "laborers");
        rename(civ.improvements, "builderCrews", "laborerCrews");
        rename(civ.improvements, "builderTools", "constructionTools");
    }
    function migrateData(data, migrationMode = "prod") {
        if (migrationMode === "dev" && data.civ?.ingredients) {
            const ingredients = data.civ.ingredients;
            for (const id of Object.keys(ingredients)) {
                if (!Object.hasOwn(foods, id)) delete ingredients[id];
            }
        }
        if (typeof data.civ?.school === "string") {
            const stage = data.civ.school;
            if (!["unfounded", "founded", "advanced"].includes(stage)) throw new Error("Invalid historical School progress");
            // The earlier generic School was the separate administration purchase.
            delete data.civ.school;
        }
        if (data.civ && !Object.hasOwn(data.civ,"offices")) {
            data.civ.offices = emptyOrders();
            const writing = data.civ.school?.writing;
            if (writing?.editions) for (const id of "bcdefg") writing.editions[id] = 0;
            if (writing?.kept) for (const reward of organizationRewards.filter(item=>item.requirement >= 25)) writing.kept[reward.id] = false;
            if (data.civ.trade?.upgrades) Object.assign(data.civ.trade.upgrades,{treasury:false,census:false});
        }
        const tradeUpgrades = data.civ?.trade?.upgrades;
        if (tradeUpgrades && Object.hasOwn(tradeUpgrades, "school-administration")) {
            if (typeof tradeUpgrades["school-administration"] !== "boolean") throw new Error("Invalid historical School administration");
            delete tradeUpgrades["school-administration"];
        }
        // Retire Mutual aid at ingress; new Shelter purchases start unowned.
        if (Number(data.version || 0) < 1.03 && data.civ?.improvements && Object.hasOwn(data.civ.improvements, "relief")) {
            if (typeof data.civ.improvements.relief !== "boolean") throw new Error("Invalid historical Mutual aid");
            delete data.civ.improvements.relief;
        }
        migrateCalendarChallenges(data, migrationMode);
        // Existing seasonal completions become the single permanent reward.
        // Preserve banked Time and the paid Festival bonus; retire only a now-capped retry.
        if (Number(data.version || 0) < 1.03 && data.civ?.festival?.levels) {
            const festival = data.civ.festival;
            for (const id of ["spring", "summer", "autumn", "winter"]) {
                const level = festival.levels[id] ?? 0;
                if (!Number.isSafeInteger(level) || level < 0) throw new Error("Invalid historical seasonal level");
                festival.levels[id] = Math.min(1, level);
                if (level > 0 && festival.challenge === id) {
                    festival.challenge = "";
                    festival.elapsed = 0;
                    festival.earned = 0;
                }
            }
        }
        if (Number(data.version || 0) < 1.02 && data.civ?.trade) {
            if (!Object.hasOwn(data.civ.trade, "upgrades")) data.civ.trade.upgrades = emptyTradeUpgrades();
            if (!Object.hasOwn(data.civ.trade, "repeat")) data.civ.trade.repeat = false;
        }
        if (Number(data.version || 0) < 1.06 && data.civ?.trade) {
            const trade = data.civ.trade;
            if (typeof trade.repeat !== "boolean" || (trade.repeat && !trade.upgrades?.["caravan-office"])) throw new Error("Invalid historical caravan repeat");
            trade.repeat = trade.repeat ? 5 : 0;
        }
        if (Number(data.version || 0) < 1 && data.civ?.trade) {
            const trade = data.civ.trade;
            for (const manifest of [trade.pending, trade.active]) {
                if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) throw new Error("Invalid historical supplies");
                for (const id of ["food", "water"]) if (!Object.hasOwn(manifest, id)) manifest[id] = 0;
            }
            if (!Object.hasOwn(trade, "unlocks")) {
                trade.unlocks = Object.fromEntries(["slots", "speed"].map(id => [id, [trade.pending, trade.active].some(manifest => Number.isSafeInteger(manifest[id]) && manifest[id] > 0)]));
            }
        }
        if (Number(data.version || 0) < 1.01 && data.civ?.trade) {
            for (const manifest of [data.civ.trade.pending, data.civ.trade.active]) {
                if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) throw new Error("Invalid historical supplies");
                if (!Object.hasOwn(manifest, "retention")) manifest.retention = 0;
            }
            if (data.civ.trade.unlocks && !Object.hasOwn(data.civ.trade.unlocks, "retention")) data.civ.trade.unlocks.retention = false;
        }
        if (Number(data.version || 0) < 1.07 && data.civ?.trade) {
            const trade = data.civ.trade;
            if (Object.hasOwn(trade.upgrades, "supply-depots")) {
                const owned = trade.upgrades["supply-depots"];
                if (typeof owned !== "boolean") throw new Error("Invalid historical Supply depots");
                if (owned && migrationMode !== "dev") throw new Error("Supply depots changed; retain this save until a prod conversion is defined");
                delete trade.upgrades["supply-depots"];
            }
            // Dev ingress already drops retired keys, so validate the old maximum
            // independently of the removed flag. Preserve paid levels, not its effect.
            for (const manifest of [trade.pending, trade.active]) {
                if (Object.values(manifest).some(level => !Number.isSafeInteger(level) || level < 0 || level > 10)) throw new Error("Invalid historical supply manifest");
            }
            if (!Object.hasOwn(trade.upgrades, "civic-administration")) trade.upgrades["civic-administration"] = false;
            if (!Object.hasOwn(trade.unlocks, "depot")) trade.unlocks.depot = false;
            for (const manifest of [trade.pending, trade.active]) if (!Object.hasOwn(manifest, "depot")) manifest.depot = 0;
        }
        if (Number(data.version || 0) < 1.08 && data.civ?.equipment && !Object.hasOwn(data.civ.equipment, "bellows")) data.civ.equipment.bellows = 0;
        // Add the new counter before historical exact-inventory validation.
        for (const id of houseIds) {
            if (data.civ?.equipment && !Object.hasOwn(data.civ.equipment, id)) data.civ.equipment[id] = 0;
        }
        if (data.civ && !Object.hasOwn(data.civ, "projectQueue")) data.civ.projectQueue = [];
        if (data.civ?.improvements && !Object.hasOwn(data.civ.improvements, "masonry")) data.civ.improvements.masonry = false;
        if (data.civ?.equipment && !Object.hasOwn(data.civ.equipment, "copperPipes")) data.civ.equipment.copperPipes = 0;
        const festival = data.civ?.festival;
        if (festival && !Object.hasOwn(festival, "started")) {
            festival.started = Object.fromEntries(festivalTargets.map(target =>
                [target.id, festival.levels?.[target.id] > 0 || festival.challenge === target.id]));
        }
        // Retire the old selection model at ingress, without granting bonuses.
        if (data.civ && Number(data.version || 0) < 0.99) {
            const civ = data.civ, known = civ.tierThreeUnlocked;
            if (known && (Object.keys(known).sort().join() !== "freeTime,money" || Object.values(known).some(value => typeof value !== "boolean"))) throw new Error("Invalid historical discovery");
            if (Object.hasOwn(civ, "tierThreeChoice") && !["", "money", "freeTime"].includes(civ.tierThreeChoice)) throw new Error("Invalid historical selection");
            for (const id of ["money", "freeTime"]) {
                if (data[id]?.unlocked !== undefined && typeof data[id].unlocked !== "boolean") throw new Error("Invalid historical branch discovery");
            }
            delete civ.tierThreeChoice;
            delete civ.tierThreeUnlocked;
        }
        if (Number(data.version || 0) < 0.96) for (const state of Object.values(data.civ?.actions || {})) {
            if (!Object.hasOwn(state, "cookingBonus")) state.cookingBonus = 0;
        }
        migrateStackData(data, migrationMode);
        if (Number(data.version || 0) < 0.97 && data.civ?.improvements) {
            for (const id of [...organizationRewards.flatMap(reward => reward.benefits || []), "extendedExpeditions"]) {
                if (!Object.hasOwn(data.civ.improvements, id)) continue;
                if (typeof data.civ.improvements[id] !== "boolean") throw new Error("Invalid historical milestone benefit");
                delete data.civ.improvements[id];
            }
        }
        // Retire the independent length setting at detached ingress, after older
        // fishing converters consume it. Preserve every already-dispatched snapshot.
        if (Number(data.version || 0) < 1.05 && data.civ && Object.hasOwn(data.civ, "expeditionMultipliers")) {
            const lengths = data.civ.expeditionMultipliers;
            if (!lengths || typeof lengths !== "object" || Array.isArray(lengths) ||
                Object.keys(lengths).sort().join() !== "farm,gather,hunt" ||
                Object.values(lengths).some(value => !Number.isInteger(value) || value < 1 || value > 5)) throw new Error("Invalid historical expedition lengths");
            delete data.civ.expeditionMultipliers;
        }
        migrateCookStaffingData(data);
        if (Number(data.version || 0) < 1.14 && data.civ?.equipment && data.shelter) {
            const buildings = buildingHousing(data.shelter.homes, data.civ.equipment, data);
            const oldBase = Number(data.version || 0) < 1.08 ? 8 : 0;
            if (!new Decimal(data.shelter.points).eq(buildings + oldBase)) throw new Error("Invalid historical housing capacity");
            data.shelter.points = String(buildings + startingSettlement.shelter);
        }
        // Before 1.09 the idle value of one was a placeholder, not a labor assignment.
        // Preserve every active paid crew; old idle upgraded Laborers start unassigned.
        if (Number(data.version || 0) < 1.09 && data.civ?.improvements?.laborerCrews === true && !data.civ.project) {
            if (data.civ.laborers !== undefined && data.civ.laborers !== 1) throw new Error("Invalid historical idle Laborer count");
            data.civ.laborers = 0;
        }
        if (!data.civ || Number(data.version || 0) >= 0.96) return;
        const civ = data.civ;
        for (const [id, state] of Object.entries(civ.actions || {})) {
            if (!Object.hasOwn(state, "cookingBonus")) continue;
            const bonus = state.cookingBonus;
            const maximumBonus = state.reward * 4 * (1 + 0.25 * (civ.equipment?.copperPots || 0));
            if (!Number.isFinite(bonus) || bonus < 0 || bonus > maximumBonus + 1e-8 ||
                (bonus > 0 && (id === "water" || !(state.remaining > 0)))) throw new Error("Invalid historical Cooking bonus");
            state.reward += bonus;
            delete state.cookingBonus;
        }
    }
    /** Defaults add the new fields to 0.1 saves once at codec ingress. Old
     * infrastructure and in-flight construction retain their meaningful values;
     * every loaded game then uses this single current economy. */
    function validateTierThreeData(data) {
        const civ = data.civ, trade = civ.trade, festival = civ.festival;
        const count = value => Number.isSafeInteger(value) && value >= 0;
        const finite = value => Number.isFinite(value) && value >= 0;
        for (const id of ["money", "freeTime"]) if (!Number.isFinite(data[id].points.toNumber())) throw new Error("Invalid tier-three currency");
        if (!count(trade.merchants) || trade.merchants > Math.floor(5 * workerMultiplier(data.civ.councilScale)) || !count(trade.runs)) throw new Error("Invalid Merchant staffing");
        if (!trade.unlocks || Object.keys(trade.unlocks).sort().join() !== "depot,retention,slots,speed" ||
            Object.values(trade.unlocks).some(value => typeof value !== "boolean")) throw new Error("Invalid supply unlocks");
        if (!trade.upgrades || Object.keys(trade.upgrades).sort().join() !== Object.keys(tradeUpgradeDefinitions).sort().join() ||
            Object.values(trade.upgrades).some(value => typeof value !== "boolean")) throw new Error("Invalid caravan upgrades");
        if (!count(trade.repeat) || trade.repeat > queueCapacity("quartermasters",data) || (trade.repeat && !trade.upgrades["caravan-office"])) throw new Error("Locked caravan repeat");
        for (const manifest of [trade.pending, trade.active]) {
            if (Object.keys(manifest).sort().join() !== "depot,food,retention,slots,speed,water" ||
                !Object.entries(supplyDefinitions).every(([id]) => count(manifest[id]) && manifest[id] <= maximumPaidSupplyLevels)) throw new Error("Invalid expedition supplies");
            if (["retention", "slots", "speed", "depot"].some(id => manifest[id] > 0 && !trade.unlocks[id])) throw new Error("Locked expedition supplies");
        }
        // Previously paid trips may have longer durations based on crew size.
        const trip = trade.caravan;
        // An already-paid snapshot may outlive its current milestone; history
        // validates that contract only and never permits another dispatch.
        const economics = trip.economics;
        // Allocations can change after dispatch. Validate the paid amount against
        // the largest bonus possible with all Knowledge earned.
        const math = civ.school.math;
        const budget = investedTotal(math) + math.knowledge;
        const maxBonus = Math.max(50 + budget * 5, Math.ceil(((1 + budget * .005) * (1 + budget * .0025) - 1) * 1000));
        if (!count(economics) || economics > maxBonus || (economics && (!trip.workers || !mathKnown(math, "economics"))))
            throw new Error("Invalid Economics bonus");
        // Full Beer gives the highest trade multiplier. This also covers pre-rework trips.
        const maximumQuality = 1 + 2 * (1 + 0.84 * (1 + 0.25 * (3 + maximumPaidSupplyLevels)));
        if (!Number.isFinite(trip.quality) || trip.quality < 1 || trip.quality > maximumQuality || (!trip.remaining && trip.quality !== 1)) throw new Error("Invalid caravan quality");
        const baseReward = Math.round(trip.reward * 1000 / ((1000 + economics) * trip.quality));
        const rewardPerMerchant = trip.workers ? baseReward / trip.workers : 0;
        // The crew is fixed at departure. Upgrades can be bought mid-trip, and
        // earlier saves can still have the original capped delegation quote.
        const bonuses = [0];
        if (trade.upgrades["trade-delegation"]) {
            bonuses.push(delegationBonus(trade.upgrades, trip.workers), Math.min(4, trip.workers - 1));
        }
        const validReward = Number.isSafeInteger(baseReward) && trip.reward === caravanPayout(baseReward, economics, trip.quality) && bonuses.some(bonus => {
            const base = rewardPerMerchant - bonus;
            if (trade.upgrades["market-contacts"] && Number.isSafeInteger(base) && base >= 5) return true;
            return base === 5 || (trade.upgrades["bigger-wagons"] && rewardPerMerchant === 2 * (5 + bonus));
        });
        const baseSeconds = caravanBaseSeconds(trade.upgrades);
        // Old paid contracts and pre-upgrade snapshots keep their original terms.
        const minimumDuration = Math.min(15, baseSeconds / (1 + 0.25 * Math.max(10, trade.active.speed))) /
            ((1 + budget * .0025) ** 2 * (1 + budget * .002));
        // The player may have unequipped Tradition after paying for this trip.
        const ownsTradition = writtenWorks(civ.school.writing).some(id => id.includes("4"));
        const retainedCaravanAccess = resourceAvailable("money", data) || data.organization.best.gte(10) || trade.runs > 0 || ownsTradition;
        if (Object.keys(trip).sort().join() !== "duration,economics,quality,remaining,reward,workers" || ![trip.duration, trip.remaining, trip.reward].every(finite) ||
            !count(trip.workers) || trip.remaining > trip.duration ||
            (trip.remaining > 0 ? !retainedCaravanAccess || trip.workers < 1 || !validReward || trip.duration < minimumDuration - 1e-9 || trip.duration > 60 * trip.workers : trip.duration || trip.workers || trip.reward)) throw new Error("Invalid caravan contract");
        if (!trade.runs && Object.values(trade.active).some(Boolean)) throw new Error("Unfunded active supplies");
        if (!finite(festival.bonus) || festival.bonus < 1 || !finite(festival.elapsed) || !finite(festival.earned) ||
            !count(festival.runs) || festival.earned > data.freeTime.points.toNumber() + 1e-8) throw new Error("Invalid Festival progress");
        const ids = festivalTargets.map(target => target.id);
        if (Object.keys(festival.started).sort().join() !== [...ids].sort().join() ||
            Object.values(festival.started).some(value => typeof value !== "boolean")) throw new Error("Invalid Festival starts");
        if (Object.keys(festival.levels).sort().join() !== [...ids].sort().join() || !Object.values(festival.levels).every(count) ||
            (festival.challenge !== "" && !ids.includes(festival.challenge))) throw new Error("Invalid Festival challenge");
        for (const target of festivalTargets) {
            const level = festival.levels[target.id];
            if (target.maxLevels !== null && (level > target.maxLevels || (festival.challenge === target.id && level === target.maxLevels))) {
                throw new Error("Completed Festival target");
            }
            // Calendar progress may predate the Winter entry gate; retain that earned history.
            if (target.id !== "year" && target.predecessor && challengeStarted(target.id, festival) && !challengeStarted(target.predecessor, festival)) {
                throw new Error("Locked Festival target");
            }
        }
        if (!festival.runs) {
            const invalidEntry = festivalTargets.some(({id}) => id !== "spring" && challengeStarted(id, festival));
            if (festival.bonus !== 1 || invalidEntry || festival.levels.spring || (festival.started.spring && festival.challenge !== "spring")) {
                throw new Error("Only Spring preparation can precede the first Festival");
            }
        }
    }
    // The editor works on a detached player. Only explicitly edited fields are applied.
    const housingFields = ["basic", "roofs", "bricks", ...houseIds];
    const resourceGroups = [
        {title: "Settlement", ids: ["population", "food", "water", "fire", "craft", "organization", "money", "freeTime"]},
        {title: "School", ids: ["study", ...subjectIds]},
        {title: "Shelter", ids: housingFields},
        {title: "Legacy resources", ids: ["education", "culture"]},
    ];
    function resourceEditor(data = player()) {
        const {school, equipment, fire} = data.civ;
        const values = {population: data.points.toNumber(), fire, study: school.study,
            basic: basicHuts(data.shelter.homes, equipment)};
        const labels = {...names, population: "Population", fire: "Fire", study: "Study",
            basic: "Basic huts", roofs: "Thatched huts", bricks: "Brick huts",
            longhouse: "Longhouses", roundhouse: "Roundhouses", domus: "Domus"};
        for (const id of Object.keys(names)) if (id !== "shelter") values[id] = data[id].points.toNumber();
        for (const id of housingFields) if (id !== "basic") values[id] = equipment[id];
        for (const id of subjectIds) {
            labels[id] = subjects[id].field + " Knowledge";
            values[id] = school[id].knowledge;
        }
        return {values, labels, groups: resourceGroups, founded: school.founded};
    }
    function editorHousing(values, equipment = player().civ.equipment, data = player()) {
        return housingCapacity(+values.basic + +values.roofs + +values.bricks, {
            ...equipment, roofs: +values.roofs, bricks: +values.bricks, longhouse: +values.longhouse,
            roundhouse: +values.roundhouse, domus: +values.domus,
        }, data, values.organization);
    }
    function editResources(data, changes) {
        const {values, labels} = resourceEditor(data);
        const {school, equipment, improvements, festival} = data.civ;
        if (!changes || !Object.keys(changes).length) return "Change a resource first.";
        for (const [id, value] of Object.entries(changes)) {
            if (!Object.hasOwn(values, id)) return "Unknown resource.";
            const minimum = id === "population" ? 1 : 0;
            const whole = !["food", "water", "fire", "freeTime", "money"].includes(id);
            if (!Number.isFinite(value) || value < minimum || value > Number.MAX_SAFE_INTEGER || (whole && !Number.isInteger(value))) {
                return labels[id] + " requires a " + (whole ? "whole " : "") + "number from " + minimum + " to " + Number.MAX_SAFE_INTEGER + ".";
            }
            values[id] = value;
            if (id === "population") data.points = new Decimal(value);
            else if (id === "fire") data.civ.fire = value;
            else if (id === "study" || subjectIds.includes(id)) {
                if (value > 0) school.founded = true;
                if (id === "study") school.study = value;
                else school[id].knowledge = value;
            } else if (housingFields.includes(id)) {
                if (id === "basic") continue;
                equipment[id] = value;
                if (value > 0) {
                    improvements[materialFor(id).id] = true;
                    if (id === "domus") improvements.copper = true;
                }
            } else {
                const layer = data[id];
                layer.points = new Decimal(value);
                layer.best = layer.best.max(value);
                layer.total = layer.total.max(value);
                if (id === "freeTime") festival.earned = Math.min(festival.earned, value);
            }
        }
        if (housingFields.some(id => Object.hasOwn(changes, id)) || Object.hasOwn(changes, "organization")) {
            const capacity = editorHousing(values, equipment, data);
            if (!Number.isSafeInteger(capacity)) return "Housing capacity is too large.";
            data.shelter.homes = values.basic + values.roofs + values.bricks;
            data.shelter.points = new Decimal(capacity);
        }
        if (Object.hasOwn(changes, "organization")) {
            if (milestoneBenefitAvailable("workRosters", data)) improvements.overseer = improvements.hutForeman = true;
            trimStaffing(data);
        }
        return "";
    }

    function validateData(data, colony = false) {
        const count = value => Number.isSafeInteger(value) && value >= 0;
        const finite = value => Number.isFinite(value) && value >= 0;
        if (!colony) progression.validate(data);
        if (!Object.hasOwn(progression.nodes,data.tab) && data.tab !== "energy" && !Object.hasOwn(names, data.tab) && !Object.hasOwn(schools, data.tab)) throw new Error("Invalid civilization resource selection");
        if (!count(data.points.toNumber()) || data.points.lt(1)) throw new Error("Invalid Population count");
        for (const id of Object.keys(names)) if (data[id].points.lt(0) || data[id].best.lt(0) || data[id].total.lt(0)) throw new Error("Negative " + names[id]);
        for (const id of ["food", "water"]) if (data[id].sites !== 0 || data[id].storage !== 0) throw new Error("Retired supply infrastructure");
        const civ = data.civ;
        const a = civ.offices;
        if (!a || Object.keys(a).sort().join() !== Object.keys(emptyOrders()).sort().join() ||
            officeKeys.some(key=>!count(a[key]) || a[key] > workerLimit(5,data)) ||
            !count(a.semesters) || a.semesters > queueCapacity("registrars",data) ||
            !a.classes || typeof a.classes !== "object" || Array.isArray(a.classes) ||
            Object.entries(a.classes).some(([id,row])=>!Object.hasOwn(civ.school.classrooms,id) ||
                !Number.isInteger(row.teachers) || row.teachers < 0 || row.teachers > 1 ||
                !Number.isInteger(row.students) || row.students < 0 || row.students > 5) ||
            !a.census || Object.keys(a.census).some(key=>![...preferences,...officeKeys].includes(key) || !count(a.census[key])) ||
            [...orderKeys,"reserve","foodReserve","timeReserve","project"].some(key=>!validSetting(key,a[key])))
            throw new Error("Invalid administrative orders");
        if (Object.hasOwn(civ, "tierThreeChoice") || Object.hasOwn(civ, "tierThreeUnlocked")) throw new Error("Retired tier-three selection state");
        // Selections may be dormant after spending. Validate their absolute
        // saved scale/ranges; runtime access still uses current balances.
        if (!Number.isSafeInteger(civ.councilScale) || civ.councilScale < 0 || civ.councilScale > Math.floor(Number.MAX_SAFE_INTEGER / 5)) throw new Error("Invalid Council scale");
        const imp = civ.improvements;
        if (Object.hasOwn(civ, "fireBuyables")) throw new Error("Retired Fire buyables");
        if (Object.keys(civ.equipment).sort().join() !== [...equipmentIds].sort().join() || !Object.values(civ.equipment).every(count)) throw new Error("Invalid equipment levels");
        for (const row of materialDefinitions) {
            if (row.items.some(id => civ.equipment[id] > 0) && !imp[row.id]) throw new Error("Equipment material is locked");
            if (row.items.includes(civ.project) && !imp[row.id]) throw new Error("Construction material is locked");
        }
        if (!finite(civ.fire) || !Number.isFinite(civ.fire * civ.fire) || !count(civ.fireTenders) || civ.fireTenders > Math.floor(5 * workerMultiplier(civ.councilScale)) ||
            !count(civ.cooks) || civ.cooks > Math.floor(5 * workerMultiplier(civ.councilScale)) || Object.hasOwn(civ, "cookingLevel")) throw new Error("Invalid Fire state");
        if (Number(data.version) < 0.6) {
            // Preserve earned balances and retired improvement counts while
            // retiring their automatic unlock and unfinished labor-only project.
            for (const id of ["money", "freeTime", "education", "culture"]) data[id].unlocked = false;
            if (civ.project === "shelter-comfort") {
                civ.project = "";
                civ.projectWork = 0;
                civ.laborers = 1;
            }
        }
        validateTierThreeData(data);
        const school = civ.school, rooms = Object.entries(school.classrooms);
        // Legacy saves can own a full set of rooms in each former school.
        if (!count(school.study) || rooms.length > maximumClassrooms * subjectIds.length ||
            subjectIds.some(id => !count(school[id].knowledge)) ||
            (!school.founded && (rooms.length || school.study || subjectIds.some(id => school[id].knowledge))))
            throw new Error("Invalid school ownership or balance");
        for (const [index, [id, room]] of rooms.entries()) {
            if (id !== String(index + 1) || !room || typeof room !== "object" || Array.isArray(room) ||
                Object.keys(room).sort().join() !== "remaining,study" || !count(room.remaining) || room.remaining > classRules.seconds ||
                !count(room.study) || room.study > classStudy || Boolean(room.study) !== Boolean(room.remaining)) throw new Error("Invalid classroom record");
        }
        if (!count(school.study + studyAward(pendingSchoolStudy(school), data).whole)) throw new Error("Invalid pending Study");
        syncResourceAccess(data);
        for (const id of ["money", "freeTime"]) {
            if (data[id].unlocked !== resourceAvailable(id, data)) throw new Error("Invalid branch discovery");
        }
        if (!resourceVisible(data.tab, data)) data.tab = "food";
        // These 0.1 priorities belonged to continuous production. Current repeat
        // orders offer short-trip or large-harvest ordering only.
        if (["water", "shelter"].includes(civ.priority)) civ.priority = "balanced";
        if (Object.keys(civ.improvements).some(id => !Object.hasOwn(improvementDefinitions, id)) ||
            Object.values(civ.improvements).some(value => typeof value !== "boolean")) throw new Error("Invalid improvements");
        if (Object.keys(civ.features).sort().join() !== "buyables,hunting,huts" || Object.values(civ.features).some(value => typeof value !== "boolean")) throw new Error("Invalid feature discoveries");
        if (Object.keys(civ.overseers).sort().join() !== "food,huts" || Object.values(civ.overseers).some(value => !Number.isInteger(value) || value < 0 || value > Math.floor(5 * workerMultiplier(civ.councilScale)))) throw new Error("Invalid overseer staffing");
        if (Object.hasOwn(civ, "expeditionMultipliers")) throw new Error("Retired expedition lengths");
        if (!civ.routeLevels || Object.keys(civ.routeLevels).sort().join() !== "gather,hunt" ||
            Object.values(civ.routeLevels).some(value => value !== null && (!Number.isSafeInteger(value) || value < 0))) throw new Error("Invalid route level selection");
        if (typeof civ.preparedHut !== "boolean" || (civ.preparedHut && civ.project !== "shelter-home")) throw new Error("Invalid prepared construction");
        if (!count(data.shelter.homes) || !count(data.shelter.comfort) || basicHuts(data.shelter.homes, civ.equipment) < 0 || !data.shelter.points.eq(housingCapacity(data.shelter.homes, civ.equipment, data))) throw new Error("Invalid housing capacity");
        if (!finite(civ.projectRequiredWork) || (civ.project ? civ.projectRequiredWork <= 0 : civ.projectRequiredWork !== 0) ||
            (civ.project === "shelter-home" ? !["basic", "roofs", "bricks"].includes(civ.projectTier) : civ.projectTier !== "") ||
            (civ.projectTier === "roofs" && !imp.crafting) || (civ.projectTier === "bricks" && !imp.clay)) throw new Error("Invalid construction tier or work snapshot");
        if (Object.keys(data.food.routes).sort().join() !== "farm,gather,hunt" || !Object.values(data.food.routes).every(count)) throw new Error("Invalid Food routes");
        if (data.food.routes.farm) throw new Error("Retired Food routes");
        const projectIds = Object.keys(buyableNames);
        if (!Array.isArray(civ.projectQueue) || civ.projectQueue.length > queueCapacity("architects",data) ||
            (civ.projectQueue.length > 0 && !imp.workQueue) ||
            (civ.queueHeadPaused && (!imp.laborerCrews || civ.laborers || civ.project || !civ.projectQueue.length)) ||
            civ.projectQueue.some(id => !projectIds.includes(id) || ["roofs", "bricks"].includes(id))) throw new Error("Invalid construction queue");
        if (!["balanced", "food"].includes(civ.priority) ||
            (civ.project !== "" && !projectIds.includes(civ.project)) ||
            !finite(civ.projectWork) || !count(civ.projectJobs) || civ.projectJobs < 1 || civ.projectJobs > hutBatchLimit ||
            (imp.laborerCrews ? !count(civ.laborers) || civ.laborers > workerLimit(5, data) : ![0, civ.projectJobs].includes(civ.laborers)) || (!civ.project && (civ.projectJobs !== 1 || (!imp.laborerCrews && civ.laborers !== 1))) ||
            (civ.project !== "shelter-home" && civ.projectJobs !== 1) ||
            !count(civ.hutRepeat) || civ.hutRepeat > 5 * (civ.overseers.huts+civ.offices.servants) || !finite(civ.growth) || civ.growth >= 1 ||
            !finite(civ.tickRemainder) || civ.tickRemainder >= 1 + 1e-8) throw new Error("Invalid civilization progress");
        if (!Number.isInteger(civ.waterWorkers) || civ.waterWorkers < 1 || civ.waterWorkers > workerLimit(5, data)) throw new Error("Invalid Water crew selection");
        if (Object.keys(civ.actions).sort().join() !== "gather,hunt,water") throw new Error("Invalid action types");
        if (!count(civ.shortage.losses) || !finite(civ.shortage.elapsed) || civ.shortage.elapsed > 20) throw new Error("Invalid shortage countdown");
        const {field, ingredients, farmers, fireExposure} = civ;
        if (!finite(fireExposure) || fireExposure >= 1) throw new Error("Invalid Fire exposure");
        if (![ingredients.produce, ingredients.meat, ingredients.grain].every(finite) ||
            !Object.keys(ingredients).every(id => Object.hasOwn(foods, id) && finite(ingredients[id])) ||
            Math.abs(Object.values(ingredients).reduce((sum, part) => sum + part, 0) - 1) > 1e-8) throw new Error("Invalid Food composition");
        if (!count(farmers) || farmers > workerLimit(5, data) || !finite(field.elapsed) || field.elapsed >= 60 ||
            !count(field.plots) || field.plan.length < field.plots || !field.plan.every(value => value === 0 || value === 1) ||
            !Number.isFinite(seedPerPlot * 2 ** (field.plan.length - 1)) ||
            (!field.plots && field.elapsed) || !finite(field.tended) || (field.tended && (!imp.cropTending || field.elapsed <= 15)) ||
            (field.irrigated && field.elapsed < 15) || (!imp.farming && (farmers || field.plan.length))) throw new Error("Invalid farm");
        const {ranch} = civ;
        if (Object.keys(civ.pausedStages).sort().join() !== "mills,ovens,smoke,vats" ||
            Object.values(civ.pausedStages).some(value => typeof value !== "boolean") ||
            !count(civ.harvests) || typeof civ.fermentationTarget !== "string" || !Object.hasOwn(fermentationInputs, civ.fermentationTarget)) throw new Error("Invalid Food processing");
        if (!count(ranch.workers) || ranch.workers > workerLimit(5, data) || !count(ranch.target) ||
            ranch.target < 10 || ranch.target > 100 || !finite(ranch.herd) || ranch.herd < 2 ||
            ranch.herd > ranchCapacity(civ) || !Object.hasOwn(breeds, ranch.breed) ||
            (!school.science.earned.breeding && ranch.breed !== "cattle") ||
            (!school.science.earned.husbandry && (ranch.workers || ranch.herd !== 2))) throw new Error("Invalid Ranch");
        let crews = farmers + ranch.workers + activeFireTenders(data) + activeCooks(data) + civ.trade.caravan.workers +
            activeClasses(data).reduce((total, room) => total + classWorkers(room), 0) + (civ.project || imp.laborerCrews ? civ.laborers : 0);
        // Water trips may predate a Council reduction. Validate their crew against
        // the total population below. Hunting can predate spear reductions.
        for (const [id, state] of Object.entries(civ.actions)) {
            if (![state.remaining, state.duration, state.reward].every(finite) || Object.hasOwn(state, "cookingBonus") || !count(state.workers) || !count(state.completed) ||
                !count(state.jobs) || state.jobs > (id === "water" ? 1 : 5) || (state.remaining > 0 && state.jobs < 1) ||
                (id !== "water" && state.workers > state.jobs * (id === "hunt" ? huntingCrew(actionBase.hunt.workers, data.food.routes.hunt) : actionBase[id].workers)) || state.remaining > state.duration ||
                (state.remaining > 0 && state.workers === 0 && !(actionBase[id].resource === "food" && civ.improvements.autonomousFood)) ||
                (!state.remaining && (state.duration || state.workers || state.reward || state.jobs)) ||
                !count(state.repeat) || state.repeat > 5 * (civ.overseers.food+civ.offices.servants) || (id === "water" && state.repeat !== 0)) throw new Error("Invalid action state");
            crews += state.workers;
        }
        if (crews > data.points.toNumber() + mathValue("workers", data) + 1e-9) throw new Error("Overcommitted workers");
        validateKnowledge(data);
        for (const [id, item] of Object.entries(techniques)) {
            if (imp[id] && (!school.science.earned[item.research] || (item.material && !imp[item.material]))) {
                throw new Error("Missing prerequisite for " + item.name);
            }
        }
        for (const {id, clay} of productUpgrades) {
            if (imp[id] && !(clay ? school.science.earned.kilns : imp.bronze)) {
                throw new Error("Missing prerequisite for " + improvementDefinitions[id].name);
            }
        }
        for (const material of scienceMaterials) {
            if (imp[material.id] && !school.science.earned[material.research]) throw new Error("Invalid research material");
        }
        releaseUnavailableWorkers(data);
        awardDiscoveries(data);
        if (!colony && !data.empire.authority) withTown(data, progression.record);
    }
    // Build the reference only when opened. Keep prices and live rates on the controls.
    function rulesAppendix() {
        const groups = [];
        function section(id, title, entries) {
            groups.push({id, title, entries});
            return entries;
        }
        section("population", "Population and workers", [
            ["Growth", "Growth requires free housing and household reserves of Food and Water. Abundance rewards surplus supplies and spare housing. Check Growth for the current limit."],
            ["Shortages", "Running out of Food or Water starts a countdown. Population losses release workers. The last survivor remains available for recovery."],
            ["Assignments", "Trips, classrooms, Council and ongoing jobs draw from the same Population. Check Population for current assignments. Lower worker limits can release staff and trim queues."],
        ]);
        section("energy", "Energy", [
            ["Fire tenders", "Tenders produce more Fire as storage fills. Assign zero to stop tending. Stored Fire still burns out. Huts increase capacity."],
            ["Overheating", "Growth benefits stop increasing at capacity. Each Fire above capacity adds 1 Fire per minute to burnout. At 110%, 125% and 150% of capacity, lose one tender every 30, 10 and 3 seconds respectively. The last person survives."],
            ["Cooks", "Cooks use Fire continuously, even between expeditions. Burnout takes priority. Cooking improves meals in proportion to the fuel available. Zero Cooks stops fuel use. A shortage releases Cooks before tenders."],
        ]);
        section("food", "Food", [
            ["Gather and Hunt", "Manual trips can start at or below capacity and return the full haul. Spoilage per minute equals the current surplus Food. Automatic orders wait for space for the full yield, including incoming Food."],
            ["Food quality", "At 100Q Food gives no bonuses. Each effect scales with the food share and Quality above 100Q. At 200Q a full stock of Berries gives +50% Growth, Meat +50% Work, or Grain +50% Food efficiency. Divide Food demand by 1 plus efficiency. Food Preservation lets Cooks smoke Meat for 1 Fire per 100, adding up to 100% trade value and reducing Food spoilage by up to 50% before scaling. Spoilage cannot fall below zero."],
            ["Grain processing", "Cooks share 1 Food per second each across enabled recipes with available stock. Each step replaces an equal amount of its input. Grain products retain Grain efficiency. Grain ferments into Beer and Berries into Wine. Wine keeps berry Growth and adds 200% trade value. Baking enables Flatbread to ferment into Leavened bread. Baking costs 1 Fire per 100 and fermentation costs 1 Water per 10. Flour adds 25% trade value. Flatbread adds 50% trade and 25% Growth. Leavened bread adds 100% trade and 50% Growth. Beer adds 200% trade and 50% Time production. Only the final stage counts, scaled by share and Quality above 100Q. Caravan payouts lock at departure."],
            ["Route levels", "Choose how many purchased levels to use on the next trip. Zero uses the base route. Explore farther afield trades time for yield. Hunt bigger game trades crew size for yield."],
            ["Seed plots", "Pay 5 Food for the first plot. Each additional plot costs twice as much. Select a plot to toggle replanting. Removing an unplanted addition refunds its cost. Each standing plot reserves 5 Grain for seed. Unused seed returns at harvest end."],
            ["Farmers", "One Farmer takes 15 seconds per plot to plant and 20 to harvest before speed bonuses. More Farmers split the work. Growing takes 25 seconds even without Farmers. Grain arrives throughout Harvest."],
            ["Irrigation", "Once per Growing phase, spend 20 Water above household reserves for 50% more Grain. Automatic irrigation uses the same rules."],
        ]);
        section("water", "Water", [
            ["Water collectors", "Each collector brings a full load. Crew size changes yield but not duration. A manual trip can start at or below capacity and always delivers its full load."],
            ["Storage", "Springs and pipes keep producing above capacity. Each minute’s seepage rate equals the current excess Water. Irrigation uses only Water above the household reserve."],
        ]);
        section("shelter", "Shelter", [
            ["Huts", "A new settlement has two places. Basic, thatched and brick huts add 4, 5 and 6 places each. Learning a material does not change completed huts."],
            ["Houses", "The Houses stack opens at 8 Organization. Complete each tier before starting the next. Houses add housing separately from huts."],
        ]);
        section("craft", "Craft", [
            ["Metalworking", "Completed Copper-tier builds grant metal XP once at the highest learned grade. Copper gives 1, Refined Copper 2, Cast metal 3, Bronze 5, Tempered bronze 8 and Iron 12. Converting Study resets XP."],
            ["Develop Craft", "At " + craftPopulationRequirement + " Population or more, gain 1 Craft plus 1 per two people before modifiers. Spend Craft on materials and equipment. Holding it gives no production bonus."],
            ["Equipment", "Learn a material to unlock its equipment on the corresponding resource pages. Each purchase builds one level. A full tier reveals the next available material."],
        ]);
        section("organization", "Organization", [
            ...organizationRewards.map(item => [item.requirement + " · " + item.name, item.reward]),
            ["Held Organization", "Held Organization reduces upkeep and speeds Work. Kept milestones can stay active below their normal requirements. Council staffing still uses the held amount."],
        ]);
        section("money", "Money", [
            ["Merchants", "Pay Food provisions at departure. Crew size changes payout and cost, not trip duration. Changing Merchants affects the next trip. Recall forfeits provisions and payout and stops repeats."],
            ["Fund expedition", "Funding spends all Money and the selected supply costs. Incoming supplies replace active supplies. Gold rings show active levels, white dots show the next selection. Prepaid levels already count toward the next run."],
            ...Object.entries(supplyDefinitions).map(([id, item]) => {
                const unlock = Object.values(supplyUnlockDefinitions).find(upgrade => upgrade.supply === id);
                return [item.name, item.description + (unlock ? " Permanent unlock · " + unlock.name + "." : "")];
            }),
            ...Object.values(tradeUpgradeDefinitions).filter(item => !item.disabled).map(item => [item.name, item.description]),
        ]);
        section("freeTime", "Time", [
            ["Time income", "Each free worker generates one Time per minute before bonuses. Income pauses below the required Organization."],
            ["Season challenges", "Prepare for Spring, Summer, Autumn and Winter in order. While Time is visible, you can start or retry a season below 10 Organization. Earning Time, finishing a season and starting calendar challenges still require milestone 10. Spring unlocks Hold festival. Each completed season adds its effect until the next subject prestige."],
            ["Hold festival", "Spend all Time. Strength is 1 + √(Time / 100) × (1 + 0.1 × completed calendar levels). Let B be strength minus one. Spring multiplies growth by 1 + 2B. Summer divides Water upkeep, Autumn multiplies Food storage and Winter divides Food upkeep by 1 + 0.1B."],
            ["Calendar challenges", "Year requires Solar Calendar and Winter. Year, Month, Week, Day, Hour, Minute and Second each need the preceding completion and the matching Astronomy discovery. Starting Year or a shorter interval reveals the next challenge. Each level adds 10% of Festival strength above 1× to its interval’s Time multiplier. Multiply the seven interval multipliers together for total Time production. The Festival that earns the level includes it immediately."],
            ["Deadlines", "Earn and spend the level squared in fresh Time at one Festival. Seasons have no deadline. Calendar deadlines are fixed and include simulated offline time. Funding or holding a Festival restarts the attempt clock and fresh Time count."],
        ]);
        section("school", "School and Knowledge", [
            ["Classrooms", "Start all selected classes together. Only one semester can run at a time. Each class needs one teacher and one to five students. After 60 seconds each student earns one Study. Interrupted classes give no refund or Study."],
            ["Subjects", "Convert all Study into one subject at 1:1. Writing composes Scrolls, Codices and Bound Books. Math disciplines unlock permanently from total Knowledge invested at once. Use + or − to invest or withdraw. Percentages round down from unassigned Knowledge or that discipline’s investment. Bonuses switch off below their thresholds. Free assigned bonus workers before withdrawing Algebra. Science awards discoveries for meeting goals during the current Tier 4 run."],
            ["Science", "Study previews reachable discoveries after their parent is earned. Production counts across lower prestiges. Converting Study in any subject resets those counters and keeps earned discoveries."],
        ]);
        section("prestige", "Prestige and retention", [
            ["Craft and Organization", "Each keeps the other balance. Population and stocks restart, Fire clears and running classes end. See Reset and Keeps for the exact changes before developing."],
            ["Funding and Festivals", "Funding keeps Time. Festivals keep Money. Both reset lower layers, including Craft and Organization. Time challenge starts also clear lower progress."],
            ["Writing", "Equip one work to protect its subjects. Three distinct Scrolls unlock Codices for free. Three distinct Codices unlock Bound Books. Written Knowledge includes your available balance and the value of your works and Editions. Rebinding replaces the original and preserves its unlock credit. Editions improve every work containing a subject. Solar Calendar unlocks Seasonal Rites. Equip it to keep completed seasons through subject prestiges. Festival strength resets. Later editions keep one or three calendar levels. Changing scrolls affects future resets. School, Knowledge, books, Math investments and discoveries survive subject prestige."],
        ]);
        section("queues", "Automation and queues", [
            ["Work queue", "Hover over or tap the Work bar to view and remove queued jobs. One buyable runs at a time. Queue up to five unpaid jobs. Jobs pay when they start. Capped jobs are skipped. Canceling a started job loses paid resources and progress."],
            ["Laborers", "Laborers stay assigned between jobs. An unstaffed queued job takes one available worker. Setting zero pauses that job until you resume it."],
            ["Repeat orders", "Each successful automatic start uses one repeat. Busy routes and missing resources or workers preserve the count. Set zero to finish an active job without starting another. Caravan office starts with five trips. Quartermasters, Registrars and Architects add five orders each. Each Civil servant adds five to every unlocked queue. Standing orders run after finite repeats and respect reserves."],
            ["Expedition planner and Hut foreman", "Each supervisor supports five repeats per route or five hut repeats. A hut repeat starts one hut. The foreman and the Laborer building it are separate assignments."],
            ["Current and next trips", "When two values appear, the first is the active trip and the second is the next departure. Active trips keep their original crew, time and reward. Recall releases workers, forfeits the unfinished reward and cancels repeats."],
        ]);
        section("statecraft", "Statecraft and settlements", [
            ["Authority", "Reach 100 held Organization to unlock Statecraft permanently. Your highest simultaneous score sets the Law budget. Increase Population, meet Food, Water, Shelter and safe Fire needs, and balance Craft with Organization, Money with Time and all three subjects."],
            ["Laws", "Enabled Laws reserve Authority even while idle. They run in order each simulated second, including offline. A successful prestige ends the pass. Disable a Law to release its Authority."],
            ["Settlements", "Each settlement has its own workforce, Laws and economy through School. Visit one to manage it while the others continue. Constitutions copy Laws. Settlements share Tier 5 and later progress."],
        ]);
        section("religion","Pantheon and Innovation", [
            ["Offerings","Sacrifices spend the active settlement’s goods first, then other settlements’ goods. Every three gods unlock another slot. Sun and Harvest reveal Fertility. Sun and Earth reveal Forge."],
            ["Innovation","The first god opens Innovation. Advances stay active across every settlement. Advance three times to unlock Philosophy."],
        ]);
        section("philosophy","Wisdom and Time Crystals", [
            ["Reflection","Reflect for one Wisdom. Commit a new distribution at each reflection. Reflection, the Sun trial and crystallization reset only the active settlement through School."],
            ["Time","Reach Temporal Mechanics, then accumulate 10^30 Time. Gain the square root of Time divided by 10^30 (rounded down, up to a million crystals per reset). Time generation is limited to 10^42 per second."],
            ["Worlds","Finish Chrono Engineering to craft Dimensional Cores. Each new world runs alongside your other settlements. Return through Statecraft or Dimensional Engineering."],
        ]);
        const tiers = new Set(equipmentStacks.flatMap(stack => stack.tiers));
        for (const id of new Set([...Object.keys(improvementDefinitions), ...equipmentIds])) {
            if (id === "overseer" || id === "hutForeman") continue; // Listed together under Automation.
            const research = improvementDefinitions[id]?.research;
            if (research && !discovered(research)) continue;
            const item = tiers.has(id) ? equipmentProject(id) : improvementDefinitions[id];
            const group = groups.find(group => group.id === (item.resource === "fire" ? "energy" : item.resource));
            const rule = techniques[id] ? item.description + " " + item.formula : item.description || item.effect;
            if (group && item.name && rule) group.entries.push([item.name, id === "bellows" ? item.effect + ". " + rule : rule]);
        }
        return groups;
    }
    // Statecraft uses the same guards, costs and reset commands as manual play.
    function lawOrders() {
        const orders = {};
        for (const [id,name] of Object.entries(buyableNames)) orders["build:"+id] = ["Build "+name,5,1];
        for (const [id,item] of Object.entries({...improvementDefinitions,...tradeUpgradeDefinitions,...supplyUnlockDefinitions})) {
            if (!item.disabled && !equipmentIds.includes(id) && !["overseer","hutForeman"].includes(id))
                orders["buy:"+id] = ["Buy "+item.name,5,2];
        }
        for (const [id,item] of Object.entries(disciplines)) orders["invest:"+id] = ["Invest in "+item.name,100,25];
        for (const part of components) orders["edition:"+part.id] = ["Improve "+part.name,100,25];
        for (const target of festivalTargets) orders["challenge:"+target.id] = ["Prepare "+target.name,25,15];
        orders.publish = ["Compose and equip a work",100,25];
        orders.council = ["Council of Elders",10,1];
        orders.ranch = ["Ranchers",5,1];
        orders.collectors = ["Water collectors",1,1];
        return orders;
    }
    function executeLaw(action, value, work) {
        const p = player(), c = p.civ;
        const [type,id] = action.split(":");
        const floor = treasury();
        if (floor) {
            if (type === "expedition") return false;
            const cost = type === "buy" ? (tradeUpgradeDefinitions[id]?.cost ?? supplyUnlockDefinitions[id]?.cost ?? improvementDefinitions[id]?.costs?.money ?? 0) :
                type === "school" ? schools.school.cost : type === "room" ? classroomCost(Object.keys(c.school.classrooms).length) :
                type === "semester" ? Math.min(value,Object.keys(c.school.classrooms).length) * classRules.moneyPerTeacher : 0;
            if (cost && amount("money") - cost < floor) return false;
        }
        switch (type) {
            case "build": return !c.project && !c.projectQueue.length && buyProject(id);
            case "buy": return buyUpgrade(id);
            case "invest": return investMath(id,"All");
            case "edition": return upgradeEdition(id);
            case "publish": {
                if (c.school.writing.equipped === work) return false;
                if (!writtenWorks(c.school.writing).includes(work) && !composeScroll(work)) return false;
                return equipScroll(work);
            }
            case "council": return setCouncilScale(value);
            case "ranch": return configureRanch("workers",value);
            case "collectors": return setWaterWorkers(value);
            case "gather": case "hunt": case "water": {
                const trip = actionDefinition(type);
                if (trip.resource === "food" ? !foodRepeatFits(type) : amount("water") + trip.reward > storageCapacity().water) return false;
                return dispatchIfFree(type);
            }
            case "cool": return c.fireTenders > 0 && setFireTenders(c.fireTenders-1);
            case "tenders": return setFireTenders(value);
            case "farmers": return setFarmers(value);
            case "cooks": return setCooks(value);
            case "laborers": return setLaborers(value);
            case "seed": return c.field.plan.length < value && changePlots(1);
            case "irrigate": return irrigate();
            case "craft": case "organization": return prestige(type);
            case "caravan": return setMerchants(value) && sendCaravan();
            case "expedition": return prestige("money",Object.values(c.trade.active).some(Boolean) ? c.trade.active : {food:1});
            case "challenge": {
                if (c.festival.challenge) return (!id || id === c.festival.challenge) && festivalView().qualifies && prestige("freeTime");
                if (id) return startFestivalChallenge(id);
                const target = festivalTargets.map(t => challengeView(t.id)).find(t => t.canStart && !t.level);
                return target && startFestivalChallenge(target.id);
            }
            case "festival": return prestige("freeTime");
            case "school": return foundSchool("school");
            case "room": return Object.keys(c.school.classrooms).length < value && buildClassroom("school");
            case "semester": return startSemester("school",Object.keys(c.school.classrooms).slice(0,value)
                .map(id => ({id,teachers:1,students:5})));
            case "math": case "writing": case "science": return prestigeSubject(type);
            default: return false;
        }
    }
    function refreshTown() {
        updateHousing();
        syncResourceAccess(player());
        trimStaffing(player());
    }
    function progressStock(key,p = player()) {
        if (key === "study") return p.civ.school.study;
        if (key === "people") return p.points.toNumber();
        if (key === "fire") return p.civ.fire;
        return p[key].points.toNumber();
    }
    function resetTown() {
        const p = player();
        p.civ = defaults();
        resetLowerLayers({...scrollKeep(),seasons:[],calendar:{}},true);
        p.civ.message = "A new civilization begins.";
    }
    function continuousProsperity() {
        const c = player().civ;
        addResource("money",amount("freeTime") ** .1 + 1);
        c.festival.bonus = Math.max(c.festival.bonus,festivalMultiplier(amount("freeTime")));
        c.festival.runs = Math.max(1,c.festival.runs);
        c.trade.runs = Math.max(1,c.trade.runs);
        for (const id of Object.keys(c.trade.active)) {
            if (supplyUnlocked(id)) c.trade.active[id] = Math.max(c.trade.active[id],supplyDefinitions[id].max);
        }
    }
    const progression = createProgression({
        player, validWork, workTitle, writingParts:components.map(({id,name}) => ({id,name})), stock:progressStock, resources:Object.keys(names), fresh:defaults, reset:resetTown, refresh:refreshTown,
        credit:addResource, storage:storageCapacity, fireCapacity, orders:lawOrders(), execute:executeLaw,
        craft:() => prestigeGain("craft"), prosper:continuousProsperity,
        schoolTotals() {
            const {math,writing,science} = player().civ.school;
            return {math:math.knowledge + investedTotal(math), writing:writing.knowledge + libraryValue(writing).total,
                science:science.knowledge};
        },
        spend(id,n) {
            if (id === "study") player().civ.school.study -= n;
            else spendCost(id,n);
            if (id === "freeTime") player().civ.festival.earned = Math.min(player().civ.festival.earned,amount("freeTime"));
            if (id === "organization") refreshTown();
        },
        withTown,
    });
    const {chosen,age,speed,factor,worldFactor} = progression;
    function yieldFactor(resource) {
        const food = resource === "food";
        return factor("Production") * worldFactor(food ? "Food" : "Water") *
            (food ? (chosen("harvest") ? 10 : 1) : (chosen("sea") ? 25 : 1)) *
            (age(resource) ? 5 : 1) * speed(resource);
    }
    function storageFactor(resource) {
        const food = resource === "food";
        return factor("Storage") * worldFactor("Storage") *
            (food ? (chosen("harvest") ? 10 : 1) : (chosen("sea") ? 25 : 1)) *
            (age(resource) >= 2 ? (food ? 20 : 25) : 1);
    }
    function commerceFactor() { return factor("Money") * (chosen("commerce") ? 100 : 1) * (age("money") ? 5 : 1); }
    return {progression, rulesAppendix, resourceEditor, editorHousing, editResources, startingSettlement, growthSettings, equipmentProjects, defaults, supply, summary, previewSelection, node, resourceAvailable, projects, canStartProject, startProject, cancelProject, resumeConstruction, setLaborers, buyProject, queueProject, removeQueuedProject, advance, shortageStatus,
        councilAvailable, workerLimit, councilScaleProblem, setCouncilScale, materialRows, fireStatus, setFireTenders, setCooks, changePlots, togglePlot, setFarmers, setWaterWorkers, actionDefinition, canDispatch, dispatch, dispatchIfFree, recall, setRepeat, setHutRepeat, setOverseers, setRouteLevel, upgrades, buyUpgrade, irrigate,
        administration, configure, setSemesterOrders, setMerchants, setCaravanRepeat, sendCaravan, recallCaravan, supplyPurchase, buySupply, startFestivalChallenge, tierThreePreview, festivalMultiplier,
        workUpgradeIds, scrollKeep, writingView, composeScroll, equipScroll, upgradeEdition, mathKnown, mathView, investMath, scienceView, configureRanch, toggleProcessing, toggleBrewing,
        energyColor, schools, foundSchool, buildClassroom, classQuote, semesterPreview, startSemester, startClass, schoolPrestigePreview, prestigeSubject,
        prestige, prestigeGain, prestigeRequirements, prestigePreview, organizationMilestones, organizationPopulationRequirement, investments, canInvest, invest, renameSaveFields, migrateData, validateData};
}
