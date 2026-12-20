// Вне Foundry проверяем выбор записи и сохранность полей при переводе.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const load = (file) => import(pathToFileURL(resolve(process.argv[2], file)));
const { installFoundryStubs } = await load("tests/helpers/foundry-stubs.js");
installFoundryStubs();
const { MappedCompendium } = await load("module/script/compendium/mapped-compendium.js");
const { Babele } = await load("module/script/core/babele.js");
const engine = new Babele();
const mapping = {
  unlocks: {
    path: "system.unlocks",
    converter: "structured",
    key: "id",
    mapping: { description: "description" }
  }
};

function marker(doc) {
  const unlocks = Object.fromEntries((doc.system.unlocks ?? []).map(
    (u) => [u.id, { description: "RU " + u.description }]
  ));
  return { name: "RU " + doc.name, unlocks };
}

const input = JSON.parse(readFileSync(0, "utf8"));
for (const [pack, { docs, ru }] of Object.entries(input)) {
  const byId = Object.fromEntries(docs.map((doc) => [doc._id, marker(doc)]));
  for (const entries of [{ ...ru, ...byId }, { ...byId, ...ru }]) {
    const compendium = new MappedCompendium(
      { id: "investigator." + pack, name: pack, type: "Item" },
      { mapping, entries },
      { documentMappings: engine.documentMappings(), language: "ru" }
    );
    for (const doc of docs) {
      const before = structuredClone(doc);
      const result = compendium.translate(doc);
      assert.equal(compendium.translationKeyFor(doc), doc._id);
      assert.equal(result.name, "RU " + doc.name);
      const expected = structuredClone(doc.system);
      for (const unlock of expected.unlocks ?? []) unlock.description = "RU " + unlock.description;
      assert.deepEqual(result.system, expected);
      assert.equal(result._id, doc._id);
      assert.equal(result.type, doc.type);
      assert.equal(result.flags.babele.originalName, doc.name);
      assert.deepEqual(doc, before);
    }
  }
  console.error(`${pack} — проверено документов ${docs.length}`);
}
