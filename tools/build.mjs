import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { compilePack, extractPack } from "@foundryvtt/foundryvtt-cli";
import { makePacks } from "./packs.mjs";

const manifest = JSON.parse(await readFile("module.json", "utf8"));
const packs = makePacks();
const tmp = await mkdtemp(join(tmpdir(), "gumshoe-ru-"));
const stage = join(tmp, "module");

try {
  await mkdir(stage);
  for (const file of [
    "module.json", ...manifest.esmodules, "scripts/presets.mjs", ...manifest.styles,
    ...manifest.languages.map(language => language.path), "NOTICE.md"
  ]) {
    await cp(file, join(stage, file));
  }
  for (const { name, path } of manifest.packs) {
    assert.equal(path, "packs/" + name);
    const input = join(tmp, "src", name);
    const target = join(stage, path);
    const output = join(tmp, "readback", name);
    await mkdir(input, { recursive: true });
    const docs = packs[name];
    for (const doc of docs) {
      await writeFile(join(input, doc._id + ".json"), JSON.stringify(doc), { flag: "wx" });
    }
    await compilePack(input, target);
    await extractPack(target, output);
    const files = await readdir(output);
    assert.equal(files.length, docs.length);
    const expected = new Map(docs.map(doc => [doc._id, doc]));
    for (const file of files) {
      const row = JSON.parse(await readFile(join(output, file), "utf8"));
      assert.deepEqual(row, expected.get(row._id));
      expected.delete(row._id);
    }
    assert.equal(expected.size, 0);
    console.log(`${name} — проверено документов ${docs.length}`);
  }

  const archive = manifest.id + ".zip";
  execFileSync("zip", ["-q", "-r", "-X", join(tmp, archive), ".", "-x", "*/LOCK", "*/LOG", "*/LOG.old"], { cwd: stage });
  await mkdir("dist", { recursive: true });
  await cp(join(tmp, archive), resolve("dist", archive));
  await cp("module.json", "dist/module.json");
} finally {
  await rm(tmp, { recursive: true, force: true });
}
