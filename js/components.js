/** Integer selection stays controlled by the caller, including rejected commands. */
function createRangeControl(preview = null) {
    return {
        props: {
            id: {type: String, required: true}, label: {type: String, required: true},
            value: {type: Number, required: true}, min: {type: Number, default: 0},
            activeLevels: {type: Number, default: 0},
            max: {type: Number, required: true}, color: {type: String, default: 'var(--points)'},
            disabled: {type: Boolean, default: false},
        },
        emits: ['change'],
        data: () => ({startValue: null}),
        beforeUnmount() { this.cancelPreview(); },
        watch: {
            disabled(value) { if (value) this.cancelPreview(); },
            max(value) { if (value <= 7) this.cancelPreview(); },
        },
        methods: {
            previewInput(event) {
                const value = Number(event.target.value);
                if (!this.disabled && value >= this.min && value <= this.max) preview?.(this.id, value);
                else this.cancelPreview();
            },
            cancelPreview() { preview?.(this.id, null); },
            endDrag(event) {
                // Native change follows pointerup, except when dragged back to the start.
                if (event.target.value === this.startValue) this.cancelPreview();
                this.startValue = null;
            },
            choose(value, event) {
                this.cancelPreview();
                if (!this.disabled && value >= this.min && value <= this.max) this.$emit('change', value);
                // A command can reject without changing props; restore native input state too.
                this.$nextTick(() => {
                    if (event.target.type === 'checkbox') event.target.checked = Number(event.target.value) <= this.value;
                    else event.target.value = String(this.value);
                });
            },
            toggle(level, event) {
                const next = level === this.value ? Math.max(this.min, level - 1) : level;
                this.choose(next, event);
            },
        },
        template: `<div :id="id" class="range-control" role="group" :aria-labelledby="id + '-label'" :style="{'--range-color': color}">
            <span :id="id + '-label'" class="range-label">{{label}}</span>
            <div v-if="max <= 7" class="range-steps">
                <label v-for="level in max" :key="level" class="range-step" :class="{'active-level': level <= activeLevels}">
                    <input type="checkbox" :value="level" :checked="level <= value" :disabled="disabled || level < min"
                        :aria-description="level <= activeLevels ? 'Active this run' : null"
                        :aria-label="label + ': set ' + level" @change="toggle(level, $event)">
                </label>
            </div>
            <!-- Keep the physical scale at zero; min constrains choices, not the displayed count. -->
            <input v-else type="range" min="0" :max="max" step="1" :value="value" :disabled="disabled"
                @input="previewInput" @pointercancel="cancelPreview" @blur="cancelPreview"
                @pointerdown="startValue = $event.target.value" @pointerup="endDrag" :aria-labelledby="id + '-label'" @change="choose(Number($event.target.value), $event)" @keydown.home.prevent="choose(min, $event)">
        </div>`,
    };
}

/** One layout for Food expeditions, Water collection and Money caravans. */
function createJobRow() {
    return {
        props: {
            job: {type: Object, required: true}, unit: {type: String, required: true},
            color: {type: String, required: true}, formatNumber: {type: Function, required: true},
            frozen: {type: Boolean, default: false}, showSend: {type: Boolean, default: true},
            sendLabel: {type: String, required: true}, recallLabel: {type: String, required: true},
            details: {type: Function, required: true},
            sendHelp: {type: String, default: ''},
        },
        emits: ['send', 'recall', 'repeat'],
        methods: {
            actionHelp() { return this.details(this.job, this.sendHelp); },
            stat(current, next) {
                const changed = this.job.active && this.formatNumber(current) !== this.formatNumber(next);
                return changed ? this.formatNumber(current) + ' > ' + this.formatNumber(next) : this.formatNumber(this.job.active ? current : next);
            },
        },
        template: `<div class="action-row" :data-job="job.id">
            <h4>{{job.name}}</h4>
            <span v-if="job.unlocked || job.active" class="action-stats"><template v-if="job.resource === 'food' || (job.active && job.crew !== job.workers)">{{stat(job.crew,job.workers)}} {{job.workers === 1 && (!job.active || job.crew === 1) ? 'worker' : 'workers'}} · </template>{{stat(job.runningDuration,job.duration)}}s · {{stat(job.runningReward,job.reward)}} {{unit}}</span>
            <div v-if="$slots.controls || job.repeatAvailable" class="route-controls">
                <div class="control-wrap" v-if="job.repeatAvailable" :key="job.unlocked">
                    <span v-if="job.repeatCap > 5" class="repeat-count" aria-hidden="true">{{job.repeat}}/{{job.repeatCap}}</span>
                    <range-control :id="'repeat-' + job.id" :label="job.name + ' repeats remaining: ' + job.repeat + ' / ' + job.repeatCap" :value="job.repeat" :max="Math.max(job.repeatCap,job.repeat)" color="white" :disabled="frozen || !job.repeatCanSet" @change="$emit('repeat',$event)"></range-control>
                </div>
                <slot name="controls"></slot>
            </div>
            <div v-if="job.active || showSend" class="action-controls">
                <help-tip class="tracker-help" :label="job.active ? recallLabel : sendLabel" :text="actionHelp">
                    <button v-if="!job.active" class="upg" :class="{can:job.canDispatch,locked:!job.canDispatch}" :style="{backgroundColor:job.canDispatch ? color : undefined}" :disabled="frozen || !job.canDispatch" @click="$emit('send')">{{sendLabel}}</button>
                    <button v-else class="tabButton" :disabled="frozen" @click="$emit('recall')">{{recallLabel}}</button>
                </help-tip>
            </div>
            <div v-if="$slots.status" class="action-status"><slot name="status"></slot></div>
            <progress v-if="job.active" :value="job.progress" max="1" :aria-label="job.name + ' progress'"></progress>
        </div>`,
    };
}

function breakdown(view) {
    const n = (value, digits = 1) => view.number(value, digits);
    const signed = (value, digits = 1) => (value < 0 ? '−' : '+') + n(Math.abs(value), digits);
    const rate = (value, digits = 1) => signed(value, digits) + '/min';
    const rows = [];
    const line = (label, value = '', kind = '') => rows.push({label, value, kind});
    const heading = (label, value = '') => line(label, value, 'heading');
    const note = label => line(label, '', 'note');
    const factor = (label, value) => { if (value !== 1) line(label, '×' + n(value, 3)); };
    const gain = (label, value) => line(label, rate(value), 'gain');
    const loss = (label, value, digits = 1) => line(label, '−' + n(value, digits) + '/min', 'loss');
    const copies = (label, count, amount) => { if (count) line(count + ' × ' + label, signed(amount)); };
    return {rows,n,signed,rate,line,heading,note,factor,gain,loss,copies};
}

function workSpeedRows(s, factor) {
    if (s.trade.active.speed) factor('Worker speed supplies', 1 + s.trade.active.speed * 0.25);
    factor('Math · worker speed', s.tracker.schoolFactors.workersSpeed);
    factor('Winter challenge · speed', s.festival.effects.workSpeed);
}

// Current rewards belong to the dispatched crew. Only the next quote uses live settings.
function jobRows(view, job, problem) {
    const {rows,n,signed,line,heading,note,factor} = breakdown(view);
    const s = view.civ, state = view.staffing, eq = state.equipment, owns = state.improvements;
    const caravan = job.id === 'caravan', food = job.resource === 'food';
    const unit = caravan ? 'Money' : food ? 'Food' : 'Water';
    function payout(label, reward, duration) {
        heading(label, signed(reward) + ' ' + unit);
        if (duration > 0) line(n(duration) + 's per trip', signed(reward * 60 / duration) + ' ' + unit + '/min');
    }
    if (job.active) {
        payout('Current trip', job.runningReward, job.runningDuration);
        line('Returning in', n(job.remaining) + 's');
        note(caravan ? 'Recall loses payout and provisions and stops repeats.' :
            'Recall loses this haul and stops repeats.');
    } else if (problem) note(problem);
    if (!job.unlocked) return rows;
    if (!job.active) payout(job.name, job.reward, job.duration);
    else if (job.reward !== job.runningReward || job.duration !== job.runningDuration) {
        payout('Next trip', job.reward, job.duration);
    }
    if (caravan) {
        const trip = s.trade.caravan, org = view.player.organization.points.toNumber();
        line('Base per Merchant', '5 Money');
        if (job.active) factor('Trade value at departure', trip.quality);
        factor(job.active ? 'Next trip trade value' : 'Trade value', trip.nextQuality);
        if (state.trade.upgrades['market-contacts']) line('Market contacts', signed(Math.floor(org / 5)) + ' per Merchant');
        if (trip.crewBonus) line('Trade delegation', signed(trip.crewBonus) + ' per Merchant');
        if (state.trade.upgrades['bigger-wagons']) line('Bigger wagons', '×2 payout and cost');
        line(state.trade.upgrades['mapped-trade-routes'] ? 'Mapped trade routes' : 'Base travel time', trip.baseSeconds + 's');
        factor('Economics · payout', s.tracker.schoolFactors.economics);
        factor('Probability · payout', s.tracker.schoolFactors.merchants);
        factor('Economics · speed', s.tracker.schoolFactors.caravan);
        line('Provisions', '−' + n(trip.cost) + ' Food');
        if (trip.repeatAvailable) line('Caravan office', trip.repeat + ' queued');
    } else {
        const math = s.tracker.schoolFactors;
        if (math.flatYield) line('Arithmetic · base', signed(math.flatYield));
        factor('Arithmetic · yield', math.arithmetic);
        factor('Arithmetic · multiplier', math.yieldBonus);
        factor('Probability · yield', math.probability);
        if (food) factor('Fieldcraft · yield', s.tracker.schoolFactors.fieldcraft);
        if (job.id === 'gather') {
            factor('Explore farther · yield', 1.5 ** job.level);
            factor('Explore farther · time', 1.2 ** job.level);
            factor('Digging sticks · yield', job.toolBonus);
        } else if (job.id === 'hunt') {
            factor('Bigger game · yield', 2 ** job.level);
            if (job.level) line('Bigger game · crew', '×1.5 per level');
            factor('Wooden spears · speed', 1.1 ** eq.hunting);
            if (eq.hunting) line('Wooden spears · crew', '÷' + n(1.2 ** eq.hunting, 3));
            factor('Copper knives · yield', 1.5 ** eq.butchery);
        } else {
            line('Base load per worker', '14');
            if (eq['water-storage']) line('First basket', '+20');
            if (eq.jars) line('First jar', '+40');
            if (eq.copperWaterVessels) line('First cistern', '+60');
            if (owns.buckets) factor('Carrying yokes', 2);
            line('Each collector', n(job.reward / job.workers));
        }
        factor('Education · trip yield', s.tracker.knowledge);
        const challenge = state.festival.challenge, season = s.festival.effects;
        factor(challenge.charAt(0).toUpperCase() + challenge.slice(1) + ' challenge · output', food ? season.foodProduction : season.waterProduction);
    }
    workSpeedRows(s, factor);
    return rows;
}

