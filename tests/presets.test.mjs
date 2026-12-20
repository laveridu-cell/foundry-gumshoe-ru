import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MODULE_ID, groups, makePreset, registerPresets } from "../scripts/presets.mjs";
import { makePacks } from "../tools/packs.mjs";

const manifest = JSON.parse(readFileSync("module.json", "utf8"));
const packs = makePacks();
const byName = (pack, name) => packs[pack].find(doc => doc.name === name);

test("Пакет ограничен investigator и не требует Phenomen", () => {
  assert.equal(manifest.id, MODULE_ID);
  assert.equal(manifest.version, JSON.parse(readFileSync("package.json", "utf8")).version);
  assert.deepEqual(manifest.relationships.systems.map(s => s.id), ["investigator"]);
  assert.ok(!manifest.relationships.requires?.some(m => m.id === "ru-ru"));
  assert.deepEqual(manifest.packs.map(p => p.name).sort(), Object.keys(packs).sort());
  assert.equal(manifest.languages[0].system, "investigator");
  assert.equal(manifest.languages[0].lang, "ru");
});

test("Все пять библиотек модуля входят в одну папку СЫЩИК [RU] без повторов", () => {
  assert.equal(manifest.packFolders.length, 1);
  const [folder] = manifest.packFolders;
  assert.equal(folder.name, "СЫЩИК [RU]");
  assert.deepEqual(folder.packs.toSorted(), ["basic", "basic-npc", "horror", "nba", "nba-npc"]);
  assert.deepEqual(folder.packs.toSorted(), manifest.packs.map(p => p.name).sort());
});

test("Два независимых пресета, без применения к миру и замены встроенных", () => {
  const installed = new Map();
  registerPresets({ installPreset: (id, value) => installed.set(id, value) });
  assert.deepEqual([...installed.keys()], [MODULE_ID + "-basic", MODULE_ID + "-nba"]);
  const [basic, nba] = [...installed.values()];
  assert.equal(basic.genericOccupation, "Сыщик");
  assert.equal(nba.genericOccupation, "Агент");
  assert.notEqual(basic.pcStats, nba.pcStats);
  assert.equal(basic.useStabilityRules, false);
  assert.equal(basic.useTrauma, false);
  assert.equal(basic.useNetworkContacts, false);
  assert.equal(nba.useStabilityRules, true);
  assert.equal(nba.useNetworkContacts, true);
  assert.equal(nba.traumaTypes[0].difficulty, 4);
  assert.deepEqual(Object.values(nba.stabilityStates).map(s => s.upTo), [0, -6, -12]);
});

for (const kind of ["basic", "nba"]) {
  test(kind + " — проверка имён и связей документов", () => {
    const preset = makePreset(kind);
    assert.deepEqual(preset.newPCPacks, [MODULE_ID + "." + kind]);
    assert.deepEqual(preset.newNPCPacks, [MODULE_ID + "." + kind + "-npc"]);
    for (const pack of [kind, kind + "-npc"]) {
      const docs = packs[pack];
      const names = new Set(docs.filter(d => d.type === "generalAbility").map(d => d.name));
      assert.equal(new Set(docs.map(d => d.type + "/" + d.name)).size, docs.length);
      assert.equal(new Set(docs.map(d => d._id)).size, docs.length);
      for (const name of preset.combatAbilities) assert.ok(names.has(name), name);
      for (const { _id, type, name, system } of docs) {
        assert.match(_id, /^[a-zA-Z0-9]{16}$/);
        assert.match(name, /[А-ЯЁ]/u);
        if (type === "weapon") {
          assert.ok(names.has(system.ability));
          assert.ok(preset.combatAbilities.includes(system.ability));
          continue;
        }
        const list = type === "generalAbility"
          ? preset.generalAbilityCategories : preset.investigativeAbilityCategories;
        assert.ok(list.includes(system.categoryId));
        assert.equal(system.pool, system.rating);
        assert.ok(system.rating >= system.min && system.rating <= system.max);
      }
      const hp = byName(pack, "Здоровье").system;
      assert.equal(hp.resourceId, "health");
      assert.ok(hp.linkToResource);
    }
    assert.equal(byName(kind, "Здоровье").system.pool, 4);
  });
}

