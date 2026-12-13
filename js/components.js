/** Integer selection stays controlled by the caller, including rejected commands. */
function createRangeControl(preview = null) {
    return {
        props: {
            id: {type: String, required: true}, label: {type: String, required: true},
            value: {type: Number, required: true}, min: {type: Number, default: 0},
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
                <label v-for="level in max" :key="level" class="range-step">
                    <input type="checkbox" :value="level" :checked="level <= value" :disabled="disabled || level < min"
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
            sendHelp: {type: String, default: ''}, repeatHelp: {type: String, required: true},
        },
        emits: ['send', 'recall', 'repeat'],
        methods: {
            stat(current, next) {
                const changed = this.job.active && this.formatNumber(current) !== this.formatNumber(next);
                return changed ? this.formatNumber(current) + ' > ' + this.formatNumber(next) : this.formatNumber(this.job.active ? current : next);
            },
        },
        template: `<div class="action-row" :data-job="job.id">
            <h4>{{job.name}}</h4>
            <span v-if="job.unlocked || job.active" class="action-stats" title="Current > Next when the next trip changes. Active trips keep their crew, total duration and yield.">{{stat(job.crew,job.workers)}} {{job.workers === 1 && (!job.active || job.crew === 1) ? 'worker' : 'workers'}} · {{stat(job.runningDuration,job.duration)}}s · {{stat(job.runningReward,job.reward)}} {{unit}}</span>
            <div v-if="$slots.controls || job.repeatAvailable" class="route-controls">
                <help-tip v-if="job.repeatAvailable" :key="job.unlocked" :label="job.name + ' repeats'" :text="repeatHelp">
                    <span v-if="job.repeatCap > 5" class="repeat-count" aria-hidden="true">{{job.repeat}}/{{job.repeatCap}}</span>
                    <range-control :id="'repeat-' + job.id" :label="job.name + ' repeats remaining: ' + job.repeat + ' / ' + job.repeatCap" :value="job.repeat" :max="Math.max(job.repeatCap,job.repeat)" color="white" :disabled="frozen || !job.repeatCanSet" @change="$emit('repeat',$event)"></range-control>
                </help-tip>
                <slot name="controls"></slot>
            </div>
            <div v-if="job.active || showSend" class="action-controls">
                <help-tip :label="job.active ? recallLabel : sendLabel" :text="job.active ? 'Recall returns workers immediately and forfeits the unfinished yield. Paid provisions are not refunded; repeats stop.' : sendHelp">
                    <button v-if="!job.active" class="upg" :class="{can:job.canDispatch,locked:!job.canDispatch}" :style="{backgroundColor:job.canDispatch ? color : undefined}" :disabled="frozen || !job.canDispatch" @click="$emit('send')">{{sendLabel}}</button>
                    <button v-else class="tabButton" :disabled="frozen" @click="$emit('recall')">{{recallLabel}}</button>
                </help-tip>
            </div>
            <progress v-if="job.active" :value="job.progress" max="1" :aria-label="job.name + ' progress'"></progress>
        </div>`,
    };
}