function hutRows(view) {
    const {rows,n,signed,line,heading,factor} = breakdown(view);
    const s = view.civ, state = view.staffing, eq = state.equipment, owns = state.improvements;
    const facts = s.tracker, org = view.player.organization.points.toNumber(), count = view.player.shelter.homes;
    const hut = view.selected.projects.find(item => item.id === 'shelter-home');
    if (hut) {
        heading('Construction', count + ' huts built');
        if (s.project?.id === 'shelter-home') {
            const left = s.project.work - state.projectWork;
            line('Building · ' + s.laborers + (s.laborers === 1 ? ' Laborer' : ' Laborers'), signed(s.project.housingPerCopy * s.project.jobs) + ' housing');
            line(n(left) + ' work left', s.laborers ? n(left / facts.buildingRate) + 's' : 'Paused');
        } else if (hut.available) line(hut.name, '+' + hut.housingPerCopy + ' housing');
        line('Base work', '16');
        if (owns.wattleDaub) factor('Wattle and daub', 0.8);
        line(owns.lashings ? 'Cord lashings' : 'Work per prior hut', owns.lashings ? '×1.25' : '×1.35');
        if (facts.prepared) line('Prepared materials · queued', '×0.75 work');
        factor('Meat · Work', 1 + s.fire.foodWork);
        factor('Organization · speed', 1 + org * 0.15);
        if (owns.constructionTools) factor('Construction tools', 2);
        if (owns.workSongs) factor('Work songs', 1.25);
        factor('Writing · housing Work', facts.hutWriting);
        factor('Geometry · speed', facts.schoolFactors.geometry);
        factor('Engineering · speed', facts.schoolFactors.engineering);
        factor(owns.bronzeAxes ? 'Bronze axes · speed' : 'Copper axes · speed', facts.axeSpeed);
        if (owns.foundations || owns.ironAxes) factor('Construction upgrades', facts.toolSpeed);
        factor('Spring challenge · speed', s.festival.effects.construction);
        workSpeedRows(s, factor);
    }
    return rows;
}