test("База — 35 исследовательских и 13 общих, дополнительные правила отдельно", () => {
  assert.deepEqual(Object.values(groups).map(c => packs.basic.filter(d => d.system.categoryId === c).length),
    [12, 11, 12, 13]);
  assert.equal(packs.basic.length, 48);
  assert.equal(byName("basic", "Хакинг").type, "generalAbility");
  assert.equal(byName("basic", "Взрывотехника").type, "investigativeAbility");
  assert.deepEqual(packs.horror.map(d => d.name).sort(), ["Психотерапия", "Самообладание"]);
  for (const doc of packs.horror) assert.equal(byName("basic", doc.name), undefined);
  const optional = byName("horror", makePreset("basic").stabilityAbility);
  assert.equal(optional.system.resourceId, "stability");
  assert.equal(optional.system.pool, 4);
  assert.equal(packs["basic-npc"].length, 6);
  assert.equal(byName("basic-npc", "Дистанционная атака").system.isLongRange, false);
});

test("Ночные хищники — Связи, Самообладание и пороги способностей", () => {
  const preset = makePreset("nba");
  assert.equal(packs.nba.length, 62);
  assert.equal(packs["nba-npc"].length, 7);
  assert.equal(byName("nba", preset.stabilityAbility).system.resourceId, "stability");
  assert.equal(byName("nba", preset.networkAbility).system.pool, 15);
  assert.equal(byName("nba", preset.networkAbility).system.excludeFromGeneralRefresh, true);
  assert.equal(byName("nba", "Легенда").system.pool, 10);
  assert.equal(byName("nba", "Взрывотехника").type, "generalAbility");
  const unlocks = [...packs.nba, ...packs["nba-npc"]].flatMap(d => d.system.unlocks);
  assert.equal(unlocks.length, 21);
  for (const unlock of unlocks) {
    assert.match(unlock.description, /[а-яё]/iu);
    assert.equal(unlock.rating, unlock.id === "medicallicence" ? 2 : 8);
  }
  assert.equal(byName("nba", "Рукопашный бой").system.unlocks[0].id, "Eye of the Tiger");
});

test("Инструкцию видит только ведущий с русским интерфейсом до явного отказа", async () => {
  const hooks = {}, windows = [], installed = [], writes = [];
  const register = (key, fn) => { hooks[key] = fn; };
  globalThis.Hooks = { once: register, on: register };
  globalThis.CONFIG = { Investigator: { installPreset: id => installed.push(id) } };
  globalThis.game = {
    system: { id: "another" }, i18n: { lang: "ru" },
    user: { isGM: true, getFlag: () => writes.length > 0, setFlag: (...args) => writes.push(args) }
  };
  globalThis.foundry = { applications: { api: { DialogV2: class {
    constructor(config) { this.config = config; }
    render() { windows.push(this.config); }
  } } } };
  await import("../scripts/module.mjs");
  hooks.init();
  hooks.ready();
  assert.equal(installed.length, 0);
  game.system.id = "investigator";
  game.i18n.lang = "en";
  hooks.init();
  hooks.ready();
  assert.equal(installed.length, 2);
  game.i18n.lang = "ru";
  game.user.isGM = false;
  hooks.ready();
  assert.equal(windows.length, 0);
  game.user.isGM = true;
  hooks.ready();
  assert.equal(windows.length, 1);
  assert.equal(writes.length, 0);
  for (const kind of ["basic", "nba"]) assert.ok(windows[0].content.includes(makePreset(kind).displayName));
  await windows[0].buttons.find(b => b.action === "dismiss").callback();
  assert.deepEqual(writes, [[MODULE_ID, "guideRead", true]]);
  hooks.ready();
  assert.equal(windows.length, 1);
});
