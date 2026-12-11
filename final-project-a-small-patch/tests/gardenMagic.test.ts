import test from "node:test";
import assert from "node:assert/strict";
import { createGardenStore } from "../src/store/useGardenStore";
import { validateSavedGarden } from "../src/store/gardenPersistence";
import { findOpenPosition, getGroundHeight, validatePlacement } from "../src/data/gardenEditing";
import { parseGardenFile, serializeGarden } from "../src/data/gardenTransfer";
import { locationKey, ST_LOUIS_LOCATION } from "../src/data/weather";
import { getScenePalette } from "../src/components/canvas/scenePalettes";

function memory() {
  let raw: string | null = null, writes = 0;
  return {
    getItem: () => raw,
    setItem: (_key: string, value: string) => { raw=value; writes++; },
    removeItem: () => { raw=null; },
    get writes() { return writes; },
  };
}

test("magic is reversible transient rendering state, with no storage writes or history changes", () => {
  const storage = memory(), store = createGardenStore(storage);
  store.getState().setTimeOfDay("dusk");
  store.getState().setWeather("rain");
  store.getState().rotatePlant("coral-flowers", .2);
  store.getState().undo();
  const before = store.getState(), writes=storage.writes;
  const original = getScenePalette(before.timeOfDay,before.weather);
  store.getState().toggleMagicMode();
  assert.equal(store.getState().magicMode,true);
  assert.notDeepEqual(getScenePalette("dusk","rain",null,true),original);
  store.getState().toggleMagicMode();
  for(const field of ["placements","past","future","timeOfDay","weather","manualTimeOfDay","manualWeather","cameraView","selectedNodeId","editingMode"] as const)
    assert.equal(store.getState()[field],before[field],field);
  assert.deepEqual(getScenePalette(store.getState().timeOfDay,store.getState().weather),original);
  assert.equal(storage.writes,writes);
  assert.equal("magicMode" in store.getState().exportGarden(),false);
});

test("live reports and manual changes continue underneath magic, with Manual inheriting the displayed pair", () => {
  const store=createGardenStore();
  store.getState().toggleMagicMode();
  store.getState().setAtmosphereMode("live");
  assert.equal(store.getState().applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), {timeOfDay:"night",weather:"rain",cloudCover:85}),true);
  const before=store.getState();
  store.getState().toggleMagicMode();
  assert.equal(store.getState().liveCloudCover,85);
  assert.equal(store.getState().weatherLocation,before.weatherLocation);
  store.getState().setAtmosphereMode("manual");
  assert.equal(store.getState().weather,"rain");
  assert.equal(store.getState().manualWeather,"rain");
  assert.equal(store.getState().timeOfDay,"night");
  assert.equal(store.getState().manualTimeOfDay,"night");
  store.getState().toggleMagicMode();
  store.getState().setTimeOfDay("day");
  store.getState().setWeather("clear");
  store.getState().toggleMagicMode();
  assert.equal(store.getState().timeOfDay,"day");
  assert.equal(store.getState().weather,"clear");
});

for (const magic of [false,true]) test(`full editing/save cycle works with magic=${magic}`, () => {
  const storage=memory(),store=createGardenStore(storage);
  if(magic)store.getState().toggleMagicMode();
  store.getState().beginPlanting("ivory-bells");
  const spot=findOpenPosition("ivory-bells",store.getState().placements)!;
  assert.equal(store.getState().placeAt(spot[0],spot[2]),true);
  const plant=store.getState().placements.at(-1)!;
  store.getState().selectNode(plant.id);
  assert.equal(store.getState().selectedNodeId,plant.id);
  assert.equal(store.getState().waterPlant(plant.id),true);
  for(let i=0;i<10;i++)store.getState().advanceGrowth(2);
  assert.ok(store.getState().placements.at(-1)!.growth>0);
  const target=findOpenPosition(plant.plantId,store.getState().placements,plant.id)!;
  assert.equal(store.getState().movePlant(plant.id,target[0],target[2]),true);
  const length=store.getState().past.length;
  assert.equal(store.getState().waterAll(),true);
  assert.equal(store.getState().past.length,length+1);
  assert.equal(store.getState().removePlant(plant.id),true);
  store.getState().undo();
  assert.ok(store.getState().placements.some(p=>p.id===plant.id));
  store.getState().redo();
  assert.ok(!store.getState().placements.some(p=>p.id===plant.id));
  const saved=store.getState().exportGarden();
  const roundtrip=parseGardenFile(serializeGarden(saved));
  assert.deepEqual(roundtrip,saved);
  store.getState().addToOpenSpot("feather-fern");
  assert.equal(store.getState().importGarden(roundtrip),true);
  assert.deepEqual(store.getState().exportGarden(),saved);
  store.getState().undo();
  assert.equal(store.getState().placements.length,saved.placements.length+1);
  store.getState().redo();
  const restored=createGardenStore(storage).getState();
  assert.deepEqual(restored.exportGarden(),saved);
  assert.equal(restored.magicMode,false);
  assert.equal(store.getState().magicMode,magic);
});

test("prop collisions reject plant and move as one outcome without history or layout mutations", () => {
  for(const [x,z] of [[.9,2.52],[1.93,2.7],[-1.2,-1.1],[2.25,1.95],[3.65,1.5]]) {
    const store=createGardenStore();
    store.getState().beginPlanting("nursery-sage");
    let before=store.getState();
    assert.equal(store.getState().placeAt(x,z),false);
    assert.equal(store.getState().placements,before.placements);
    assert.equal(store.getState().past,before.past);
    assert.match(store.getState().statusMessage,/Leave a little/);
    store.getState().beginMoving("nursery-sage");
    before=store.getState();
    assert.equal(store.getState().placeAt(x,z),false);
    assert.equal(store.getState().placements,before.placements);
    assert.equal(store.getState().past,before.past);
  }
});

test("old v4 layouts on newly blocked props remain readable and exportable without position changes", () => {
  const store=createGardenStore();
  const garden=store.getState().exportGarden();
  garden.placements=[{...garden.placements[0],id:"legacy-plant",plantId:"nursery-sage",position:[.9,getGroundHeight(.9,2.52),2.52]}];
  assert.equal(validatePlacement("nursery-sage",.9,2.52,[]).valid,false);
  assert.ok(validateSavedGarden(garden));
  assert.equal(store.getState().importGarden(garden),true);
  assert.deepEqual(parseGardenFile(serializeGarden(store.getState().exportGarden())),garden);
});
