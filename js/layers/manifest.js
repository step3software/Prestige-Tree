const gameLayerManifest = Object.freeze([
    "food", "water", "shelter", "craft", "organization", "money", "freeTime", "education", "culture",
].map(id => Object.freeze({id, create: ports => createResourceLayer(id, ports)})));
function registerGameLayers(registry, ports) {
    const schoolNodes = Object.entries(ports.modRules.civilization.schools);
    for (const id of ["energy", ...schoolNodes.map(([id]) => id)]) {
        if (Object.hasOwn(registry.layers, id)) throw new Error("Node already registered: " + id);
    }
    for (const entry of gameLayerManifest) {
        if (Object.hasOwn(registry.layers, entry.id)) throw new Error("Layer already registered: " + entry.id);
    }
    for (const entry of gameLayerManifest) registry.addLayer(entry.id, entry.create(ports));
    for (const [id, [name, symbol, color, row]] of Object.entries(ports.modRules.civilization.progression.nodes)) {
        registry.addNode(id, {name, symbol, color, row, layerShown:true});
    }
    // Navigation only: Fire remains owned by player.civ, with no Energy currency.
    registry.addNode("energy", {name: "Energy", symbol: "E", color: ports.modRules.civilization.energyColor, row: 0, layerShown: true});
    for (const [id, {name, symbol, color}] of schoolNodes) {
        registry.addNode(id, {name, symbol, color, row: 3, layerShown: true});
    }
}
