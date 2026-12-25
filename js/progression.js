// Persistent progress shared by the settlements in one save slot.
// The simulation supplies session-bound commands. No law executes player-written code.
function createProgression(game) {
    const {nodes, governments, gods, ages, axes, breakthroughs, worlds, climates} = progressionContent();
    const {player, stock, credit, spend, reset, execute, schoolTotals, fireCapacity} = game;
    const state = () => player().empire;
    const zeros = table => Object.fromEntries(Object.keys(table).map(key => [key, 0]));
    const settlements = ["Capital", "Village", "Port", "Frontier"];
    const defaults = () => ({
        authority: 0, laws: [], constitutions: {}, active: "Capital", colonies: {}, locations: {Capital: "home"},
        gods: [], chosen: [], trial: false, champion: false, ages: zeros(ages),
        wisdom: 0, axes: zeros(axes), crystals: 0, breakthroughs: [], focus: "school",
        cores: 0, worlds: {}, climate: {},
    });
    const count = value => Number.isSafeInteger(value) && value >= 0;
    const total = record => Object.values(record).reduce((n, value) => n + Math.abs(value), 0);
    const owns = (id, e = state()) => e.breakthroughs.includes(id);
    const chosen = (id, e = state()) => e.chosen.includes(id);
    const age = (id, e = state()) => e.ages[id];
    const speed = (id, e = state()) => owns("local", e) && e.focus === id ? 10 : 1;
    function score() {
        const p = player(), fire = p.civ.fire, pop = p.points.toNumber();
        const met = Number(stock("food") > 0) + Number(stock("water") > 0) +
            Number(stock("shelter") >= pop) + Number(fire > 0 && fire <= fireCapacity());
        const log = x => Math.log2(1 + x);
        const pair = (a, b, scale) => 1 + log(Math.sqrt(stock(a) * stock(b)) / scale) / 3;
        const {math, writing, science} = schoolTotals();
        return Math.floor(log(pop / 5) * (1 + log(met / 4)) * pair("organization", "craft", 10) *
            pair("money", "freeTime", 1000) * (1 + log(Math.cbrt(math * writing * science) / 20)));
    }
    function record() {
        const e = state();
        if (!e.authority && (!player().civ.school.founded || !Object.values(schoolTotals()).every(n => n >= 5))) return;
        e.authority = Math.max(e.authority, 1, score());
    }
    function visible(id, e) {
        switch (id) {
            case "statecraft": return e.authority >= 1;
            case "religion": return e.authority >= 25;
            case "innovation": return e.gods.length > 0;
            case "philosophy": return total(e.ages) >= 3;
            case "chrono": return e.ages.freeTime === ages.freeTime[2].length;
            case "dimensions": return e.breakthroughs.length === Object.keys(breakthroughs).length;
            default: return false;
        }
    }
    const slots = e => Math.min(4, 1 + Math.floor(e.gods.length / 3));
    function node(id) {
        const e = state();
        const [name, symbol, color, tier, unit] = nodes[id];
        const values = {statecraft:e.authority, religion:e.gods.length, innovation:total(e.ages),
            philosophy:e.wisdom, chrono:e.crystals, dimensions:e.cores};
        return {id, name, symbol, color, tier, unit, unlocked:true, advanced:true, value:values[id],
            canPrestige: id === "chrono" ? crystalGain() > 0 : id === "philosophy" && reflection().ready};
    }
    const conditions = {
        always:"Always", full:"Housing full", hungry:"Food below 50%", dry:"Water below 50%",
        hot:"Fire above 90%", people:"Population ≥", food:"Food ≥", water:"Water ≥", money:"Money ≥",
        craft:"Craft ≥", organization:"Organization ≥", freeTime:"Time ≥", study:"Study ≥",
    };
    const actions = {
        gather:["Gather",1,1], water:["Collect water",1,1], hunt:["Hunt",1,1], farmers:["Farmers",1,1],
        tenders:["Fire tenders",1,1], cool:["Remove one tender",1,1], cooks:["Cooks",1,1],
        laborers:["Laborers",5,1], seed:["Seed plot",5,1], irrigate:["Irrigate",5,1],
        craft:["Develop Craft",10,5], organization:["Develop Organization",10,5],
        caravan:["Send caravan",25,5], expedition:["Fund expedition",25,10], festival:["Hold festival",25,15],
        challenge:["Next Time challenge",25,15], school:["Found School",100,20], room:["Build classroom",100,20],
        semester:["Start semester",100,20], math:["Convert to Math",100,25],
        writing:["Convert to Writing",100,25], science:["Convert to Science",100,25],
        ...game.orders,
    };
    const numeric = ["people","food","water","money","craft","organization","freeTime","study"];
    function test(key, value) {
        if (key === "always") return true;
        if (key === "full") return stock("people") >= stock("shelter");
        if (key === "hot") return stock("fire") > fireCapacity() * .9;
        if (key === "hungry" || key === "dry") {
            const id = key === "hungry" ? "food" : "water";
            return stock(id) < game.storage()[id] / 2;
        }
        return stock(key) >= value;
    }
    function cost(law) {
        const base = actions[law.action][2];
        return base === 1 && actions[law.action][1] === 1 && law.when !== "always" ? 3 : base;
    }
    function used(laws) { return laws.reduce((n, law) => n + (law.enabled ? cost(law) : 0), 0); }
    function legal(laws, e) {
        return Array.isArray(laws) && laws.every(law => law && Object.hasOwn(actions, law.action) &&
            (law.action !== "publish" || game.validWork(law.work)) &&
            actions[law.action][1] <= e.authority && Object.hasOwn(conditions, law.when) &&
            Object.hasOwn(conditions, law.and) && (law.and === "always" || e.authority >= 50) &&
            [law.threshold, law.second, law.amount].every(n => Number.isFinite(n) && n >= 0) &&
            count(law.amount) && typeof law.enabled === "boolean") && used(laws) <= e.authority;
    }
    function runLaws() {
        for (const law of state().laws) {
            if (!law.enabled || !test(law.when, law.threshold) || !test(law.and, law.second)) continue;
            const changed = execute(law.action, law.amount, law.work);
            if (changed && (law.action.startsWith("challenge:") || ["craft","organization","expedition","festival","challenge","math","writing","science"].includes(law.action))) break;
        }
    }
    function govern(cmd, arg) {
        const e = state(), list = e.laws.map(law => ({...law}));
        if (cmd === "add") list.push({...arg, enabled:true});
        else if (cmd === "save") {
            if (e.authority < 50 || !settlements.includes(arg)) return false;
            e.constitutions[arg] = list;
            return true;
        } else if (cmd === "apply") {
            if (!Object.hasOwn(e.constitutions, arg)) return false;
            e.laws = e.constitutions[arg].map(law => ({...law}));
            return true;
        } else {
            if (!count(arg) || !list[arg]) return false;
            if (cmd === "remove") list.splice(arg, 1);
            else if (cmd === "toggle") list[arg].enabled = !list[arg].enabled;
            else if (cmd === "up" && arg && e.authority >= 50) list.splice(arg - 1, 0, ...list.splice(arg, 1));
            else return false;
        }
        if (!legal(list, e)) return false;
        e.laws = list;
        return true;
    }
    function factor(effect, e = state()) {
        if (!e?.wisdom) return 1;
        let result = 1;
        for (const [key, [, , left, right]] of Object.entries(axes)) {
            const n = e.axes[key] * (effect === right ? 1 : effect === left ? -1 : 0);
            result *= n > 0 ? 4 ** n : 2 ** n;
        }
        return result;
    }
    function reflection() {
        const e = state(), need = 25 * (e.wisdom + 1) ** 2;
        return {need, ready: Object.values(schoolTotals()).every(n => n >= need) && stock("study") >= need};
    }
    const crystalGain = () => Math.min(1e6, Math.floor(Math.sqrt(stock("freeTime") / 1e30)));
    function nextAge(id) {
        const [name, resource, steps] = ages[id], level = age(id);
        const [price, title, effect] = steps[level] || [];
        const pending = id === "food" && !age("energy") ? "Steam" :
            id === "freeTime" && level === 2 && !state().wisdom ? "1 Wisdom" : "";
        return {id, name, resource, level, title, price, effect, pending,
            current: steps[level-1]?.[1], ready: !!price && !pending && stock(resource) >= price};
    }
    function location(e = state()) { return e.locations[e.active]; }
    function worldFactor(effect, e = state()) {
        const id = location(e), climate = e.climate[id];
        if (effect === "Storage" && climate === "dense") return 10;
        if (effect === "Growth") return (id === "bananas" ? 5 : 1) * (climate === "rapid" ? 4 : 1);
        if (effect === "Water") return id === "ocean" ? 100 : id === "bananas" ? .2 : id === "desert" ? .1 : 1;
        if (effect === "Fire") return id === "ocean" ? .1 : id === "desert" ? 20 : 1;
        if (effect === "Food" && id === "desert") return 5;
        return 1;
    }

    // Settlements share the upper tree but retain their own economy and ordered Laws.
    const placeKeys = ["points", "civ", ...game.resources];
    function snapshot(p) {
        return {...Object.fromEntries(placeKeys.map(k => [k,p[k]])), laws:p.empire.laws};
    }
    function visit(e, name, town, fn) {
        const local = {...town, tab:"food", empire:{...e, active:name, laws:town.laws}};
        game.withTown(local, fn);
        Object.assign(town, snapshot(local));
        e.authority = Math.max(e.authority, local.empire.authority);
    }
    function found(name, world) {
        const e = state();
        if (Object.hasOwn(e.locations,name)) return false;
        const p = player(), local = {empire:{...e, active:name, laws:[]}, tab:"food", civ:game.fresh()};
        for (const key of game.resources) local[key] = {...p[key]};
        e.locations[name] = world;
        game.withTown(local, reset);
        e.colonies[name] = snapshot(local);
        return true;
    }
    function switchTo(name) {
        const p = player(), e = state(), next = e.colonies[name];
        if (!Object.hasOwn(e.colonies,name)) return false;
        e.colonies[e.active] = snapshot(p);
        for (const key of placeKeys) p[key] = next[key];
        e.active = name;
        e.laws = next.laws;
        delete e.colonies[name];
        return true;
    }
    function pooled(resource) {
        return stock(resource) + Object.values(state().colonies).reduce((sum, town) => sum + stock(resource,town), 0);
    }
    function offer(resource, price) {
        if (pooled(resource) < price) return false;
        const e = state();
        const take = () => {
            const value = Math.min(price,stock(resource));
            spend(resource,value);
            price -= value;
        };
        take();
        for (const [name,town] of Object.entries(e.colonies)) if (price > 0) visit(e,name,town,take);
        return true;
    }
    function act(cmd, arg, value) {
        const e = state();
        if (visible("statecraft",e)) {
            if (["add","toggle","remove","up","save","apply"].includes(cmd)) return govern(cmd,arg);
            if (cmd === "found" && e.authority >= 250 && settlements.includes(arg)) return found(arg,"home");
            if (cmd === "visit" && !e.trial) return switchTo(arg);
            if (cmd === "transfer" && e.authority >= 1000 && Object.hasOwn(e.colonies,arg) &&
                ["food","water","money"].includes(value) && stock(value) >= 1000) {
                spend(value,1000);
                visit(e,arg,e.colonies[arg],() => credit(value,1000));
                return true;
            }
        }
        if (visible("religion",e)) {
            if (cmd === "summon" && Object.hasOwn(gods,arg) && !e.gods.includes(arg)) {
                const [,parents,resource,price] = gods[arg];
                if (!parents.every(id => e.gods.includes(id)) || !offer(resource,price)) return false;
                e.gods.push(arg);
                return true;
            }
            if (cmd === "choose" && e.gods.includes(arg) && !e.trial) {
                if (chosen(arg)) e.chosen.splice(e.chosen.indexOf(arg),1);
                else if (e.chosen.length < slots(e)) e.chosen.push(arg);
                else return false;
                game.refresh();
                for (const [name,town] of Object.entries(e.colonies)) visit(e,name,town,game.refresh);
                return true;
            }
            if (cmd === "trial" && !e.champion && e.chosen.length === 1 && chosen("sun")) {
                e.trial = !e.trial;
                if (e.trial) reset();
                return true;
            }
        }
        if (cmd === "advance" && visible("innovation",e) && Object.hasOwn(ages,arg)) {
            const next = nextAge(arg);
            if (!next.ready) return false;
            spend(next.resource,next.price);
            e.ages[arg]++;
            game.refresh();
            for (const [name,town] of Object.entries(e.colonies)) visit(e,name,town,game.refresh);
            return true;
        }
        if (cmd === "reflect" && visible("philosophy",e) && reflection().ready && validAxes(arg,e.wisdom+1)) {
            e.wisdom++;
            e.axes = {...arg};
            reset();
            return true;
        }
        if (visible("chrono",e)) {
            if (cmd === "crystallize" && crystalGain() && count(e.crystals + crystalGain())) {
                e.crystals += crystalGain();
                reset();
                return true;
            }
            if (cmd === "buy" && Object.hasOwn(breakthroughs,arg) && !owns(arg) && e.crystals >= breakthroughs[arg][1]) {
                e.crystals -= breakthroughs[arg][1];
                e.breakthroughs.push(arg);
                return true;
            }
            if (cmd === "focus" && owns("local") && ["school","energy","food","water","shelter","money","freeTime"].includes(arg)) {
                e.focus = arg;
                return true;
            }
        }
        if (visible("dimensions",e)) {
            if (cmd === "core" && e.crystals >= 10 && stock("study") >= 100) {
                e.crystals -= 10;
                spend("study",100);
                e.cores++;
                return true;
            }
            if (cmd === "open" && e.cores && Object.hasOwn(worlds,arg) && !e.worlds[arg] && Object.hasOwn(climates,value)) {
                if (!found(worlds[arg][0],arg)) return false;
                e.worlds[arg] = true;
                e.climate[arg] = value;
                e.cores--;
                return true;
            }
        }
        return false;
    }
    function validAxes(positions,budget) {
        return positions && Object.keys(positions).length === Object.keys(axes).length &&
            Object.keys(axes).every(key => Number.isSafeInteger(positions[key])) && total(positions) <= budget;
    }
    function validate(p) {
        const e = p.empire;
        const subset = (list,table) => Array.isArray(list) && new Set(list).size === list.length &&
            list.every(id => typeof id === "string" && Object.hasOwn(table,id));
        if (![e.authority,e.wisdom,e.crystals,e.cores].every(count) ||
            (e.gods.length && !visible("religion",e)) || (total(e.ages) && !visible("innovation",e)) ||
            (e.ages.food && !e.ages.energy) || (e.wisdom && !visible("philosophy",e)) ||
            (visible("chrono",e) && !e.wisdom) || ((e.crystals || e.breakthroughs.length) && !visible("chrono",e)) ||
            ((e.cores || Object.keys(e.worlds).length) && !visible("dimensions",e)) ||
            Object.keys(e.worlds).some(id => !Object.hasOwn(worlds,id) || e.locations[worlds[id][0]] !== id) ||
            Object.keys(e.climate).some(id => !Object.hasOwn(e.worlds,id)) ||
            Object.keys(e.ages).length !== Object.keys(ages).length || !validAxes(e.axes,e.wisdom) ||
            !legal(e.laws,e) || !Object.entries(e.constitutions).every(([name,list]) => settlements.includes(name) && legal(list,e)) ||
            !subset(e.gods,gods) || !subset(e.chosen,gods) || !subset(e.breakthroughs,breakthroughs) ||
            e.chosen.length > slots(e) || e.chosen.some(id => !e.gods.includes(id)) ||
            e.gods.some(id => !gods[id][1].every(parent => e.gods.includes(parent))) ||
            (e.trial && (e.chosen.length !== 1 || !chosen("sun",e))) ||
            !Object.keys(ages).every(id => count(e.ages[id]) && e.ages[id] <= ages[id][2].length) ||
            !Object.hasOwn(ages,e.focus) || !Object.hasOwn(e.locations,e.active) ||
            Object.hasOwn(e.colonies,e.active) || !Object.hasOwn(e.locations,"Capital") ||
            Object.keys(e.locations).length !== Object.keys(e.colonies).length + 1 ||
            Object.keys(e.colonies).some(name => !Object.hasOwn(e.locations,name) || !legal(e.colonies[name].laws,e)) ||
            Object.entries(e.locations).some(([name,id]) => id === "home" ? !settlements.includes(name) :
                !e.worlds[id] || worlds[id]?.[0] !== name || !Object.hasOwn(climates,e.climate[id]))) {
            throw new Error("Invalid civilization progression");
        }
    }
    function tick() {
        const e = state();
        record();
        if (!e.authority) return;
        if (e.trial && stock("people") >= 10000) { e.trial = false; e.champion = true; }
        runLaws();
        if (age("money") >= 2) credit("money",stock("people"));
        if (owns("development")) {
            credit("craft",game.craft());
            credit("organization", Math.max(1, Math.floor(stock("people") / 4)));
            game.refresh();
        }
        if (owns("prosperity")) game.prosper();
        if (owns("education") && player().civ.school.founded) {
            const school = player().civ.school;
            for (const id of ["math","writing","science"]) {
                const next = school[id].knowledge + Math.max(1,school.study);
                if (next <= 1e14) school[id].knowledge = next;
            }
        }
    }
    function advance(step) {
        const e = state();
        const rate = (chosen("time") ? 3 : 1) * (owns("global") ? 2 : 1);
        for (let i=0; i<rate; i++) {
            step(1);
            for (const [name,town] of Object.entries(e.colonies)) visit(e,name,town,() => step(1));
        }
    }
    function view() {
        const e = state();
        return {e, governments, conditions, actions, numeric, writingParts:game.writingParts, settlements, axes, breakthroughs, worlds, climates,
            score:score(), used:used(e.laws), laws:e.laws.map(law => ({...law,cost:cost(law),title:law.action === "publish" ? game.workTitle(law.work) : ""})),
            slots:slots(e), gods:Object.entries(gods).filter(([,g]) => g[1].every(id => e.gods.includes(id)))
                .map(([id,[name,,resource,price,bonus]]) => ({id,name,resource,price,bonus,held:pooled(resource)})),
            ages:Object.keys(ages).map(nextAge), reflection:reflection(), crystals:crystalGain(),
            coreReady:e.crystals >= 10 && stock("study") >= 100};
    }
    return {nodes, defaults, visible, node, validate, act, tick, advance, view, age, speed, chosen, owns, factor,
        location, worldFactor, record, placeKeys};
}
