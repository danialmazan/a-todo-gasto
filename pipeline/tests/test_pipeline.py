from __future__ import annotations

import gzip
import json
import tempfile
import unittest
from pathlib import Path

from pipeline import build, eurostat, igae, metrics

ROOT = Path(__file__).resolve().parents[2]
RAW_IGAE = ROOT / "data" / "raw" / "igae" / "COFOG_A_AAPP.xlsx"
PUBLIC = ROOT / "public" / "data"


class TestMetrics(unittest.TestCase):
    def test_rebase_sets_base_to_100_and_keeps_growth(self):
        idx = {2020: 100.0, 2024: 117.558, 2025: 121.141}
        r = metrics.rebase(idx, 2025)
        self.assertAlmostEqual(r[2025], 100.0)
        self.assertAlmostEqual(r[2024] / r[2020], idx[2024] / idx[2020])

    def test_rebase_requires_base_year(self):
        with self.assertRaises(ValueError):
            metrics.rebase({2024: 1.0}, 2025)

    def test_metrics_formulas(self):
        nominal = {2024: 100.0, 2025: 110.0}
        total = {2024: 400.0, 2025: 440.0}
        gdp = {2024: 1000.0, 2025: 1100.0}
        defl = {2024: 95.0, 2025: 100.0}
        pop = {2024: 1_000_000.0, 2025: 1_000_000.0}
        ppp = {2024: 0.9, 2025: 0.9}
        m = metrics.metrics_for(nominal, total, gdp, defl, pop, ppp)
        self.assertAlmostEqual(m["real"][2025], m["nominal"][2025])  # año base
        self.assertAlmostEqual(m["real"][2024], 100.0 * 100 / 95)
        self.assertAlmostEqual(m["pct_gdp"][2024], 10.0)
        self.assertAlmostEqual(m["pct_total"][2024], 25.0)
        self.assertAlmostEqual(m["nominal_pc"][2024], 100.0)  # 100 M / 1 M personas
        self.assertAlmostEqual(m["pps_pc"][2024], 100.0 / 0.9)

    def test_missing_inputs_produce_no_value(self):
        m = metrics.metrics_for({2024: 1.0}, {}, {}, {}, {}, {})
        self.assertEqual(m["nominal"], {2024: 1.0})
        for k in ("real", "pct_gdp", "real_pc", "nominal_pc", "pct_total", "pps_pc"):
            self.assertEqual(m[k], {}, k)

    def test_contributions_opposite_signs(self):
        c = metrics.contributions({"a": 100, "b": 100}, {"a": 130, "b": 80})
        self.assertAlmostEqual(c["delta"], 10)
        self.assertAlmostEqual(c["categories"]["a"]["share_of_change"], 3.0)   # 300 %
        self.assertAlmostEqual(c["categories"]["b"]["share_of_change"], -2.0)  # -200 %
        self.assertAlmostEqual(sum(x["share_of_change"] for x in c["categories"].values()), 1.0)
        self.assertAlmostEqual(sum(x["pp"] for x in c["categories"].values()), 5.0)

    def test_contributions_near_zero_hides_shares(self):
        c = metrics.contributions({"a": 100, "b": 100}, {"a": 150, "b": 51})
        self.assertTrue(c["near_zero"])
        self.assertIsNone(c["categories"]["a"]["share_of_change"])
        self.assertAlmostEqual(c["categories"]["a"]["pp"], 25.0)


class TestEurostatParser(unittest.TestCase):
    def test_parse_flags_and_missing(self):
        txt = ("freq,unit,geo\\TIME_PERIOD\t2023 \t2024 \t2025 \n"
               "A,MIO_NAC,ES\t680225.0 \t725001.0 p\t: \n"
               "A,MIO_NAC,FR\t: m\t1.5 b\t: \n")
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "t.tsv.gz"
            with gzip.open(p, "wt", encoding="utf-8") as fh:
                fh.write(txt)
            t = eurostat.parse_tsv(p)
        self.assertEqual(t.dims, ["unit", "geo"])
        self.assertEqual(t.get(unit="MIO_NAC", geo="ES")[2024], (725001.0, "p"))
        self.assertNotIn(2025, t.get(unit="MIO_NAC", geo="ES"))
        self.assertEqual(t.get(unit="MIO_NAC", geo="FR")[2023], (None, "m"))
        self.assertEqual(t.values(unit="MIO_NAC", geo="FR"), {2024: 1.5})


class TestIgae(unittest.TestCase):
    def test_code_mapping(self):
        self.assertEqual(igae.code_from_igae("01.1"), "GF0101")
        self.assertEqual(igae.code_from_igae("10.9"), "GF1009")
        self.assertEqual(igae.code_from_igae("Total 07"), "GF07")
        self.assertEqual(igae.code_from_igae("\nTOTAL"), "TOTAL")
        self.assertIsNone(igae.code_from_igae("Índice"))

    @unittest.skipUnless(RAW_IGAE.exists(), "requiere data/raw (python3 -m pipeline.build)")
    def test_parse_real_file(self):
        d = igae.parse(RAW_IGAE)
        self.assertEqual(d["years"][0], 1995)
        self.assertEqual(len(d["values"]), 80)  # TOTAL + 10 divisiones + 69 grupos
        self.assertEqual(d["values"]["TOTAL"][2023], 680225.0)
        self.assertEqual(d["values"]["GF07"][2023], 98630.0)
        self.assertEqual(d["values"]["TOTAL"][1995], 203062.0)  # peseta a 166,386
        self.assertTrue(d["provisional"][max(d["years"])])
        self.assertEqual(d["labels_es"]["GF1002"], "Edad avanzada")


class TestExport(unittest.TestCase):
    def test_csv_safe(self):
        self.assertEqual(build.csv_safe("=1+1"), "'=1+1")
        self.assertEqual(build.csv_safe("Salud"), "Salud")
        self.assertEqual(build.csv_safe(-3.5), -3.5)

    @unittest.skipUnless((PUBLIC / "spain.json").exists(), "requiere export")
    def test_spain_json_consistency(self):
        s = json.loads((PUBLIC / "spain.json").read_text(encoding="utf-8"))
        n = s["nominal"]
        self.assertNotIn("GF0108", n)
        for i, _y in enumerate(s["years"]):
            divs = sum(n[f"GF{k:02d}"][i] for k in range(1, 11))
            self.assertAlmostEqual(divs, n["TOTAL"][i], delta=1.5)
        base = s["macro"]["years"].index(2025)
        self.assertAlmostEqual(s["macro"]["deflator"][base], 100.0)

    @unittest.skipUnless((PUBLIC / "meta.json").exists(), "requiere export")
    def test_meta_has_no_uk_and_has_eu27(self):
        m = json.loads((PUBLIC / "meta.json").read_text(encoding="utf-8"))
        codes = {g["code"] for g in m["geos"]}
        self.assertIn("EU27_2020", codes)
        self.assertNotIn("UK", codes)
        self.assertEqual(m["validation"]["failed"], 0)


if __name__ == "__main__":
    unittest.main()
