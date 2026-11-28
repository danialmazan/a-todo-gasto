"""Lectura de TSV de Eurostat (SDMX 2.1, comprimido) a una estructura simple.

Cada serie se indexa por su clave (tupla de dimensiones, sin 'freq') y contiene
{año: (valor | None, flags)}. Un valor ausente (':') con flag se conserva como None.
"""
from __future__ import annotations

import gzip
import json
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path

from .http import UA
from .sources import EUROSTAT_META

Obs = tuple  # (float | None, str)


@dataclass
class Table:
    dims: list[str]
    years: list[int]
    series: dict[tuple, dict[int, Obs]] = field(default_factory=dict)

    def get(self, **sel) -> dict[int, Obs]:
        key = tuple(sel[d] for d in self.dims)
        return self.series.get(key, {})

    def values(self, **sel) -> dict[int, float]:
        return {y: v for y, (v, _f) in self.get(**sel).items() if v is not None}


def parse_tsv(path: Path) -> Table:
    opener = gzip.open if path.suffix == ".gz" else open
    with opener(path, "rt", encoding="utf-8") as fh:
        header = fh.readline().rstrip("\n").split("\t")
        dims = header[0].split("\\")[0].split(",")
        years = [int(h.strip()) for h in header[1:]]
        drop_freq = dims[0] == "freq"
        t = Table(dims=dims[1:] if drop_freq else dims, years=years)
        for line in fh:
            parts = line.rstrip("\n").split("\t")
            key = tuple(parts[0].split(","))
            if drop_freq:
                key = key[1:]
            obs: dict[int, Obs] = {}
            for y, cell in zip(years, parts[1:]):
                cell = cell.strip()
                if not cell:
                    continue
                if cell.startswith(":"):
                    flag = cell[1:].strip()
                    if flag:
                        obs[y] = (None, flag)
                    continue
                bits = cell.split(" ", 1)
                obs[y] = (float(bits[0]), bits[1].strip() if len(bits) > 1 else "")
            if obs:
                t.series[key] = obs
    return t


def updated(code: str) -> str | None:
    """Marca 'updated' de la tabla en Eurostat (consulta mínima JSON-stat)."""
    url = f"{EUROSTAT_META}/{code}?geo=ES&lastTimePeriod=1&lang=EN"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r).get("updated")
    except Exception:  # pragma: no cover - red
        return None
