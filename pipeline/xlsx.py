"""Lector mínimo de .xlsx con la biblioteca estándar (sin dependencias)."""
from __future__ import annotations

import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

NS = {
    "m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}
_COL = re.compile(r"[A-Z]+")


class Workbook:
    def __init__(self, path: Path):
        self._z = zipfile.ZipFile(path)
        names = self._z.namelist()
        self._ss: list[str] = []
        if "xl/sharedStrings.xml" in names:
            root = ET.fromstring(self._z.read("xl/sharedStrings.xml"))
            for si in root.findall("m:si", NS):
                self._ss.append("".join(t.text or "" for t in si.iter(f"{{{NS['m']}}}t")))
        wb = ET.fromstring(self._z.read("xl/workbook.xml"))
        rels = ET.fromstring(self._z.read("xl/_rels/workbook.xml.rels"))
        rmap = {r.get("Id"): r.get("Target") for r in rels}
        self.sheets: dict[str, str] = {}
        for s in wb.find("m:sheets", NS):
            tgt = rmap[s.get(f"{{{NS['r']}}}id")].lstrip("/")
            self.sheets[s.get("name")] = tgt if tgt.startswith("xl/") else "xl/" + tgt

    def rows(self, sheet: str) -> list[tuple[int, dict[str, object]]]:
        """Filas como (número, {columna: valor}); números como float, texto como str."""
        out = []
        root = ET.fromstring(self._z.read(self.sheets[sheet]))
        for row in root.iter(f"{{{NS['m']}}}row"):
            cells: dict[str, object] = {}
            for c in row.findall("m:c", NS):
                col = _COL.match(c.get("r")).group()
                v = c.find("m:v", NS)
                t = c.get("t")
                if v is None:
                    inl = c.find("m:is", NS)
                    if inl is not None:
                        cells[col] = "".join(x.text or "" for x in inl.iter(f"{{{NS['m']}}}t"))
                    continue
                val: object = v.text
                if t == "s":
                    val = self._ss[int(v.text)]
                elif t in ("str", "inlineStr"):
                    val = v.text or ""
                else:
                    try:
                        val = float(v.text)
                    except (TypeError, ValueError):
                        pass
                cells[col] = val
            out.append((int(row.get("r")), cells))
        return out
