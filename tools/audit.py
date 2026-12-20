"""Сравнить релиз investigator, исходники того же тега и архив ru-ru без распаковки ZIP."""

import argparse
import hashlib
import json
import re
import subprocess
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

import yaml


PACKS = (
    "srdAbilities",
    "srdWeapons",
    "opponentAbilities",
    "niceBlackAgentsAbilities",
    "niceBlackAgentsNPCAbilities",
)


def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Повторный ключ JSON {key!r}")
        result[key] = value
    return result


def read(data):
    return json.loads(data, object_pairs_hook=unique)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def tokens(value):
    return sorted(re.findall(r"\{[^{}]+\}", value))


def compare_ui(en, ru):
    present = {k for k in en if ru.get(k, "").strip()}
    missing = sorted(en.keys() - present)
    return {
        "total": len(en),
        "present": len(present),
        "missing_count": len(missing),
        "missing_with_tokens": sum(bool(tokens(en[k])) for k in missing),
        "missing": missing,
        "different_tokens": sorted(k for k in present if tokens(en[k]) != tokens(ru[k])),
        "same_text": sorted(k for k in present if en[k] == ru[k]),
        "whitespace": sorted(k for k in present if ru[k] != ru[k].strip()),
    }


def compare_pack(root, name, ids, phen):
    filename = f"investigator.{name}.json"
    entries = read((root / "babele-sources" / filename).read_bytes())["entries"]
    files = sorted((root / "src/packs" / name).glob("*.yml"))
    docs = [yaml.safe_load(path.read_text(encoding="utf-8")) for path in files]
    if not docs or len(docs) != len(ids) or {d["_id"]: d["name"] for d in docs} != ids:
        raise ValueError(f"{name} — проверьте YAML и babele-sources/ids.json")
    if len(entries) != len(docs) or set(entries) != set(ids.values()):
        raise ValueError(f"{name} — состав библиотеки не совпадает с выгрузкой Babele")

    path = f"ru-ru/compendium/investigator/{filename}"
    ru = read(phen.read(path))["entries"] if path in phen.namelist() else {}
    names = defaultdict(list)
    missing, same, unlocks = [], [], []
    for doc in docs:
        key, system = doc["name"], doc["system"]
        if entries[key].get("category") != system.get("categoryId"):
            raise ValueError(f"{name} — проверьте категорию {key}")
        # В Babele 2.9.1 совпадение по _id приоритетнее совпадения по name.
        entry = ru.get(doc["_id"], ru.get(key, {}))
        translated = entry.get("name", "").strip()
        if translated:
            names[doc["type"], translated].append(key)
            if translated == key:
                same.append(key)
        else:
            missing.append(key)
        for unlock in system.get("unlocks", []):
            unlocks.append({"item": key, "_id": doc["_id"], **unlock})
    result = {
        "total": len(docs),
        "present": len(docs) - len(missing),
        "missing": sorted(missing),
        "same_text": sorted(same),
        "same_type_and_name": [
            {"type": kind, "name": label, "items": sorted(items)}
            for (kind, label), items in sorted(names.items()) if len(items) > 1
        ],
        "unlocks": unlocks,
    }
    return result, {"docs": docs, "ru": ru}


def audit(args):
    with ZipFile(args.system) as system, ZipFile(args.phenomen) as phen:
        manifest = read(system.read("system.json"))
        source = read((args.source / "public/system.json").read_bytes())
        module = read(phen.read("ru-ru/module.json"))
        if manifest["id"] != "investigator" or module["id"] != "ru-ru":
            raise ValueError("Ожидались архивы investigator и ru-ru")
        if source["version"] != manifest["version"] or source["packs"] != manifest["packs"]:
            raise ValueError("Релиз и исходники investigator не совпадают")
        en = read(system.read("lang/en.json"))
        if en != read((args.source / "public/lang/en.json").read_bytes()):
            raise ValueError("Словари английского языка релиза и исходников различаются")
        extra = read(system.read("lang/moribundWorld/en.json"))
        ru = read(phen.read("ru-ru/i18n/systems/investigator.json"))
        packs = {pack["name"] for pack in manifest["packs"]}
        ids = read((args.source / "babele-sources/ids.json").read_bytes())
        report = {
            "investigator": manifest["version"],
            "investigator_sha256": digest(args.system),
            "ru-ru": module["version"],
            "ru-ru_sha256": digest(args.phenomen),
            "ui": compare_ui(en, ru),
            "extra_ru": sorted(ru.keys() - en.keys() - extra.keys()),
            "moribund_only": compare_ui({k: v for k, v in extra.items() if k not in en}, ru),
            "pack_count": len(packs),
            "packs": {},
        }
        inputs = {}
        for name in PACKS:
            if name not in packs:
                raise ValueError(f"Нет библиотеки {name}")
            report["packs"][name], inputs[name] = compare_pack(args.source, name, ids[name], phen)
    if args.babele:
        script = Path(__file__).with_name("probe-babele.mjs")
        subprocess.run(["node", script, args.babele], input=json.dumps(inputs), text=True, check=True)
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Каталог исходников gumshoe-fvtt")
    parser.add_argument("system", type=Path, help="Архив investigator.zip")
    parser.add_argument("phenomen", type=Path, help="Архив ru-ru.zip для Foundry 14")
    parser.add_argument("--babele", type=Path, help="Каталог исходников Babele 2.9.1 для проверки сопоставления")
    print(json.dumps(audit(parser.parse_args()), ensure_ascii=False, indent=2))
