/* Isolated design fixtures; no game session, storage, simulation or game commands. */
const targets = [
    ["spring", "Spring", 900], ["summer", "Summer", 600], ["autumn", "Autumn", 450],
    ["winter", "Winter", 300], ["month", "Month", 180], ["week", "Week", 120],
    ["day", "Day", 60], ["hour", "Hour", 30], ["minute", "Minute", 10], ["second", "Second", 1],
];
const picker = document.querySelector("#preview-state");
const grid = document.querySelector("#challenge-grid");
const feedback = document.querySelector("#festival-feedback");
const hold = document.querySelector("#hold-festival");
let state;
const number = value => Number(value.toFixed(3)).toString();
function loadFixture(name) {
    const levels = Object.fromEntries(targets.map(([id]) => [id, 0]));
    state = {runs: name === "fresh" ? 0 : 1, levels, active: "", elapsed: 0, earned: 0, time: name === "fresh" ? 1 : 0, currentBonus: name === "fresh" ? 1 : 2.1};
    if (["running", "ready", "missed", "complete"].includes(name)) levels.spring = 1;
    if (["running", "ready", "missed"].includes(name)) {
        Object.assign(state, {active: "summer", elapsed: 420, earned: 14, time: 14});
        if (name === "ready") Object.assign(state, {elapsed: 599, earned: 20, time: 20});
        if (name === "missed") Object.assign(state, {elapsed: 601, earned: 20, time: 20});
    }
    if (name === "complete") levels.summer = 1;
    feedback.textContent = name === "complete" ? "Summer level 1 complete. Autumn unlocked." : "";
    render();
}
function requiredTime(deadline, level) {
    return Math.max(0.05, deadline / 30) * Math.pow(1.5, level);
}
function activeTarget() {
    return targets.find(([id]) => id === state.active);
}
function qualifies() {
    const target = activeTarget();
    return !!target && state.elapsed <= target[2] && state.earned >= requiredTime(target[2], state.levels[target[0]]);
}
function nextBonus() {
    const totalLevels = Object.values(state.levels).reduce((sum, level) => sum + level, 0);
    return 1 + Math.sqrt(state.time / 100) * (1 + 0.1 * (totalLevels + Number(qualifies())));
}
function confirmReset(action) {
    return window.confirm(action + "? Spend all Time and clear every lower-layer upgrade, milestone, equipment, hut and job. Population returns to 5, Food/Water to 10, housing to 8. Recall caravans without payout. Keep the previous Festival bonus, completed levels, prestiged branches and Money currency/bonuses. This preview changes no real save.");
}
function startAttempt(id) {
    const target = targets.find(([key]) => key === id);
    if (!confirmReset("Start " + target[1] + " level " + (state.levels[id] + 1))) return;
    Object.assign(state, {active: id, elapsed: 0, earned: 0, time: 0});
    feedback.textContent = target[1] + " started. Fresh Time run; previous Festival bonus kept.";
    render();
}
function render() {
    const bonus = nextBonus();
    document.querySelector("#current-growth").textContent = number(state.currentBonus);
    document.querySelector("#time-total").textContent = number(state.time);
    document.querySelector("#growth-preview").textContent = number(state.time) + " Time → " + number(bonus) + "× growth";
    const target = activeTarget();
    hold.disabled = state.time < (target ? Math.min(1, requiredTime(target[2], state.levels[target[0]])) : 1);
    if (!feedback.textContent && state.active) {
        feedback.textContent = qualifies() ? "Next Festival completes " + target[1] + " level " + (state.levels[target[0]] + 1) + "." : state.elapsed > target[2] ? "Deadline missed. Retry this level; your completed levels are kept." : "Hold a Festival by the deadline to complete the level.";
    }
    // Keep card nodes stable so keyboard focus survives preview actions.
    for (const [index, [id, name, deadline]] of targets.entries()) {
        const level = state.levels[id];
        const unlocked = state.runs > 0 && (index === 0 || state.levels[targets[index - 1][0]] > 0);
        const active = state.active === id;
        const ready = active && qualifies();
        const missed = active && state.elapsed > deadline;
        const required = requiredTime(deadline, level);
        let card = document.querySelector("#card-" + id);
        if (!card) {
            card = document.createElement("article");
            card.id = "card-" + id;
            card.setAttribute("aria-labelledby", "name-" + id);
            card.innerHTML = `<p class="level"></p><h4 id="name-${id}">${name}</h4><button class="challenge-action"></button><p class="goal"></p><p class="reward">Reward: +10% Festival bonus</p><p class="card-status" id="status-${id}"></p>`;
            card.querySelector("button").addEventListener("click", () => ready ? hold.click() : startAttempt(id));
            grid.append(card);
        }
        card.className = "hChallenge festival-card" + (!unlocked ? " locked" : ready ? " canComplete" : active ? missed ? " missed" : " running" : level ? " done" : "");
        card.querySelector(".level").textContent = level + (level === 1 ? " level complete" : " levels complete") + " · Level " + (level + 1);
        const button = card.querySelector("button");
        button.disabled = !unlocked;
        button.textContent = !unlocked ? "Locked" : ready ? "Hold festival · Finish" : active ? "Retry level " + (level + 1) : "Start level " + (level + 1);
        button.setAttribute("aria-label", name + ": " + button.textContent);
        button.setAttribute("aria-describedby", "status-" + id);
        card.querySelector(".goal").textContent = "Goal: " + number(required) + " new Time\nwithin " + deadline + "s";
        card.querySelector(".goal").style.whiteSpace = "pre-line";
        card.querySelector(".card-status").textContent = !unlocked ? state.runs === 0 ? "Hold a first Festival" : "Complete a level of " + targets[index - 1][1] : active ? (ready ? "Ready · " : missed ? "Deadline missed · " : "Running · ") + number(state.earned) + "/" + number(required) + " Time · " + state.elapsed + "/" + deadline + "s" : level ? "Repeatable · next goal ×1.5" : "Available";
    }
}
picker.addEventListener("change", () => loadFixture(picker.value));
hold.addEventListener("click", () => {
    if (hold.disabled || !confirmReset("Hold festival")) return;
    const target = activeTarget();
    const completed = qualifies();
    state.currentBonus = nextBonus();
    if (completed) {
        state.levels[target[0]]++;
        state.active = "";
    }
    state.runs++;
    Object.assign(state, {time: 0, earned: 0, elapsed: 0});
    feedback.textContent = completed ? target[1] + " level " + state.levels[target[0]] + " complete. +10% Festival bonus earned." : "Festival held. Time spent; a fresh run begins.";
    render();
});
loadFixture(picker.value);