/** The Civ view observes the session's canonical player; it owns only UI state. */
function createGameView({derivedState, effects, gameHelpers, gameRules, helpContent, layerRegistry, modRules, saveCommands, saveState, runtimeServices}) {
    let app;
    let helpSequence = 0;
    const binding = effects.observe({player: undefined, allSaves: undefined, tmp: undefined, ruleStatus: gameRules.status});
    const ui = effects.observe({settings: false, about: false, councilFeedback: "", fireFeedback: "", cooksFeedback: "", tierFeedback: "", supplyQuantities: {food: 0, water: 0, retention: 0, slots: 0, speed: 0, depot: 0}});
    const slider = effects.observe({draft: null});
    function previewRange(id, value) {
        if (value === null) {
            if (slider.draft?.id === id) slider.draft = null;
        } else slider.draft = {id, value};
    }
    const previewCommands = {
        merchants: (rules, value) => rules.setMerchants(value),
        'fire-tenders': (rules, value) => rules.setFireTenders(value),
        cooks: (rules, value) => rules.setCooks(value),
        'worker-scale': (rules, value) => rules.setCouncilScale(value),
        'water-workers': (rules, value) => rules.setWaterWorkers(value),
        'overseer-workers-food': (rules, value) => rules.setOverseers('food', value),
        'overseer-workers-shelter': (rules, value) => rules.setOverseers('huts', value),
        'repeat-huts': (rules, value) => rules.setHutRepeat(value),
    };
    function bind() {
        binding.player = saveState.player;
        binding.allSaves = saveState.allSaves;
        binding.tmp = derivedState.tmp;
    }
    function actionable(command) {
        if (gameRules.tickFaulted || !saveState.player) return false;
        return command();
    }
    const computed = {
        version() { return modRules.VERSION; },
        saveFeedback() { return saveCommands.saveStatus; },
        workHelp() {
            const project = this.civ.project;
            if (!project) return 'No active construction.';
            const staffing = project.paused ? 'Paused: needs workers' : project.workers + ' builder';
            return project.name + ' · ' + staffing + ' · ' + this.number(this.player.civ.projectWork) + ' / ' + this.number(project.work) + ' work. Canceling loses work and paid resources.';
        },
        growthHelp() {
            const status = this.civ.growing ? 'Progress toward the next person.' : this.civ.bottleneck + ' limits growth.';
            const abundance = this.civ.abundance;
            const huts = this.civ.hutGrowth;
            const firelight = this.civ.firelightGrowth;
            const lines = [status];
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
            if ((this.selected.id === 'food' && this.civ.foodOrdersPaused) || (this.selected.id === 'shelter' && this.civ.hutOrdersPaused)) return 'Orders paused: waiting for supervisors · repeats kept';
            const message = binding.player.civ.message;
            if (message.startsWith('Reduce ')) return 'Worker scale unchanged · reduce assignments first';
            return message.startsWith('Send a Food expedition') ? '' : message.split('. ')[0];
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
        civ() { return this.selectionPreview?.summary ?? (binding.player && modRules.civilization.summary()); },
        selected() { return this.selectionPreview?.summary.nodes.find(node => node.id === binding.player.tab) ?? modRules.civilization.node(binding.player.tab); },
        upgradeGroups() {
            const upgrades = this.selected.upgrades;
            if (this.selected.id !== 'money') return [{title: 'Upgrades', upgrades}];
            return [
                {title: 'Administrative upgrades', upgrades: upgrades.filter(upgrade => !Object.hasOwn(upgrade, 'supply'))},
                {title: 'Supply upgrades', upgrades: upgrades.filter(upgrade => Object.hasOwn(upgrade, 'supply'))},
            ];
        },
        caravanAction() {
            const trip = this.civ.trade.caravan;
            return {id: 'caravan', name: 'Caravan', unlocked: this.selected.runAvailable, active: trip.remaining > 0,
                workers: trip.merchants, crew: trip.workers, duration: trip.nextDuration, runningDuration: trip.duration,
                reward: trip.nextReward, runningReward: trip.reward, progress: trip.duration ? 1 - trip.remaining / trip.duration : 0,
                canDispatch: trip.canSend, repeatAvailable: trip.repeatAvailable, repeat: trip.repeat, repeatCap: 5, repeatCanSet: true};
        },
        overseerStaffing() {
            const food = this.selected.id === 'food';
            const kind = food ? 'food' : 'huts';
            const repeats = food ? Math.max(...Object.values(this.player.civ.actions).map(action => action.repeat)) : this.player.civ.hutRepeat;
            const workers = this.staffing.overseers[kind];
            return {kind, name: food ? 'Expedition planner' : 'Hut foreman', workers,
                min: Math.min(workers, Math.max(0, Math.ceil(repeats / 5))),
                max: Math.max(workers, this.civ.workerLimit)};
        },
        rows() { return [0,1,2,3].map(tier => this.civ.nodes.filter(node => node.tier === tier)); },
        frozen() { return binding.ruleStatus.gameEnded || gameRules.tickFaulted; },
        supplySelection() {
            const draft = slider.draft;
            return draft?.id.startsWith('supply-') ? {...ui.supplyQuantities, [draft.id.slice('supply-'.length)]: draft.value} : ui.supplyQuantities;
        },
        expeditionFunding() { return modRules.civilization.tierThreePreview('money', this.supplySelection); },
    };
    const methods = {
        number(value, digits = 1) {
            const amount = value instanceof Decimal ? value.toNumber() : Number(value);
            return Number.isFinite(amount) ? amount.toLocaleString('en-US', {maximumFractionDigits: digits}) : gameHelpers.format(value);
        },
        signed(value) { return (value >= 0 ? '+' : '') + this.number(value); },
        gameDuration(seconds) {
            const days = Math.floor(seconds / 86400), hours = Math.floor(seconds % 86400 / 3600);
            const minutes = Math.floor(seconds % 3600 / 60), remainder = Math.floor(seconds % 60);
            return [days ? days + 'd' : '', hours ? hours + 'h' : '', minutes ? minutes + 'm' : '', remainder || !seconds ? remainder + 's' : ''].filter(Boolean).join(' ') || '0s';
        },
        toggleSettings() {
            ui.settings = !ui.settings;
            if (ui.settings) this.$nextTick(() => effects.document.getElementById('settings')?.scrollIntoView({block: 'start'}));
        },
        select(id) {
            if (!layerRegistry.layers[id] || !modRules.civilization.summary().nodes.some(node => node.id === id)) return;
            binding.player.tab = id;
            if (["money", "freeTime"].includes(id)) this.$nextTick(() => {
                const panel = effects.document?.getElementById('resource-panel');
                panel?.focus({preventScroll: true});
                panel?.scrollIntoView({block: 'start'});
            });
        },

        build(id) { return actionable(() => modRules.civilization.startProject(id)); },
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
        cancelProject() { return actionable(() => modRules.civilization.cancelProject()); },
        invest(id) { return actionable(() => modRules.civilization.invest(id)); },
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
        supplyPurchase(id) { return modRules.civilization.supplyPurchase(id, ui.supplyQuantities[id]); },
        startFestivalChallenge(id) {
            if (gameRules.tickFaulted) return false;
            if (!effects.confirm('Start or retry ' + id + '? All current Time and every lower-layer upgrade, milestone, equipment, hut and unfinished job are lost. Population returns to 5, Food/Water to 10 and housing to 0. Keep the previous Festival bonus and the other branch; recall caravans without payout.')) return false;
            return actionable(() => modRules.civilization.startFestivalChallenge(id));
        },
        prestige(id) {
            const plan = id === 'money' ? modRules.civilization.tierThreePreview('money', ui.supplyQuantities) : modRules.civilization.prestigePreview(id);
            if (gameRules.tickFaulted || !plan.gain) return false;
            let title = 'Gain ' + plan.gain + ' ' + modRules.civilization.node(id).name + '?';
            if (id === 'money') {
                const resourcePayments = Object.entries(plan.resourceCosts).filter(([, cost]) => cost > 0)
                    .map(([resource, cost]) => ' · ' + cost + ' ' + modRules.civilization.node(resource).name).join('');
                title = plan.title + ' for ' + plan.price + ' Money' + resourcePayments + '? Spend all remaining Money.';
            }
            else if (id === 'freeTime') title = plan.title + '? Spend all remaining Time.';
            if (!effects.confirm(title + ' Restart ' + plan.resetText + '. Keep ' + plan.keepText + '.')) return false;
            const changed = actionable(() => modRules.civilization.prestige(id, ui.supplyQuantities));
            if (changed && id === 'money') ui.supplyQuantities = {food: 0, water: 0, retention: 0, slots: 0, speed: 0, depot: 0};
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
        const root = effects.document.documentElement;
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
        application.component('help-tip', {
            props: ['text', 'label'],
            data: () => ({open: false, dismissed: false, closeTimer: null, helpId: 'control-help-' + helpSequence++}),
            mounted() {
                this.syncControls();
            },
            watch: {
                open(visible) {
                    if (!visible) return this.stopTracking();
                    effects.window.addEventListener('resize', this.place);
                    effects.window.addEventListener('scroll', this.place, true);
                    effects.window.addEventListener('keydown', this.dismissOnEscape, true);
                },
            },
            beforeUnmount() { this.stopTracking(); },
            updated() {
                this.syncControls();
                if (this.open) this.place();
            },
            methods: {
                stopTracking() {
                    effects.window.clearTimeout(this.closeTimer);
                    effects.window.removeEventListener('resize', this.place);
                    effects.window.removeEventListener('scroll', this.place, true);
                    effects.window.removeEventListener('keydown', this.dismissOnEscape, true);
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
                    tip.style.maxHeight = 'none';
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
                    tip.style.maxHeight = space.h + 'px';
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
                    tip.style.visibility = 'visible';
                },
                syncControls() {
                    // Controls already in the tab order need no additional stop.
                    const controls = this.$el.querySelectorAll('button:not(.touch-help), input, select');
                    for (const control of controls) control.setAttribute('aria-describedby', this.helpId);
                    this.$el.tabIndex = this.$el.querySelector('button:not(:disabled):not(.touch-help), input:not(:disabled), select:not(:disabled)') ? -1 : 0;
                },
                show(event) {
                    if (event?.type === 'focusin' && !this.$el.contains(event.relatedTarget)) this.dismissed = false;
                    if (this.dismissed || !this.text || event?.pointerType === 'touch' || event?.target?.classList?.contains('touch-help')) return;
                    effects.window.clearTimeout(this.closeTimer);
                    this.open = true;
                },
                hide(event) {
                    // Touch leaves the anchor before its click toggles help.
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
                hideWhileSliding(event) {
                    if (event.target.type === 'range') this.dismiss();
                },
                reopenOnPointerMove(event) {
                    if (!this.dismissed || event.buttons || event.pointerType === 'touch' || !(event.movementX || event.movementY)) return;
                    this.dismissed = false;
                    this.show(event);
                },
                toggle() {
                    if (this.open) this.dismiss();
                    else { this.dismissed = false; this.show(); }
                },
            },
            template: `<span class="help-anchor" :aria-label="label" :aria-describedby="helpId" @input.capture="hideWhileSliding" @change.capture="hideWhileSliding" @pointerenter="show" @pointermove="reopenOnPointerMove" @pointerleave="hide" @focusin="show" @focusout="hide" @keydown.esc.stop.prevent="dismiss"><slot></slot><button v-if="text" type="button" class="touch-help" :aria-label="'Help: '+label" :aria-expanded="open" @pointerdown.prevent @click.stop="toggle">?</button><span v-show="open && text" :id="helpId" ref="tip" class="control-tooltip" role="tooltip">{{text}}</span></span>`,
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
