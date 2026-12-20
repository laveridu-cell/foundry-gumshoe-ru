"""Проверка двух файлов выпуска перед публикацией и после скачивания."""

import argparse
import json
import re
from pathlib import Path
from zipfile import ZipFile


def check(dist, tag):
    source = Path("module.json").read_bytes()
    manifest = json.loads(source)
    version = manifest["version"]
    assert re.fullmatch(r"\d+\.\d+\.\d+", version)
    assert tag is None or tag == f"v{version}", "Тег не соответствует версии модуля"
    assert version == json.loads(Path("package.json").read_bytes())["version"]
    lock = json.loads(Path("package-lock.json").read_bytes())
    assert version == lock["version"] == lock["packages"][""]["version"]
    assert (dist / "module.json").read_bytes() == source, "Манифест выпуска отличается от исходного"
    assert manifest["id"] == "foundry-gumshoe-ru"
    releases = "https://github.com/laveridu-cell/foundry-gumshoe-ru/releases"
    archive = "foundry-gumshoe-ru.zip"
    assert manifest["manifest"] == f"{releases}/latest/download/module.json"
    assert manifest["download"] == f"{releases}/download/v{version}/{archive}"

    with ZipFile(dist / archive) as package:
        assert package.testzip() is None
        files = [entry.filename for entry in package.infolist() if not entry.is_dir()]
        assert len(files) == len(set(files)), "Повторяющиеся пути в ZIP"
        remaining = set(files)
        for path in [
            "module.json", "NOTICE.md", "scripts/presets.mjs", *manifest["esmodules"],
            *manifest["styles"], *(lang["path"] for lang in manifest["languages"])
        ]:
            assert package.read(path) == Path(path).read_bytes(), path
            remaining.remove(path)
        for pack in manifest["packs"]:
            folder = pack["path"] + "/"
            db = {path for path in remaining if path.startswith(folder)}
            assert any(path.endswith(".ldb") for path in db), folder
            current = package.read(folder + "CURRENT").decode().strip()
            assert folder + current in db
            for path in db:
                assert re.fullmatch(r"CURRENT|MANIFEST-\d+|\d+\.(ldb|log)", path[len(folder):]), path
            remaining -= db
        assert not remaining, remaining
    print(f"v{version} — проверены ссылки, манифесты и содержимое ZIP")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Для проверки запустите Python без флага -O")
    parser = argparse.ArgumentParser()
    parser.add_argument("--tag")
    parser.add_argument("--dist", type=Path, default=Path("dist"))
    args = parser.parse_args()
    check(args.dist, args.tag)
