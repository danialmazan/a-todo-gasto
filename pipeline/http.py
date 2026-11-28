"""Descargas con caché en disco y reintentos.

Los ficheros se guardan en data/raw/<fuente>/<nombre>.
Modo (variable ATG_HTTP_MODE):
- "cache" (por defecto): usa la caché si existe; si no, descarga.
- "refresh": descarga siempre y sobrescribe.
- "offline": nunca descarga; falla si no hay caché.
"""
from __future__ import annotations

import hashlib
import json
import os
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
UA = "Mozilla/5.0 (compatible; a-todo-gasto-data/1.0; datos publicos)"
MODE = os.environ.get("ATG_HTTP_MODE", "cache")


class OfflineMiss(RuntimeError):
    pass


def fetch(source: str, name: str, url: str, mode: str | None = None, timeout: int = 300) -> Path:
    """Devuelve la ruta local del fichero descargado (o en caché)."""
    mode = mode or MODE
    path = RAW / source / name
    if mode != "refresh" and path.exists() and path.stat().st_size > 0:
        return path
    if mode == "offline":
        raise OfflineMiss(f"Sin caché para {url}")
    path.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    err: Exception | None = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                body = r.read()
            if body[:200].lstrip().startswith(b"<?xml") and b"Fault" in body[:400]:
                raise RuntimeError(f"Error de la API: {body[:300]!r}")
            tmp = path.with_suffix(path.suffix + ".part")
            tmp.write_bytes(body)
            tmp.replace(path)
            _log(source, name, url, body)
            return path
        except (urllib.error.URLError, TimeoutError, RuntimeError) as e:  # pragma: no cover - red
            err = e
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"No se pudo descargar {url}: {err}")


def _log(source: str, name: str, url: str, body: bytes) -> None:
    """Registra cada descarga en data/raw/downloads.jsonl (procedencia)."""
    rec = {
        "source": source,
        "file": f"{source}/{name}",
        "url": url,
        "bytes": len(body),
        "sha256": hashlib.sha256(body).hexdigest(),
        "downloaded_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    with (RAW / "downloads.jsonl").open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(rec, ensure_ascii=False) + "\n")