/** Build display rows from the same current or previewed settlement as the controls. */
function trackerRows(view, id) {
    const s = view.civ, p = view.player, state = view.staffing, facts = s.tracker;
    const eq = state.equipment, owns = state.improvements, trade = s.trade;
    const season = s.festival.effects;
    const node = key => s.nodes.find(item => item.id === key);
    const {rows,n,signed,rate,line,heading,note,factor,gain,loss,copies} = breakdown(view);
    const org = p.organization.points.toNumber(), culture = p.culture.points.toNumber();
    function upkeep(food) {
        loss('Population upkeep', s.consumption[food ? 'food' : 'water']);
        line(n(s.population) + ' people · base', n(food ? s.fire.foodBeforeModifiers : s.population, 2) + '/min');
        if (org) line('Organization', '+' + n(org * 0.06, 2) + ' divisor');
        if (culture) line('Culture', '+' + n(culture * 0.04, 2) + ' divisor');
        if (facts.schoolFactors.upkeep > 1) line('Arithmetic · upkeep', '÷' + n(facts.schoolFactors.upkeep, 3));
        if (org || culture || facts.schoolFactors.upkeep > 1) line('Combined upkeep', '÷' + n(1 / s.upkeep, 2));
        factor(food ? 'Winter Festival · upkeep' : 'Summer Festival · upkeep', food ? season.foodConsumption : season.waterConsumption);
        if (food && s.fire.efficiency) {
            line('Grain efficiency', '÷' + n(1 + s.fire.efficiency, 3));
            if (s.cooks) line(s.cooks + ' Cooks', '+' + n(100 * s.fire.cooking, 1) + '% quality');
            factor('Copper pots · cooking bonus', facts.cookingBonus);
        }
        if (food && s.fire.preservation) line('Smoked Meat · spoilage', '−' + n(100 * s.fire.preservation,1) + '%');
    }
    function productLabel(key) {
        const bonus = facts.productBonuses[key];
        return (facts.equipmentNames[key] || 'woven baskets') + (bonus ? ' (+' + n(bonus) + '%)' : '');
    }
    function stock(food) {
        const flow = facts.flows[id], cap = s.storage[id], overflow = s.spoilage[id];
        heading('Net change', rate(flow.net));
        heading('Automated production', rate(flow.passive));
        if (food && s.ranch?.workers) {
            gain('Ranching · Meat', s.ranch.meatRate);
            gain('Livestock · Grain', -s.ranch.feed);
        }
        if (food && s.field?.rate) gain('Grain harvest', s.field.rate * 60);
        if (!food && owns.gravity) {
            gain('Gravity-fed spring', flow.passive);
            factor('Challenge · output', season.waterProduction);
            line('Base spring', '8/min');
            factor('Calculus · output', s.tracker.schoolFactors.calculus);
            factor('Waterworks · output', facts.schoolFactors.waterworks);
            factor('Upkeep scaling', s.upkeep * facts.schoolFactors.upkeep);
            factor('Education · base spring', facts.knowledge);
            if (owns.fittings) factor('Copper fittings · base spring', facts.springFactor);
            if (eq.pipes) line(eq.pipes + ' × ' + productLabel('pipes'), rate(facts.clayPipeFlow, 2), 'gain');
            if (eq.copperPipes) line(eq.copperPipes + ' × ' + productLabel('copperPipes'), rate(facts.copperPipeFlow, 2), 'gain');
        }
        heading('Consumption', rate(-s.consumption[id] - overflow - (food ? 0 : facts.processWater)));
        if (!food && facts.processWater) loss('Fermentation', facts.processWater, 3);
        upkeep(food);
        if (overflow) loss(food ? 'Spoilage' : 'Seepage', overflow);
        if (!view.selected.value.gt(0) && s.consumption[id] > flow.passive) note('Empty · upkeep demand exceeds supply.');
        heading('Storage', n(cap));
        line('Base capacity', n(facts.storageBase[id]));
        const containers = food ? ['foodBaskets', 'foodJars', 'copperFoodVessels'] : ['water-storage', 'jars', 'copperWaterVessels'];
        for (const key of containers) {
            copies(productLabel(key), eq[key], facts.containers[key]);
        }
        if (food && owns.rootCellars) line('Root cellars · storage', signed(facts.cellarStorage));
        factor('Geometry · storage', facts.schoolFactors.storage);
        if (food) factor('Autumn Festival · storage', season.foodStorage);
        line(overflow ? 'Above capacity' : 'Available space', n(Math.abs(flow.room)));
        heading('Growth reserve', n(s.reserve));
        line(flow.room + s.reserve <= cap ? 'Surplus' : 'Shortfall', n(Math.abs(view.selected.value.toNumber() - s.reserve)));
        line('Upkeep covered', n(s.abundance[id].coverageSeconds) + 's');
        if (s.abundance.enabled) line('Abundance · growth', '+' + n(s.abundance[id].bonus * 100) + '%');
        if (!food && s.irrigationAvailable && s.autoIrrigateAvailable && state.autoIrrigate) {
            line('Automatic irrigation', '−20 per use');
        }
        heading('Starting ' + view.selected.name, n(facts.start[id]));
        if (trade.active[id]) line('Included from supplies', signed(trade.active[id] * 100));
    }
    function fire() {
        const f = s.fire;
        heading('Net Fire', rate(facts.fireNet, 3));
        line('Tending · ' + f.tenders + (f.tenders === 1 ? ' worker' : ' workers'), rate(f.gain, 3), 'gain');
        line('Fire fullness', n(f.fill * 100) + '%');
        line('Base per tender', n(f.tenderBase, 3) + '/min');
        factor('Calculus · tending', s.tracker.schoolFactors.calculus);
        factor('Hearth Lore · tending', facts.schoolFactors.hearth);
        if (owns.pits) line('Charcoal burning · included in base', '+' + n(f.charcoalGain, 2) + '/min');
        factor(owns.ironBellows || owns.bronzeBellows ? 'Bellows' : 'Leather bellows', f.bellowsFactor);
        if (facts.processFire) loss('Smoking and baking', facts.processFire, 3);
        loss('Burnout', f.burnout, 3);
        note('Burnout per minute is Fire² ÷ 60 plus 1 per Fire above capacity. Above ' + n(f.burnoutThreshold, 1) + ' Fire, add 0.035 × (Fire − ' + n(f.burnoutThreshold, 1) + ')².');
        loss('Cooking · ' + s.cooks + ' Cooks', f.actualConsumption, 3);
        if (s.cooks) {
            line('Fuel before pots', n(f.consumption / (0.75 ** (eq.clayPots + eq.copperPots)), 3) + '/min');
            line('Population', n(s.population));
            factor('Clay pots · fuel', 0.75 ** eq.clayPots);
            factor('Copper pots · fuel', 0.75 ** eq.copperPots);
            if (f.fuelLimited) line('Fuel limited · requested', n(f.consumption, 3) + '/min');
        }
        heading('Storage', n(f.maximum));
        line('Base capacity', '10');
        copies('completed huts', p.shelter.homes, p.shelter.homes);
        if (s.hearth.enabled) line('Shared hearths · storage', signed(s.hearth.storage));
        line('Available space', n(f.maximum - f.current));
    }
    function housing() {
        const cap = trade.cap;
        heading('Housing', n(s.housing));
        line('Base shelter', signed(s.start.shelter));
        for (const [label, owned, places, unlocked] of [['Basic',facts.basic,4,true],['Thatched',eq.roofs,5,owns.crafting],['Brick',eq.bricks,6,owns.clay]]) {
            if (unlocked || owned) line(label + ' · ' + owned + '/' + cap + ' × ' + places, signed(owned * places));
        }
        for (const [id, places] of Object.entries(facts.housePlaces)) {
            if (eq[id]) copies(id, eq[id], places * eq[id]);
        }
        if (owns.districts) factor('Urban planning', facts.urbanFactor);
        factor('Math · housing', facts.schoolFactors.housing);
        line('Occupied', n(Math.min(s.population, s.housing)));
        line(s.population > s.housing ? 'Housing deficit' : 'Free places', n(Math.abs(s.housing - s.population)));
        if (trade.active.slots) line('Equipment slots per tier', signed(trade.active.slots));
        line('Unlocked potential', n(s.start.shelter + cap * (4 + (owns.crafting ? 5 : 0) + (owns.clay ? 6 : 0))));
        heading('Kept on prestige');
        if (trade.active.retention) line('Retention supplies', trade.active.retention + ' per tier');
        if (owns.dryStone) line('Dry stone walls', '1 hut per 2 Org');
        if (owns.joinery) line('Timber frames', '1 House per 2 Org');
        for (const key of ['craft','organization']) {
            const plan = node(key).prestigePreview;
            line(node(key).name, plan.gain ? plan.retainedHuts + ' huts · ' + plan.retainedHousing + ' places' : 'Unavailable');
        }
    }
    const assignments = [['Farmers',state.farmers],['Ranchers',state.ranch.workers],['Food crews',s.workers.food - s.overseerWorkers - state.farmers - state.ranch.workers],['Water collectors',s.workers.water],
                ['Expedition planners',s.overseerWorkers],['Hut foremen',s.foremanWorkers],['Laborers',s.laborers],['Merchants',s.merchants],
                ['Fire tenders',s.fireTenders],['Cooks',s.cooks],['Council',s.councilWorkers],['Classes',s.schoolWorkers]];
    function population() {
        heading('Population', n(s.population) + ' / ' + n(s.housing));
        line('Growth', s.growing ? rate(60 * facts.growthRate, 2) : 'Paused · ' + s.bottleneck);
        line('Base time per person', s.abundance.secondsPerPerson + 's');
        if (s.growing) line('Next person', n((1 - state.growth) / facts.growthRate) + 's');
        factor('Abundance', s.abundance.multiplier);
        factor('Food · growth',1 + s.fire.foodGrowth);
        factor('Algebra · growth', s.tracker.schoolFactors.algebra);
        factor('Civic Charter · growth', facts.schoolFactors.growth);
        factor('Chimneys', s.hutGrowth.multiplier);
        factor('Dancing firelight', s.firelightGrowth.multiplier);
        factor(state.festival.levels.spring ? 'Festival with Spring' : 'Festival', s.festivalGrowth);
        line('Free places', n(s.abundance.shelter.freePlaces));
        if (s.shortage.active) {
            heading(s.shortage.resources.join(' + ') + ' empty');
            line('Next loss', s.shortage.lastSurvivor ? 'Last survivor protected' : n(s.shortage.remaining) + 's');
            line('People lost', n(s.shortage.losses));
        }
        if (owns.rationing) line('Emergency rations', '20s grace');
        if (owns.waterReserves) line('Emergency cistern', '20s grace');
        heading('Workers', s.availableWorkers + ' available');
        for (const [label, count] of assignments) if (count) line(label, n(count));
    }
    function organization() {
        line('Upkeep divisor bonus', '+' + n(org * 0.06, 2));
        line('Work speed', '×' + n(1 + org * 0.15, 2));
        if (s.councilAvailable) line('Council limit', s.councilWorkerCap + ' workers');
        if (owns.dryStone) line('Dry stone walls', Math.floor(org / 2) + ' huts');
        if (owns.joinery) line('Timber frames', Math.floor(org / 2) + ' Houses');
    }
    function time() {
        const festival = s.festival;
        factor('Calculus · income', s.tracker.schoolFactors.calculus);
        factor('Calculus · Time', s.tracker.schoolFactors.time);
        if (owns.monument) factor('Monuments', facts.monumentFactor);
        factor('Beer · Time production',1 + s.fire.beerTime);
        if (season.timeProduction > 1) factor('Festival · Time production', season.timeProduction);
        heading('Time income', rate(festival.rate));
        if (!view.selected.runAvailable) note('Income paused until 10 Organization.');
        else {
            gain('Population potential', s.population);
            for (const [label, count] of assignments) if (count) loss(label, count);
        }
        heading('Festival', n(festival.time) + ' Time held');
        if (!festival.hasFestival && !festival.qualifies) {
            return;
        }
        for (const target of festival.targets) {
            if (target.level && target.deadline !== null) line(target.name + ' · ' + target.level, '+' + n(10 * target.level) + '% bonus · ' + n(target.timeMultiplier,3) + '× Time');
        }
        line('Strength', n(state.festival.bonus,3) + '× → ' + n(festival.bonus,3) + '×');
        for (const [key,label] of [['growth',state.festival.levels.spring ? 'Spring · growth' : 'Growth'],['waterConsumption','Summer · Water upkeep'],
            ['foodStorage','Autumn · Food storage'],['foodConsumption','Winter · Food upkeep'],
            ['timeProduction','Calendar · Time production']]) {
            if (key === 'growth' || season[key] !== 1 || festival.nextEffects[key] !== 1)
                line(label, n(season[key],3) + '× → ' + n(festival.nextEffects[key],3) + '×');
        }
    }
    if (id === 'population') population();
    else if (id === 'food' || id === 'water') stock(id === 'food');
    else if (id === 'fire') fire();
    else if (id === 'shelter') housing();
    else if (id === 'organization') organization();
    else if (id === 'freeTime') time();
    else if (id === 'education' || id === 'culture') {
        if (id === 'education') line('Trip yield and base spring', '×' + n(facts.knowledge,2));
        else {
            line('Culture · upkeep divisor', '+' + n(culture * 0.04,2));
            line('Upkeep and base spring', '×' + n(s.upkeep,3));
        }
    }
    if (!['food','water','fire','population','shelter'].includes(id)) line('Storage','Unlimited');
    return rows;
}

