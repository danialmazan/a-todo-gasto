"""Paso 1: descarga las fuentes oficiales a data/raw y escribe data/sources.lock.json."""
from __future__ import annotations

import json
from datetime import datetime, timezone

from . import eurostat, http, sources

LOCK = http.ROOT / "data" / "sources.lock.json"


def run(mode: str | None = None) -> dict:
    lock: dict = {"generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                  "eurostat": {}, "igae": {}}
    for name, (code, key, desc) in sources.EUROSTAT.items():
        url = sources.eurostat_url(code, key)
        path = http.fetch("eurostat", f"{name}.tsv.gz", url, mode=mode)
        lock["eurostat"][name] = {
            "table": code, "key": key, "description": desc, "url": url,
            "file": str(path.relative_to(http.ROOT)), "bytes": path.stat().st_size,
            "updated": eurostat.updated(code),
        }
        print(f"  eurostat {name}: {path.stat().st_size/1e6:.2f} MB")
    path = http.fetch("eurostat", "cofog99_en.tsv", sources.COFOG_LABELS_EN, mode=mode)
    lock["eurostat"]["cofog99_labels_en"] = {"url": sources.COFOG_LABELS_EN,
                                              "file": str(path.relative_to(http.ROOT))}
    for name, url in sources.IGAE.items():
        path = http.fetch("igae", name, url, mode=mode)
        lock["igae"][name] = {"url": url, "page": sources.IGAE_PAGE,
                              "file": str(path.relative_to(http.ROOT)),
                              "bytes": path.stat().st_size}
        print(f"  igae {name}: {path.stat().st_size/1e6:.2f} MB")
    LOCK.parent.mkdir(parents=True, exist_ok=True)
    LOCK.write_text(json.dumps(lock, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return lock


if __name__ == "__main__":
    run()
