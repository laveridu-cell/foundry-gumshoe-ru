"""Проверка прототипа по внешней копии исходников investigator 10.133."""

import json
import re
import subprocess
import sys
from pathlib import Path

import jsonschema
import yaml


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def validate(root):
    assert read(root / "public/system.json")["version"] == "10.133"
    schema = read(root / "packages/investigator-fvtt-types/schemas/preset-v1.schema.json")
    en = read(root / "public/lang/en.json")
    ru = read(Path("lang/ru.json"))
    for key, text in ru.items():
        assert key in en and text.strip(), key
        assert sorted(re.findall(r"\{[^{}]+\}", text)) == sorted(re.findall(r"\{[^{}]+\}", en[key])), key
    print(f"Ключи и параметры — {len(ru)} из {len(en)}")

    script = """
        import {makePreset, groups} from "./scripts/presets.mjs";
        import {makePacks} from "./tools/packs.mjs";
        console.log(JSON.stringify({basic:makePreset("basic"),nba:makePreset("nba"),packs:makePacks(),groups}));
    """
    data = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", script]))
    for kind in ("basic", "nba"):
        jsonschema.validate(data[kind], schema)
        print(f"PresetV1 — {kind}")

    for pack, source in (
        ("nba", "niceBlackAgentsAbilities"),
        ("nba-npc", "niceBlackAgentsNPCAbilities"),
        ("basic-npc", "opponentAbilities"),
    ):
        docs = {d["_id"]: d for d in data["packs"][pack]}
        for path in (root / "src/packs" / source).glob("*.yml"):
            original = yaml.safe_load(path.read_text(encoding="utf-8"))
            translated = docs.pop(original["_id"])
            assert original["type"] == translated["type"], path
            assert original["img"].lstrip("/") == translated["img"], path
            before, after = original["system"], translated["system"]
            # Старые дубли полей и пустые заметки нормализованы к схеме 10.133.
            for field in ("img", "type", "category"):
                before.pop(field, None)
            assert not before["notes"]["source"] and not before["notes"]["html"]
            before["notes"] = ""
            if "categoryId" in before:
                before["categoryId"] = data["groups"][before["categoryId"]]
            if "ability" in before:
                before["ability"] = {"Scuffling": "Драка", "Shooting": "Стрельба"}[before["ability"]]
            for obj in (before, after):
                for unlock in obj.get("unlocks", []):
                    assert unlock.pop("description").strip(), path
            assert before == after, (path, before, after)
        assert not docs, list(docs)
        print(f"Документы и механические поля — {source}")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Для проверки запустите Python без флага -O")
    validate(Path(sys.argv[1]))