/** The Civ view observes the session's canonical player; it owns only UI state. */
function createGameView({derivedState, effects, gameHelpers, gameRules, helpContent, layerRegistry, modRules, saveCommands, saveState, runtimeServices}) {
    let app;
    let helpSequence = 0;
    let nodeSwipe = null;
    const helpAnchors = new Map();
    const binding = effects.observe({player: undefined, allSaves: undefined, tmp: undefined, ruleStatus: gameRules.status});
    const ui = effects.observe({
        nodeMap: false,
        helpTopic: null, helpTopics: [],
        law:{when:"always",threshold:1,and:"always",second:1,action:"gather",amount:1},
        workParts:[], position:null, charter:"Capital", climate:"normal", transfer:"food", rules: null, researchOpen: {}, hideEarned: false, mathPreview: "", mathModes: {}, editor: null, settings: false, about: false, councilFeedback: "", fireFeedback: "", cooksFeedback: "", tierFeedback: "", batch: 1, classroomSelections: {}, scrollSelection: "01", writingFormat: 0, bindingBook: "", supplyQuantities: {}});
    const slider = effects.observe({draft: null});
    function previewRange(id, value) {
        if (value === null) {
            if (slider.draft?.id === id) slider.draft = null;
        } else slider.draft = {id, value};
    }
    const confirmationLabels = {
        craft: 'Craft', organization: 'Organization', money: 'Money (expeditions)',
        freeTime: 'Time (festivals)', festivalChallenge: 'Festival challenges',
        writing: 'Writing', math: 'Math', science: 'Science', reflect:'Reflect', crystallize:'Crystallize Time', trial:'Sun trial',
    };
    function needsConfirmation(id) {
        return binding.player.prestigeConfirmations[id] !== false;
    }
    const previewCommands = {
        merchants: (rules, value) => rules.setMerchants(value),
        'fire-tenders': (rules, value) => rules.setFireTenders(value),
        ranchers: (rules, value) => rules.configureRanch('workers', value),
        farmers: (rules, value) => rules.setFarmers(value),
        cooks: (rules, value) => rules.setCooks(value),
        'worker-scale': (rules, value) => rules.setCouncilScale(value),
        laborers: (rules, value) => rules.setLaborers(value),
        'water-workers': (rules, value) => rules.setWaterWorkers(value),
        'overseer-workers-food': (rules, value) => rules.setOverseers('food', value),
        'overseer-workers-shelter': (rules, value) => rules.setOverseers('huts', value),
        'repeat-huts': (rules, value) => rules.setHutRepeat(value),
    };
    let supplyOwner;
    function bind() {
        if (binding.player !== saveState.player) { ui.law = {when:"always",threshold:1,and:"always",second:1,action:"gather",amount:1}; ui.position = null; ui.researchOpen = {}; ui.hideEarned = false; ui.classroomSelections = {}; ui.scrollSelection = "01"; ui.writingFormat = 0; ui.bindingBook = ""; }
        if (supplyOwner !== saveState.player) {
            supplyOwner = saveState.player;
            ui.supplyQuantities = {};
        }
        binding.player = saveState.player;
        binding.allSaves = saveState.allSaves;
        binding.tmp = derivedState.tmp;
    }
    function actionable(command) {
        if (gameRules.tickFaulted || !saveState.player) return false;
        return command();
    }
    const computed = {
        confirmationLabels() { return confirmationLabels; },
        allConfirmed() { return Object.keys(confirmationLabels).every(needsConfirmation); },
        someConfirmed() { return Object.keys(confirmationLabels).some(needsConfirmation); },
        version() { return modRules.VERSION; },
        saveFeedback() { return saveCommands.saveStatus; },
        ruleGroups() {
            if (!ui.rules) return [];
            const {groups, query} = ui.rules;
            const words = query.trim().toLowerCase().split(/\s+/);
            if (!words[0]) return groups;
            return groups.map(group => ({
                ...group,
                entries: group.entries.filter(entry => {
                    const text = [group.title, ...entry].join(' ').toLowerCase();
                    return words.every(word => text.includes(word));
                }),
            })).filter(group => group.entries.length);
        },
        irrigationHelp() {
            const field = this.civ.field;
            if (!field) return '';
            return '20 Water · ×1.5 Grain · +' + this.number(field.harvest / (field.irrigated ? 3 : 2), 2) + ' Grain';
        },
        festivalRows() {
            const {effects, nextEffects} = this.civ.festival;
            const levels = binding.player.civ.festival.levels;
            return [
                ['growth', 'Growth', true],
                ['waterConsumption', 'Water upkeep', levels.summer],
                ['foodStorage', 'Food storage', levels.autumn],
                ['foodConsumption', 'Food upkeep', levels.winter],
                ['timeProduction', 'Time production', effects.timeProduction > 1],
            ].filter(([key, , active]) => active || (this.selected.runAvailable && nextEffects[key] !== 1))
                .map(([key, label]) => ({key, label, current: effects[key], next: nextEffects[key]}));
        },
        festivalHelp() {
            const festival = this.civ.festival;
            return this.number(festival.time, 3) + ' Time · ' + this.number(festival.bonus, 3) + '× strength · ' +
                this.number(festival.nextEffects.growth, 3) + '× growth';
        },
        prestigeHelp() {
            const {id, prestigePreview} = this.selected;
            if (id !== 'craft' && id !== 'organization') return '';
            const required = this.civ.tracker.organizationRequired;
            if (id === 'craft' && this.civ.population < this.civ.tracker.craftRequired) {
                return 'Reach ' + this.civ.tracker.craftRequired + ' Population to start earning Craft.';
            }
            let gain = id === 'craft' ? 'Base +1 Craft, plus 1 per 2 people (+' + Math.floor(this.civ.population / 2) + ').'
                : 'Population required: ' + required + '.';
            if (id === 'organization' && this.staffing.trade.upgrades['civic-administration']) {
                gain += ' Civil administration adds 1 per extra 4 people. Next gain at ' + (required + 4 * prestigePreview.organization.base) + ' people.';
            }
            if (id === 'craft' && this.civ.tracker.schoolFactors.statistics > 1) {
                gain += ' Statistics ×' + this.number(this.civ.tracker.schoolFactors.statistics, 2) + '.';
            }
            if (id === 'organization' && modRules.civilization.mathKnown(this.player.civ.school.math, "numberTheory")) {
                gain += ' Number Theory carry after prestige: ' + this.number(prestigePreview.organization.carry / 1000, 3) + '.';
            }
            return gain;
        },
        growthHelp() {
            const status = this.civ.growing ? 'Progress toward the next person.' : this.civ.bottleneck + ' limits growth.';
            const abundance = this.civ.abundance;
            const huts = this.civ.hutGrowth;
            const firelight = this.civ.firelightGrowth;
            const lines = [status];
            if (this.civ.fire.foodGrowth) lines.push('Food · ' + this.number(1 + this.civ.fire.foodGrowth,3) + '× growth');
            if (this.civ.tracker.schoolFactors.algebra > 1) lines.push('Algebra: ' + this.number(this.civ.tracker.schoolFactors.algebra, 3) + '× growth');
            if (this.civ.festivalGrowth > 1) lines.push('Festival: ' + this.number(this.civ.festivalGrowth, 2) + '× growth');
            if (firelight.enabled) lines.push('Dancing firelight: ' + this.number(firelight.multiplier, 2) + '× growth');
            if (huts.enabled) lines.push('Chimneys: ' + this.number(huts.multiplier, 2) + '× growth');
            if (!abundance.enabled) return lines.join('\n');
            return [...lines, 'Abundance: ' + this.number(abundance.multiplier, 2) + '× growth' + (this.civ.growing ? '' : ' · paused'),
                'Food: +' + this.number(abundance.food.bonus * 100, 0) + '% · ' + this.number(abundance.food.coverageSeconds, 0) + 's reserve',
                'Water: +' + this.number(abundance.water.bonus * 100, 0) + '% · ' + this.number(abundance.water.coverageSeconds, 0) + 's reserve',
                'Shelter: +' + this.number(abundance.shelter.bonus * 100, 0) + '% · ' + this.number(abundance.shelter.freePlaces, 0) + ' spaces']
                .join('\n');
        },
        eventSummary() {
            if (binding.player.offTime && binding.player.offTime.remain >= 1) return 'Offline progress: ' + Math.ceil(binding.player.offTime.remain) + 's';
            const message = binding.player.civ.message;
            return message.startsWith('Send a Food expedition') ? '' : message;
        },
        player() { return binding.player; }, allSaves() { return binding.allSaves; },
        selectionPreview() {
            if (!slider.draft) return null;
            const {id, value} = slider.draft;
            const rules = modRules.civilization;
            if (id.startsWith('route-level-')) return rules.previewSelection(draft => draft.setRouteLevel(id.slice('route-level-'.length), value));
            if (id.startsWith('repeat-') && id !== 'repeat-huts' && id !== 'repeat-caravan') {
                return rules.previewSelection(draft => draft.setRepeat(id.slice('repeat-'.length), value));
            }
            const apply = previewCommands[id];
            return apply ? rules.previewSelection(draft => apply(draft, value)) : null;
        },
        staffing() { return this.selectionPreview?.civ ?? this.player.civ; },
        festivalCards() {
            const festival = this.civ.festival;
            const credit = Math.min(festival.time, festival.earned);
            return festival.targets.filter(target => target.visible).map(target => {
                let state = target.canStart ? 'Available' : 'Locked';
                if (target.completed) state = 'Completed';
                if (target.active) {
                    state = 'Active';
                    if (festival.qualifies) state = 'Ready to finish';
                    else if (target.deadline !== null && festival.elapsed > target.deadline + 1e-9) state = 'Deadline missed';
                }
                const percent = festival.qualifies ? 100 : Math.min(100, Math.floor(100 * credit / target.required));
                return {...target, state, credit, percent: target.active ? percent : 0};
            });
        },
        foodMix() { return this.civ.foodMix; },
        fireGlow() {
            const {current, maximum} = this.civ.fire;
            if (!current) return null;
            const ratio = current / maximum;
            // Jump at capacity, then keep brightening up to the Inferno threshold.
            const strength = ratio <= 1 ? ratio : 1.6 + Math.min(0.5, ratio - 1) * 1.8;
            return {
                '--fire-radius': (4 + 8 * strength) + 'px',
                '--fire-alpha': 0.15 + 0.32 * strength,
                '--fire-period': (ratio >= 1.5 ? 0.85 : ratio >= 1.25 ? 1 : ratio > 1 ? 1.25 : ratio >= 0.75 ? 2 : 3) + 's',
            };
        },
        fireOverheated() { return this.civ.fire.current > this.civ.fire.maximum; },
        civ() { return this.selectionPreview?.summary ?? (binding.player && modRules.civilization.summary()); },
        selected() { return this.selectionPreview?.summary.nodes.find(node => node.id === binding.player.tab) ?? modRules.civilization.node(binding.player.tab); },
        writing() { return modRules.civilization.writingView(ui.scrollSelection, ui.writingFormat, ui.bindingBook); },
        math() {
            const rows = modRules.civilization.mathView(ui.mathModes);
            return {rows, next: rows.find(row => !row.unlocked),
                known: rows.filter(row => row.unlocked).map(row => ({
                    ...row, preview: row.shares.find(share => ui.mathPreview === row.id + share.label && share.amount),
                })),
                invested: rows.reduce((total, row) => total + row.invested, 0)};
        },
        discoveries() { return modRules.civilization.scienceView(); },
        researchFamilies() {
            const families = new Map();
            for (const item of this.discoveries) {
                if (!families.has(item.family)) families.set(item.family, []);
                families.get(item.family).push(item);
            }
            return Array.from(families, ([name, items]) => {
                const rows = ui.hideEarned ? items.filter(item => !item.earned) : items;
                const earned = items.filter(item => item.earned).length;
                return {name, items, rows, earned, open: ui.researchOpen[name] ?? (earned < items.length)};
            }).filter(group => group.rows.length);
        },
        admin() { return modRules.civilization.administration(); },
        orders() { return this.player.civ.offices; },
        schoolClassrooms() {
            if (this.selected.id !== "school") return [];
            return this.selected.classrooms.map(room => {
                const selection = room.remaining ? {teachers: 1, students: room.study} :
                    this.orders.classes[room.id] ?? ui.classroomSelections[this.selected.id + ':' + room.id] ?? {teachers: 1, students: 5};
                return {...room, ...selection, quote: modRules.civilization.classQuote(selection.teachers, selection.students)};
            });
        },
        schoolSemester() {
            return modRules.civilization.semesterPreview(this.selected.id,
                this.schoolClassrooms.map(({id, teachers, students}) => ({id, teachers, students})));
        },
        upgradeGroups() {
            const upgrades = this.selected.id === 'money' && !this.selected.runAvailable
                ? this.selected.upgrades.filter(upgrade => upgrade.owned)
                : this.selected.upgrades;
            if (this.selected.id === 'shelter') {
                const workIds = new Set(modRules.civilization.workUpgradeIds);
                return [
                    {title: 'Shelter upgrades', upgrades: upgrades.filter(upgrade => !workIds.has(upgrade.id))},
                    {title: 'Work upgrades', upgrades: upgrades.filter(upgrade => workIds.has(upgrade.id))},
                ];
            }
            if (this.selected.id !== 'money') return [{title: 'Upgrades', upgrades}];
            return [
                {title: 'Trade upgrades', upgrades: upgrades.filter(upgrade => !upgrade.administrative && !Object.hasOwn(upgrade, 'supply'))},
                {title: 'Administrative upgrades', upgrades: upgrades.filter(upgrade => upgrade.administrative)},
                {title: 'Supply upgrades', upgrades: upgrades.filter(upgrade => Object.hasOwn(upgrade, 'supply'))},
            ];
        },
        caravanFood() {
            return this.number(this.player.food.points.floor(), 0) + '/' + this.civ.trade.caravan.cost + ' Food';
        },
        caravanAction() {
            const trip = this.civ.trade.caravan;
            return {id: 'caravan', name: 'Caravan', unlocked: this.selected.runAvailable, active: trip.remaining > 0,
                workers: trip.merchants, crew: trip.workers, remaining: trip.remaining / trip.speed, duration: trip.nextDuration / trip.speed, runningDuration: trip.duration / trip.speed,
                reward: trip.nextReward * trip.commerce, runningReward: trip.reward * trip.commerce, progress: trip.duration ? 1 - trip.remaining / trip.duration : 0,
                canDispatch: trip.canSend, repeatAvailable: trip.repeatAvailable, repeat: trip.repeat, repeatCap: trip.repeatCap, repeatCanSet: true};
        },
        councilHelp() {
            const effect = 'Current effect: ' + this.civ.councilMultiplier + '× staffing limits (' + this.civ.workerLimit + ' per job).';
            return [effect, this.ui.councilFeedback].filter(Boolean).join(' ');
        },
        overseerStaffing() {
            const food = this.selected.id === 'food';
            const kind = food ? 'food' : 'huts';
            const workers = this.staffing.overseers[kind];
            return {kind, name: food ? 'Expedition planner' : 'Hut foreman', workers,
                max: Math.max(workers, this.civ.workerLimit)};
        },
        rows() { return [0,1,2,3,4,5,6].map(tier => this.civ.nodes.filter(node => node.tier === tier)).filter(row => row.length); },
        later() { return this.selected.advanced ? modRules.civilization.progression.view() : null; },
        positions() { return ui.position || binding.player.empire.axes; },
        wisdomLeft() { return binding.player.empire.wisdom + 1 - Object.values(this.positions).reduce((n,x)=>n+Math.abs(x),0); },
        frozen() { return binding.ruleStatus.gameEnded || gameRules.tickFaulted; },
        supplyOrder() {
            // Pending levels are already paid. Only order the difference by default.
            return Object.fromEntries(this.civ.trade.supplies.map(({id, active, pending, max}) => {
                const requested = ui.supplyQuantities[id] ?? active - pending;
                return [id, Math.max(0, Math.min(requested, max - pending))];
            }));
        },
        supplySelection() {
            const draft = slider.draft;
            return draft?.id.startsWith('supply-') ? {...this.supplyOrder, [draft.id.slice('supply-'.length)]: draft.value} : this.supplyOrder;
        },
        expeditionFunding() { return modRules.civilization.tierThreePreview('money', this.supplySelection); },
    };
    const methods = {
        openHelp(topic = null) {
            nodeSwipe = null;
            ui.helpTopic = topic;
            ui.helpTopics = topic ? [] : Array.from(effects.document.querySelectorAll('.help-anchor'))
                .filter(anchor => anchor.getClientRects().length && helpAnchors.get(anchor)?.text)
                .map(anchor => helpAnchors.get(anchor).topic());
            const dialog = this.$refs.helpDialog;
            if (!dialog.open) dialog.showModal();
            this.$nextTick(() => {
                this.$refs.helpBody.scrollTop = 0;
                this.$refs.closeHelp.focus({preventScroll: true});
            });
        },
        shiftAxis(id,dir) {
            const next = this.positions[id] + dir;
            if (this.wisdomLeft || Math.abs(next) < Math.abs(this.positions[id])) ui.position = {...this.positions,[id]:next};
        },
        lawLabel(law) {
            const condition = (key,n) => this.later.conditions[key] + (this.later.numeric.includes(key) ? ' '+this.number(n) : '');
            const extra = law.and === 'always' ? '' : ' and '+condition(law.and,law.second);
            const quantity = this.lawQuantity(law.action) ? ' '+law.amount : '';
            return condition(law.when,law.threshold)+extra+' → '+(law.title || this.later.actions[law.action][0])+quantity;
        },
        lawQuantity(key) { return ['tenders','farmers','cooks','laborers','seed','caravan','room','semester','ranch','collectors','council'].includes(key); },
        progress(cmd,arg,value) {
            const e = binding.player.empire;
            if ((['reflect','crystallize'].includes(cmd) || (cmd === 'trial' && !e.trial)) && needsConfirmation(cmd) &&
                !effects.confirm(confirmationLabels[cmd]+'? Reset '+e.active+' through School, including Knowledge, books and discoveries. Keep Tier 5 and above.')) return false;
            if (cmd === 'summon' && !effects.confirm('Spend the offering across settlements to unlock '+arg+'?')) return false;
            if (cmd === 'add' && arg.action === 'publish') arg = {...arg,work:[...ui.workParts].sort().join('')};
            const ok = actionable(() => modRules.civilization.progression.act(cmd,arg,value));
            if (ok && ['reflect','visit','crystallize','trial'].includes(cmd)) {
                ui.position = null;
                ui.classroomSelections = {};
                ui.supplyQuantities = {};
                ui.scrollSelection = "01";
                ui.bindingBook = "";
                ui.writingFormat = 0;
            }
            binding.player.civ.message = ok ? '' : 'Requirements not met. Check resources and available Authority.';
            return ok;
        },
        jobHelp(job, problem) { return jobRows(this, job, problem); },
        hutHelp() { return hutRows(this); },
        investmentHelp() {
            const {rows,heading,line,n} = breakdown(this);
            heading('Investment', '+1 ' + this.selected.name);
            for (const cost of this.selected.costs) line(cost.name, '−' + n(cost.cost,2));
            return rows;
        },
        foodHelp() {
            if (!this.foodMix.length) return [{label: 'No Food'}];
            const percent = value => this.number(100 * value, 1) + '%';
            const rows = [];
            const bonus = (label, value) => {
                if (value) rows.push({label, value: (value > 0 ? '+' : '−') + percent(Math.abs(value))});
            };
            for (const item of this.foodMix) {
                rows.push({kind: 'heading', label: item.label, value: this.number(item.amount, 1) + ' Food · ' + percent(item.share)});
                const e = item.effects;
                bonus('Growth', e.foodGrowth);
                bonus('Work', e.foodWork);
                bonus('Food efficiency', e.efficiency);
                bonus('Trade value', e.tradeValue);
                bonus('Time production', e.beerTime);
                bonus('Spoilage', -e.preservation);
            }
            return rows;
        },
        resourceHelp() { return trackerRows(this, this.selected.id === 'energy' ? 'fire' : this.selected.id); },
        populationHelp() { return trackerRows(this, 'population'); },
        number(value, digits = 1) {
            const amount = value instanceof Decimal ? value.toNumber() : Number(value);
            if (Number.isFinite(amount) && Math.abs(amount) >= 1e12) return amount.toExponential(3);
            return Number.isFinite(amount) ? amount.toLocaleString('en-US', {maximumFractionDigits: digits}) : gameHelpers.format(value);
        },
        signed(value) { return (value >= 0 ? '+' : '') + this.number(value); },
        gameDuration(seconds) {
            const days = Math.floor(seconds / 86400), hours = Math.floor(seconds % 86400 / 3600);
            const minutes = Math.floor(seconds % 3600 / 60), remainder = Math.floor(seconds % 60);
            return [days ? days + 'd' : '', hours ? hours + 'h' : '', minutes ? minutes + 'm' : '', remainder || !seconds ? remainder + 's' : ''].filter(Boolean).join(' ') || '0s';
        },
        openResourceEditor() {
            const model = modRules.civilization.resourceEditor();
            ui.editor = {...model, original: {...model.values}, error: ""};
            this.$nextTick(() => this.$refs.resourceEditor.showModal());
        },
        editorHousing() {
            const capacity = modRules.civilization.editorHousing(ui.editor.values);
            return Number.isSafeInteger(capacity) && capacity >= 0 ? capacity : "—";
        },
        applyResourceEdits() {
            const editor = ui.editor;
            const changes = {};
            for (const [id, value] of Object.entries(editor.values)) {
                if (value !== editor.original[id]) changes[id] = value;
            }
            editor.error = saveCommands.saveResourceEdits(changes);
        },
        setAllConfirmations(enabled) {
            for (const id of Object.keys(confirmationLabels)) binding.player.prestigeConfirmations[id] = enabled;
        },
        openRules(id) {
            const topic = ['math', 'writing', 'science'].includes(id) ? 'school' : id;
            const groups = modRules.civilization.rulesAppendix();
            const current = groups.findIndex(group => group.id === topic);
            if (current > 0) groups.unshift(...groups.splice(current, 1));
            ui.rules = {topic, groups, query: ''};
            this.$nextTick(() => this.$refs.rules.showModal());
        },
        toggleSettings() {
            ui.settings = !ui.settings;
            if (ui.settings) this.$nextTick(() => effects.document.getElementById('settings')?.scrollIntoView({block: 'start'}));
        },
        openNodeMap() {
            ui.nodeMap = true;
            this.$nextTick(() => {
                const map = this.$refs.nodeMap;
                map.showModal();
                map.querySelector('[aria-pressed="true"]')?.focus();
            });
        },
        cancelNodeSwipe() { nodeSwipe = null; },
        startNodeSwipe(event) {
            nodeSwipe = null;
            if (this.frozen || ui.nodeMap || event.touches.length !== 1 || effects.window.innerWidth > 900) return;
            if (event.target.closest('input, select, textarea, [contenteditable], .control-tooltip, .range-control')) return;
            const touch = event.touches[0];
            nodeSwipe = {id: touch.identifier, x: touch.clientX, y: touch.clientY, tab: binding.player.tab,
                icon: event.currentTarget.classList.contains('current-node')};
        },
        finishNodeSwipe(event) {
            const start = nodeSwipe;
            nodeSwipe = null;
            if (!start || event.touches.length || this.frozen || ui.nodeMap || start.tab !== binding.player.tab) return;
            const touch = event.changedTouches[0];
            if (touch.identifier !== start.id) return;
            const dx = touch.clientX - start.x, dy = touch.clientY - start.y;
            // Some mobile browsers suppress the first click after a swipe.
            if (start.icon && event.cancelable && Math.hypot(dx, dy) < 10) {
                event.preventDefault();
                event.currentTarget.focus({preventScroll: true});
                this.openNodeMap();
                return;
            }
            // Reserve vertical gestures for page scrolling except on the map button.
            const vertical = start.icon && Math.abs(dy) > Math.abs(dx);
            const distance = vertical ? dy : dx;
            if (Math.abs(distance) < Math.max(start.icon ? 18 : 50, 1.5 * Math.abs(vertical ? dx : dy))) return;
            if (event.cancelable) event.preventDefault();
            // Follow the map's visual reading order, including rows with different widths.
            const nodes = this.rows.flat();
            const index = nodes.findIndex(node => node.id === start.tab);
            // Drag the current panel away to reveal its neighbor on the opposite side.
            const next = nodes[index - Math.sign(distance)];
            if (index >= 0 && next) this.select(next.id, true);
        },
        select(id, swipe = false) {
            if (!layerRegistry.layers[id] || !modRules.civilization.summary().nodes.some(node => node.id === id)) return;
            const fromMap = ui.nodeMap;
            if (fromMap) this.$refs.nodeMap.close();
            binding.player.tab = id;
            if (swipe || fromMap || ["money", "freeTime"].includes(id) || Object.hasOwn(modRules.civilization.schools, id)) this.$nextTick(() => {
                const panel = effects.document?.getElementById('resource-panel');
                panel?.focus({preventScroll: true});
                panel?.scrollIntoView({block: 'start'});
            });
        },

        build(id) { return actionable(() => modRules.civilization.buyProject(id)); },
        setLaborers(workers) { return actionable(() => modRules.civilization.setLaborers(workers)); },
        setOrder(key,value) { return actionable(()=>modRules.civilization.configure(key,value)); },
        batchSize(project) {
            return this.admin.roles.includes('architects') ? Math.max(1, Math.min(project.queueSpace,Math.floor(ui.batch) || 1)) : 1;
        },
        queueSemesters(n, change) {
            const classes = this.schoolClassrooms.map(({id,teachers,students})=>id === change?.id ? change : {id,teachers,students});
            return actionable(()=>modRules.civilization.setSemesterOrders(n,classes));
        },
        queueProject(project) { return actionable(() => modRules.civilization.queueProject(project.id,this.batchSize(project))); },
        showWorkQueue(event) {
            if (event.pointerType === "mouse") this.$refs.workQueue?.showPopover();
        },
        leaveWorkQueue(event) {
            const queue = this.$refs.workQueue;
            if (event.pointerType === "mouse" && queue && !queue.matches(":focus-within")) queue.hidePopover();
        },
        positionWorkQueue(event) {
            if (event.newState !== "open") return;
            const panel = event.currentTarget;
            const bar = panel.parentElement.getBoundingClientRect();
            panel.style.left = "clamp(8px, " + bar.left + "px, 100vw - 308px)";
            panel.style.top = bar.bottom - 1 + "px";
            panel.style.maxHeight = "calc(100dvh - " + (bar.bottom + 8) + "px)";
        },
        removeQueuedProject(index) { return actionable(() => modRules.civilization.removeQueuedProject(index)); },
        dispatch(id) { return actionable(() => modRules.civilization.dispatch(id)); },
        recall(id) { return actionable(() => modRules.civilization.recall(id)); },
        setRepeat(id, value) { return actionable(() => modRules.civilization.setRepeat(id, value)); },
        setFireTenders(value) {
            const changed = actionable(() => modRules.civilization.setFireTenders(value));
            ui.fireFeedback = changed ? "" : "Fire tending needs available workers. Release a crew or choose fewer tenders.";
            if (!changed) saveState.player.civ.message = ui.fireFeedback;
            return changed;
        },
        setCouncilScale(scale) {
            const problem = modRules.civilization.councilScaleProblem(scale);
            const changed = actionable(() => modRules.civilization.setCouncilScale(scale));
            ui.councilFeedback = changed ? "" : problem;
            if (!changed && problem) saveState.player.civ.message = problem;
            return changed;
        },
        togglePlot(index) { return actionable(() => modRules.civilization.togglePlot(index)); },
        changePlots(delta) { return actionable(() => modRules.civilization.changePlots(delta)); },
        configureRanch(key, value) { return actionable(() => modRules.civilization.configureRanch(key, value)); },
        toggleProcessing(id) { return actionable(() => modRules.civilization.toggleProcessing(id)); },
        toggleBrewing() { return actionable(() => modRules.civilization.toggleBrewing()); },
        setFarmers(value) {
            const changed = actionable(() => modRules.civilization.setFarmers(value));
            if (!changed) saveState.player.civ.message = "Farmers need free workers. Release a crew or assign fewer Farmers.";
            return changed;
        },
        setCooks(value) {
            const changed = actionable(() => modRules.civilization.setCooks(value));
            ui.cooksFeedback = changed ? "" : "Cooks need available workers. Release a crew or choose fewer cooks.";
            if (!changed) saveState.player.civ.message = ui.cooksFeedback;
            return changed;
        },
        setWaterWorkers(value) { return actionable(() => modRules.civilization.setWaterWorkers(value)); },
        setHutRepeat(value) { return actionable(() => modRules.civilization.setHutRepeat(value)); },
        setOverseers(kind, value) { return actionable(() => modRules.civilization.setOverseers(kind, value)); },
        setRouteLevel(id, value) { return actionable(() => modRules.civilization.setRouteLevel(id, value)); },
        effectLines(effect) { return effect.split(/\s*·\s*|\n/).filter(Boolean); },
        buyUpgrade(id) { return actionable(() => modRules.civilization.buyUpgrade(id)); },
        irrigate() { return actionable(() => modRules.civilization.irrigate()); },
        toggleIrrigation() { return actionable(() => { if (modRules.civilization.summary().autoIrrigateAvailable) binding.player.civ.autoIrrigate = !binding.player.civ.autoIrrigate; }); },
        resumeConstruction() { return actionable(() => modRules.civilization.resumeConstruction()); },
        cancelProject() { return actionable(() => modRules.civilization.cancelProject()); },
        invest(id) { return actionable(() => modRules.civilization.invest(id)); },
        foundSchool(id) { return actionable(() => modRules.civilization.foundSchool(id)); },
        buildClassroom(id) { return actionable(() => modRules.civilization.buildClassroom(id)); },
        setClassStaff(roomId, kind, value) {
            if (this.frozen || !['teachers', 'students'].includes(kind)) return false;
            const room = this.schoolClassrooms.find(room => room.id === roomId);
            if (!room || room.remaining) return false;
            const selection = {teachers: room.teachers, students: room.students, [kind]: value};
            if (!modRules.civilization.classQuote(selection.teachers, selection.students).valid) return false;
            if (this.admin.roles.includes('registrars')) return this.queueSemesters(this.orders.semesters,{id:roomId,...selection});
            ui.classroomSelections[this.selected.id + ':' + roomId] = selection;
            return true;
        },
        startSemester() {
            const selections = this.schoolClassrooms.map(({id, teachers, students}) => ({id, teachers, students}));
            return actionable(() => modRules.civilization.startSemester(this.selected.id, selections));
        },
        selectComponent(index) {
            const key = String(index), current = ui.scrollSelection;
            if (ui.bindingBook.includes(key)) return;
            const size = this.writing.current.size;
            if (current.includes(key)) ui.scrollSelection = current.replace(key, "");
            else if (current.length < size) ui.scrollSelection = current + key;
            else ui.scrollSelection = (ui.bindingBook || current.slice(1)) + key;
        },
        chooseFormat(index) {
            ui.bindingBook = "";
            ui.writingFormat = index;
            ui.scrollSelection = ui.scrollSelection.slice(0, index + 2);
        },
        rebindBook(id) {
            ui.bindingBook = id;
            ui.writingFormat = id.length - 1;
            ui.scrollSelection = id;
            this.$nextTick(() => this.$refs.composerHeading?.focus());
        },
        upgradeEdition(id) { return actionable(() => modRules.civilization.upgradeEdition(id)); },
        composeScroll(id) {
            if (actionable(() => modRules.civilization.composeScroll(id, ui.bindingBook))) {
                ui.bindingBook = "";
                ui.scrollSelection = "";
            }
        },
        equipScroll(id) { return actionable(() => modRules.civilization.equipScroll(id)); },
        investMath(id, label) {
            if (this.frozen) return false;
            ui.mathPreview = "";
            return actionable(() => modRules.civilization.investMath(id, label, !!ui.mathModes[id]));
        },
        prestigeSubject() {
            const {id} = this.selected;
            const rules = modRules.civilization, plan = rules.schoolPrestigePreview(id);
            if (gameRules.tickFaulted || !plan.canPrestige) return false;
            const gains = plan.gain + ' Study → ' + this.selected.conversion.map(g => g.amount+' '+g.field).join(', ') + ' Knowledge';
            if (needsConfirmation(id) && !effects.confirm(gains + '\n\n' + plan.resetText + '\n' + plan.keepText)) return false;
            const changed = actionable(() => rules.prestigeSubject(id));
            if (changed) ui.supplyQuantities = {};
            return changed;
        },
        setMerchants(value) { return actionable(() => modRules.civilization.setMerchants(value)); },
        setCaravanRepeat(value) { return actionable(() => modRules.civilization.setCaravanRepeat(value)); },
        sendCaravan() {
            const view = modRules.civilization.summary().trade.caravan;
            const ok = actionable(() => modRules.civilization.sendCaravan());
            ui.tierFeedback = ok ? "" : view.problem;
            return ok;
        },
        recallCaravan() { return actionable(() => modRules.civilization.recallCaravan()); },
        setSupplyQuantity(id, value) { ui.supplyQuantities[id] = value; },
        fundingHelp() {
            const {rows, heading, line, n} = breakdown(this);
            heading('Selected supplies', n(this.expeditionFunding.price) + ' Money');
            for (const supply of this.civ.trade.supplies) {
                const count = this.supplySelection[supply.id];
                if (!count) continue;
                const purchase = modRules.civilization.supplyPurchase(supply.id, count);
                const resource = purchase.resourceCost ? ' + ' + n(purchase.resourceCost) + ' ' + this.civ.nodes.find(node => node.id === supply.resource).name : '';
                line(count + ' × ' + supply.name, n(purchase.price) + ' Money' + resource);
            }
            return rows;
        },
        startFestivalChallenge(id) {
            if (gameRules.tickFaulted) return false;
            const keep = modRules.civilization.scrollKeep();
            const message = 'Start or retry ' + id + '? Lose current Time, lower-layer upgrades, milestones, equipment, huts and unfinished jobs except listed Keeps. ' +
                'Population returns to ' + this.civ.start.population + ', housing starts at ' + this.civ.start.shelter + ', Food/Water to 10. Keep the previous Festival bonus and the other branch. Recall caravans without payout.';
            if (needsConfirmation('festivalChallenge') && !effects.confirm(message + (keep.text ? '\nKeep ' + keep.text : ''))) return false;
            return actionable(() => modRules.civilization.startFestivalChallenge(id));
        },
        develop() {
            const dialog = this.$refs.development;
            const {id, canPrestige} = this.selected;
            if (!dialog || this.frozen || !canPrestige) return;
            if (needsConfirmation(id) && !dialog.open) {
                dialog.showModal();
                return;
            }
            if (actionable(() => modRules.civilization.prestige(id)) && dialog.open) dialog.close();
        },
        prestige(id) {
            const order = id === 'money' ? this.supplyOrder : undefined;
            const plan = id === 'money' ? modRules.civilization.tierThreePreview('money', order) : modRules.civilization.prestigePreview(id);
            if (gameRules.tickFaulted || !plan.gain) return false;
            let title;
            if (id === 'money') {
                const resourcePayments = Object.entries(plan.resourceCosts).filter(([, cost]) => cost > 0)
                    .map(([resource, cost]) => ' · ' + cost + ' ' + modRules.civilization.node(resource).name).join('');
                title = plan.title + ' for ' + plan.price + ' Money' + resourcePayments + '? Spend all remaining Money.';
            }
            else if (id === 'freeTime') title = plan.title + '? Spend all remaining Time.';
            else return false;
            if (needsConfirmation(id) && !effects.confirm(title + ' Restart ' + plan.resetText + '. Keep ' + plan.keepText + '.')) return false;
            const changed = actionable(() => modRules.civilization.prestige(id, order));
            if (changed && id === 'money') ui.supplyQuantities = {};
            return changed;
        },
        setPriority(event) { return actionable(() => { binding.player.civ.priority = event.target.value; }); },
        save() { return saveCommands.save(); },
        exportSave() { return saveCommands.exportSave(); },
        importSave() { return saveCommands.importSave(); },
        reset(organizationMilestones = 0) { return saveCommands.restartSettlement(organizationMilestones); },
        openSaves() { saveCommands.showAllSaves(); },
        newSave() { return saveCommands.newSave(); },
        loadSave(name) { return saveCommands.loadSave(name); },
        renameSave(name) { return saveCommands.renameSave(name); },
        deleteSave(name) { return saveCommands.deleteSave(name); },
        closeSaves() { binding.player.saveMenuOpen = false; },
    };
    function loadVue() {
        bind();
        if (app) return app;
        const root = effects.document?.documentElement;
        let headerObserver;
        const application = effects.Vue.createApp({
            data: () => ({ui}), computed, methods,
            mounted() {
                // Wrapping, touch controls and shortage warnings all change the pinned height.
                const header = this.$refs.gameHeader;
                const measure = () => root.style.setProperty('--header-height', header.offsetHeight + 'px');
                measure();
                headerObserver = new effects.window.ResizeObserver(measure);
                headerObserver.observe(header);
            },
            beforeUnmount() {
                headerObserver.disconnect();
                root.style.removeProperty('--header-height');
            },
        });
        application.component('range-control', createRangeControl(previewRange));
        application.component('job-row', createJobRow());
        application.config.errorHandler = error => {
            if (gameRules.tickFaulted) return;
            try { runtimeServices.disposeAll(); }
            finally { runtimeServices.reportRuntimeFault(error); }
        };
        application.component('help-content', {
            props: ['text'],
            template: `<template v-if="typeof text === 'function'">
                <span v-for="(row,index) in text()" :key="index" class="ledger-row" :class="row.kind && 'ledger-' + row.kind">
                    <span>{{row.label}}</span> <strong v-if="row.value">{{row.value}}</strong>
                </span>
            </template><template v-else>{{text}}</template>`,
        });
        application.component('help-tip', {
            props: ['text', 'label'],
            data: () => ({hold: null, touchFocus: false, open: false, dismissed: false, closeTimer: null, helpId: 'control-help-' + helpSequence++}),
            mounted() {
                this.syncControls();
                helpAnchors.set(this.$el, this);
            },
            watch: {
                open(visible) {
                    if (!visible) return this.stopTracking();
                    effects.window.addEventListener('resize', this.place);
                    effects.window.addEventListener('scroll', this.place, true);
                    effects.window.addEventListener('keydown', this.dismissOnEscape, true);
                    effects.window.addEventListener('pointermove', this.allowReading, true);
                    effects.window.addEventListener('pointerover', this.allowReading, true);
                },
            },
            beforeUnmount() {
                helpAnchors.delete(this.$el);
                this.cancelHold();
                this.stopTracking();
            },
            updated() {
                this.syncControls();
                if (this.open) this.place();
            },
            methods: {
                topic() {
                    return {label: this.label, read: () => this.text};
                },
                startHold(event) {
                    this.cancelHold();
                    this.open = false;
                    this.touchFocus = true;
                    if (!this.text || event.touches.length !== 1 || event.target.closest('input:not([type=checkbox]), select, textarea')) return;
                    const {clientX, clientY} = event.touches[0];
                    this.$el.classList.add('holding');
                    this.hold = {clientX, clientY, timer: effects.window.setTimeout(() => {
                        this.$el.classList.remove('holding');
                        this.hold.opened = true;
                        this.$root.openHelp(this.topic());
                    }, 450)};
                },
                moveHold(event) {
                    if (!this.hold || this.hold.opened) return;
                    const touch = event.touches[0];
                    if (event.touches.length !== 1 || Math.hypot(touch.clientX - this.hold.clientX,
                        touch.clientY - this.hold.clientY) > 10) this.cancelHold();
                },
                cancelHold() {
                    if (!this.hold) return;
                    effects.window.clearTimeout(this.hold.timer);
                    this.$el.classList.remove('holding');
                    this.hold = null;
                },
                endHold(event) {
                    // Consume the release so it cannot click the action or dismiss the new dialog.
                    if (this.hold?.opened && event.cancelable) event.preventDefault();
                    this.cancelHold();
                },
                stopTracking() {
                    effects.window.clearTimeout(this.closeTimer);
                    effects.window.removeEventListener('resize', this.place);
                    effects.window.removeEventListener('scroll', this.place, true);
                    effects.window.removeEventListener('keydown', this.dismissOnEscape, true);
                    effects.window.removeEventListener('pointermove', this.allowReading, true);
                    effects.window.removeEventListener('pointerover', this.allowReading, true);
                    if (this.$refs.tip) this.$refs.tip.style.pointerEvents = '';
                },
                allowReading(event) {
                    const tip = this.$refs.tip;
                    if (!tip) return;
                    const {clientX: x, clientY: y} = event;
                    const bounds = tip.getBoundingClientRect();
                    const inside = x >= bounds.left && x < bounds.right && y >= bounds.top && y < bounds.bottom;
                    // Keep covered controls clickable while letting readers hover or scroll the rest of the tooltip.
                    const coversControl = inside && effects.document.elementsFromPoint(x, y).some(element =>
                        !tip.contains(element) && element.closest('button, input, select, textarea, a[href], summary, [role="button"]'));
                    tip.style.pointerEvents = coversControl ? 'none' : inside && event.pointerType !== 'touch' ? 'auto' : '';
                },
                place(event) {
                    const tip = this.$refs.tip;
                    if (!this.open || !this.text || event?.target === tip) return;
                    const bounds = this.$el.getBoundingClientRect();
                    const margin = 12, gap = 8;
                    const header = this.$refs.tip.closest('.game-header');
                    const top = header ? margin : this.$root.$refs.gameHeader.getBoundingClientRect().bottom + gap;
                    const right = root.clientWidth - margin;
                    const bottom = effects.window.innerHeight - margin;
                    const width = Math.min(320, right - margin);
                    // Measure at normal width without losing the reader's scroll position.
                    const scrollTop = tip.scrollTop;
                    tip.style.width = width + 'px';
                    const heightLimit = Math.min(320, Math.floor(effects.window.innerHeight * 0.45));
                    tip.style.maxHeight = heightLimit + 'px';
                    const height = tip.getBoundingClientRect().height;
                    const spaces = [
                        {side: 'above', w: width, h: bounds.top - gap - top},
                        {side: 'below', w: width, h: bottom - bounds.bottom - gap},
                        {side: 'right', w: Math.min(width, right - bounds.right - gap), h: bottom - top},
                        {side: 'left', w: Math.min(width, bounds.left - gap - margin), h: bottom - top},
                    ].filter(space => space.w >= 48 && space.h >= 42);
                    const space = spaces.find(s => s.w >= width && s.h >= height)
                        || spaces.sort((a,b) => b.w * b.h - a.w * a.h)[0];
                    // A control filling the viewport leaves no safe place for a tooltip.
                    if (!space || bounds.bottom <= top - gap || bounds.top >= bottom + margin) {
                        tip.style.visibility = 'hidden';
                        return;
                    }
                    tip.style.width = space.w + 'px';
                    tip.style.maxHeight = Math.min(space.h, heightLimit) + 'px';
                    const size = tip.getBoundingClientRect();
                    let x = Math.max(margin, Math.min(bounds.left, right - size.width));
                    let y = Math.max(top, Math.min(bounds.top, bottom - size.height));
                    if (space.side === 'above') y = bounds.top - gap - size.height;
                    if (space.side === 'below') y = bounds.bottom + gap;
                    if (space.side === 'right') x = bounds.right + gap;
                    if (space.side === 'left') x = bounds.left - gap - size.width;
                    tip.style.left = x + 'px';
                    tip.style.top = y + 'px';
                    tip.scrollTop = scrollTop;
                    tip.classList.toggle('scrollable-help', tip.scrollHeight > tip.clientHeight);
                    tip.style.visibility = 'visible';
                },
                syncControls() {
                    // Controls already in the tab order need no additional stop.
                    const controls = this.$el.querySelectorAll('button, input, select');
                    for (const control of controls) control.setAttribute('aria-describedby', this.helpId);
                    this.$el.tabIndex = this.$el.querySelector('button:not(:disabled), input:not(:disabled), select:not(:disabled)') ? -1 : 0;
                },
                show(event) {
                    if (event.pointerType === 'mouse') this.touchFocus = false;
                    if (event.type === 'focusin' && (event.sourceCapabilities?.firesTouchEvents ||
                        (this.touchFocus && !event.target.matches(':focus-visible')))) return;
                    if (event?.type === 'focusin' && !this.$el.contains(event.relatedTarget)) this.dismissed = false;
                    if (this.dismissed || !this.text || event?.pointerType === 'touch') return;
                    effects.window.clearTimeout(this.closeTimer);
                    this.open = true;
                },
                hide(event) {
                    if (event?.type === 'pointerleave' && event.pointerType === 'touch') return;
                    if (event?.type === 'focusout' && this.$el.contains(event.relatedTarget)) return;
                    if (event?.type === 'pointerleave' && this.$el.contains(effects.document.activeElement)) return;
                    if (event?.type === 'pointerleave' && this.open) {
                        // Allow the pointer to cross the gap to scroll or select the help text.
                        this.closeTimer = effects.window.setTimeout(() => this.hide(), 150);
                        return;
                    }
                    this.open = false;
                    this.dismissed = false;
                },
                dismiss() {
                    // A delayed pointer entry after focus/scroll must not undo Escape.
                    this.open = false;
                    this.dismissed = true;
                },
                dismissOnEscape(event) { if (event.key === 'Escape' && this.open) this.dismiss(); },
                scrollDetails(event) {
                    if (!this.open || event.target.matches('input, select, textarea')) return;
                    const tip = this.$refs.tip;
                    if (tip.scrollHeight <= tip.clientHeight) return;
                    const offset = {Home: -tip.scrollHeight, End: tip.scrollHeight, ArrowUp: -32, ArrowDown: 32, PageUp: -tip.clientHeight, PageDown: tip.clientHeight}[event.key];
                    if (!offset) return;
                    event.preventDefault();
                    tip.scrollTop += offset;
                },
                hideWhileSliding(event) {
                    if (event.target.type === 'range') this.dismiss();
                },
                reopenOnPointerMove(event) {
                    if (!this.dismissed || event.buttons || event.pointerType === 'touch' || !(event.movementX || event.movementY)) return;
                    this.dismissed = false;
                    this.show(event);
                },
            },
            template: `<span class="help-anchor" :aria-label="label" :aria-describedby="helpId"
                @input="hideWhileSliding" @change="hideWhileSliding"
                @touchstart.passive="startHold" @touchmove.passive="moveHold"
                @touchcancel="cancelHold" @touchend="endHold" @contextmenu="hold && $event.preventDefault()"
                @pointerenter="show" @pointermove="reopenOnPointerMove" @pointerleave="hide"
                @focusin="show" @focusout="hide" @keydown="scrollDetails" @keydown.esc.stop.prevent="dismiss">
                <slot></slot>
                <span v-show="open && text" :id="helpId" ref="tip" class="control-tooltip" role="tooltip">
                    <help-content v-if="open || typeof text !== 'function'" :text="text"></help-content>
                </span>
            </span>`,
        });
        application.component('resource-icon', {props: ['path'], template:
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="path"/></svg>'});
        application.component('save-files', {
            data: () => ({binding}), computed: {player() { return this.binding.player; }, allSaves() { return this.binding.allSaves; }},
            methods,
            watch: {'player.saveMenuOpen'(open) {
                this.$nextTick(() => { if (open && !this.$refs.dialog.open) this.$refs.dialog.showModal(); else if (!open && this.$refs.dialog.open) this.$refs.dialog.close(); });
            }},
            template: `<dialog ref="dialog" aria-labelledby="save-files-title" @close="closeSaves" @cancel="closeSaves">
                <div class="dialog-heading"><h2 id="save-files-title">Your settlements</h2><button @click="closeSaves">Close</button></div>
                <div class="save-row" v-for="name in Object.keys(allSaves).filter(name => name !== 'set')" :key="name">
                    <strong>{{name}} <small v-if="allSaves.set === name">Current</small></strong>
                    <div><button @click="loadSave(name)">Load</button><button @click="renameSave(name)">Rename</button><button @click="deleteSave(name)">Delete</button></div>
                </div><button class="primary" @click="newSave">New settlement</button>
            </dialog>`
        });
        app = application.mount('#app');
        return app;
    }
    return {bind, loadVue, get app() { return app; }};
}
