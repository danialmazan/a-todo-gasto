"""Lectura del xlsx COFOG de IGAE (S13, una hoja por año).

Estructura verificada (edición "SEC 2010. Revisión Estadística 2024", 28/11/2025):
- fila con el año en la columna A (p. ej. "2024(P)") y nombres de división;
- fila de códigos: "01.1" … "Total 01" … ; la columna TOTAL se identifica por su cabecera;
- fila "GASTO TOTAL" (columna B) con el gasto total por grupo/división, en millones de euros;
- hoja "Apéndice" con los nombres oficiales en castellano de divisiones y grupos.
"""
from __future__ import annotations

import re
from pathlib import Path

from .xlsx import Workbook

_GROUP = re.compile(r"^(\d\d)\.(\d)$")
_DIV_TOTAL = re.compile(r"^Total\s+(\d\d)$")
_YEAR = re.compile(r"^(\d{4})")


def code_from_igae(raw: str) -> str | None:
    raw = raw.strip()
    m = _GROUP.match(raw)
    if m:
        return f"GF{m.group(1)}0{m.group(2)}"
    m = _DIV_TOTAL.match(raw)
    if m:
        return f"GF{m.group(1)}"
    if raw.upper() == "TOTAL":
        return "TOTAL"
    return None


def parse(path: Path) -> dict:
    wb = Workbook(path)
    values: dict[str, dict[int, float]] = {}
    provisional: dict[int, bool] = {}
    meta: dict[str, str] = {}
    for sheet in wb.sheets:
        if not re.fullmatch(r"\d{4}", sheet.strip()):
            continue
        rows = wb.rows(sheet)
        year = int(sheet)
        code_row = total_row = head_row = None
        for rn, cells in rows:
            texts = {c: v for c, v in cells.items() if isinstance(v, str)}
            if code_row is None and any(_GROUP.match(v.strip()) for v in texts.values()):
                code_row = cells
            if total_row is None and str(cells.get("B", "")).strip().upper() == "GASTO TOTAL":
                total_row = cells
            a = str(cells.get("A", ""))
            if head_row is None and _YEAR.match(a) and len(cells) > 3:
                head_row = cells
            if a.startswith("Fecha de actualización"):
                meta["updated"] = a.split(":", 1)[1].strip()
            if a.startswith("SEC 2010"):
                meta["edition"] = a.strip()
        if code_row is None or total_row is None or head_row is None:
            raise ValueError(f"Estructura inesperada en la hoja {sheet} de {path.name}")
        if int(_YEAR.match(str(head_row["A"])).group(1)) != year:
            raise ValueError(f"Año de la hoja {sheet} no coincide con la cabecera")
        provisional[year] = "(P)" in str(head_row["A"]).upper()
        cols = {col: code_from_igae(str(v)) for col, v in code_row.items() if isinstance(v, str)}
        for col, v in head_row.items():
            if isinstance(v, str) and code_from_igae(v) == "TOTAL":
                cols[col] = "TOTAL"
        for col, code in cols.items():
            if code is None:
                continue
            val = total_row.get(col)
            if not isinstance(val, float):
                raise ValueError(f"Valor no numérico {code} {year}: {val!r}")
            values.setdefault(code, {})[year] = val
    labels: dict[str, str] = {"TOTAL": "Total"}
    if "Apéndice" in wb.sheets:
        for _rn, cells in wb.rows("Apéndice"):
            a, b = str(cells.get("A", "")).strip(), cells.get("B")
            if not isinstance(b, str):
                continue
            if re.fullmatch(r"\d\d", a):
                labels[f"GF{a}"] = b.strip()
            elif _GROUP.match(a):
                labels[code_from_igae(a)] = b.strip()
    years = sorted(provisional)
    return {"years": years, "provisional": provisional, "values": values,
            "labels_es": labels, **meta}
