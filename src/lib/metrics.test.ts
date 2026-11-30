import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Spain } from "../data";
import { SpainSeries } from "./metrics";
import { groupSmall, layout } from "./sankey";

const spain = JSON.parse(readFileSync(new URL("../../public/data/spain.json", import.meta.url), "utf8")) as Spain;
const csv = readFileSync(new URL("../../public/data/csv/espana_gasto_cofog.csv", import.meta.url), "utf8").trim().split(/\r?\n/);
const header = csv[0].split(",");
const rows = csv.slice(1).map((l) => l.split(","));

describe("metrics match the Python pipeline", () => {
  const s = new SpainSeries(spain);
  const metrics = ["real", "pct_gdp", "real_pc", "nominal", "nominal_pc", "pct_total", "pps_pc"] as const;
  it.each([["TOTAL", 2024], ["GF07", 2019], ["GF1002", 1995], ["GF10", 2008]])("%s %i", (code, year) => {
    const row = rows.find((r) => r[0] === String(year) && r[1] === code)!;
    expect(row).toBeTruthy();
    for (const m of metrics) {
      const expected = Number(row[header.indexOf(m)]);
      const got = s.value(code as string, year as number, m)!;
      expect(got).toBeCloseTo(expected, m === "pct_gdp" || m === "pct_total" ? 2 : 0);
    }
  });
  it("real equals nominal in the base year when available", () => {
    const y = 2025;
    if (s.years.includes(y)) expect(s.value("TOTAL", y, "real")).toBeCloseTo(s.value("TOTAL", y, "nominal")!, 6);
  });
});

describe("sankey layout", () => {
  const items = [{ code: "A", value: 60 }, { code: "B", value: 30 }, { code: "C", value: 10 }];
  const o = { width: 700, height: 400, nodeW: 12, gap: 10, scale: 1, x0: 0, x1: 300, x2: 560 };
  it("division nodes are proportional and stack with gaps", () => {
    const { nodes } = layout(items, null, o);
    const [a, b, c] = nodes.slice(1);
    expect(a.h / b.h).toBeCloseTo(2);
    expect(b.y).toBeCloseTo(a.y + a.h + 10);
    expect(c.y + c.h - a.y).toBeCloseTo(400);
  });
  it("scale shrinks the total", () => {
    const full = layout(items, null, o).nodes[0].h;
    expect(layout(items, null, { ...o, scale: 0.5 }).nodes[0].h).toBeCloseTo(full / 2);
  });
  it("expanding a division adds its groups", () => {
    const { nodes, ribbons } = layout(items, { code: "B", groups: [{ code: "B1", value: 20 }, { code: "B2", value: 10 }] }, o);
    expect(nodes.map((n) => n.code)).toContain("B2");
    expect(ribbons.filter((r) => r.from === "B")).toHaveLength(2);
  });
  it("groups small items into Otros, but not a single one", () => {
    const g = [{ code: "x", value: 90 }, { code: "y", value: 9 }, { code: "z", value: 0.5 }, { code: "w", value: 0.5 }];
    expect(groupSmall(g).shown.map((d) => d.code)).toEqual(["x", "y", "OTHERS"]);
    expect(groupSmall(g.slice(0, 3)).shown.map((d) => d.code)).toEqual(["x", "y", "z"]);
  });
});

import { decompose } from "./change";
import { TRANSITION_YEARS, yearPos } from "./timeline";

describe("change decomposition", () => {
  it("handles opposite signs: contributions can exceed 100 % or be negative", () => {
    const r = decompose({ a: 100, b: 100 }, { a: 130, b: 80 });
    expect(r.delta).toBe(10);
    expect(r.rows.find((x) => x.code === "a")!.shareOfChange).toBeCloseTo(300);
    expect(r.rows.find((x) => x.code === "b")!.shareOfChange).toBeCloseTo(-200);
    expect(r.rows.reduce((s, x) => s + x.shareOfChange!, 0)).toBeCloseTo(100);
    expect(r.rows.reduce((s, x) => s + x.pp!, 0)).toBeCloseTo(r.rel!);
  });
  it("hides shares of change when the total barely moves", () => {
    const r = decompose({ a: 100, b: 100 }, { a: 150, b: 51 });
    expect(r.nearZero).toBe(true);
    expect(r.rows.every((x) => x.shareOfChange === null)).toBe(true);
    expect(r.rows[0].pp).toBeCloseTo(25);
  });
});

describe("timeline", () => {
  it("places dates within the year and marks transition years", () => {
    expect(yearPos("2018-01-01")).toBe(2018);
    expect(yearPos("2018-07-02")).toBeCloseTo(2018.5, 1);
    expect(TRANSITION_YEARS).toEqual([1996, 2004, 2011, 2018]);
  });
});

import type { Europe, Meta } from "../data";
import { EuropeSeries, profileDistance } from "./europe";
import { DIVISIONS } from "./cofog";

describe("europe series", () => {
  const eu = JSON.parse(readFileSync(new URL("../../public/data/europe.json", import.meta.url), "utf8")) as Europe;
  const meta = JSON.parse(readFileSync(new URL("../../public/data/meta.json", import.meta.url), "utf8")) as Meta;
  const s = new EuropeSeries(eu, meta.geos);
  it("Eurostat Spain matches IGAE Spain (exact before the last common year, ≤0.5 % in it)", () => {
    const e = (y: number) => eu.geos.ES.nominal.TOTAL[eu.years.indexOf(y)];
    const esLast = Math.max(...eu.years.filter((y) => e(y) != null));
    const last = Math.min(esLast, spain.years[spain.years.length - 1]);
    const i = (y: number) => spain.nominal.TOTAL[spain.years.indexOf(y)];
    for (let y = 1999; y < last; y++) expect(e(y)).toBe(i(y));
    // El último año común puede estar revisado en IGAE y aún no en Eurostat.
    expect(Math.abs(e(last)! / i(last)! - 1)).toBeLessThan(0.005);
  });
  it("ranking excludes aggregates, sorts descending and never turns missing into zero", () => {
    const r = s.ranking("TOTAL", 2024, "pct_gdp");
    expect(r.ok.map((x) => x.geo)).not.toContain("EU27_2020");
    for (let i = 1; i < r.ok.length; i++) expect(r.ok[i - 1].v).toBeGreaterThanOrEqual(r.ok[i].v);
    expect(r.agg).toBeCloseTo(48.83, 1);
    expect(r.ok.every((x) => x.v > 0)).toBe(true);
  });
  it("index is 100 in the base year", () => {
    expect(s.value("DE", "TOTAL", 2010, "index", 2010)).toBeCloseTo(100);
  });
  it("profile distance is zero with itself and symmetric", () => {
    expect(profileDistance(s, "ES", "ES", 2024, DIVISIONS)).toBe(0);
    expect(profileDistance(s, "ES", "FR", 2024, DIVISIONS)).toBeCloseTo(profileDistance(s, "FR", "ES", 2024, DIVISIONS)!);
  });
  it("finds a common reference year", () => {
    expect(s.commonYear("TOTAL")).toBe(meta.europe.reference_year);
  });
});

import { ols } from "./context";

describe("ols", () => {
  it("recovers a perfect line", () => {
    const r = ols([1, 2, 3, 4, 5].map((x) => ({ x, y: 2 + 3 * x })))!;
    expect(r.a).toBeCloseTo(2);
    expect(r.b).toBeCloseTo(3);
    expect(r.r2).toBeCloseTo(1);
  });
  it("refuses tiny samples", () => {
    expect(ols([{ x: 1, y: 1 }, { x: 2, y: 2 }])).toBeNull();
  });
});

import type { Context } from "../data";
import { insightChange, insightContext, insightEurope, insightWhat } from "./insights";

describe("insights", () => {
  const meta = JSON.parse(readFileSync(new URL("../../public/data/meta.json", import.meta.url), "utf8")) as Meta;
  const eu = JSON.parse(readFileSync(new URL("../../public/data/europe.json", import.meta.url), "utf8")) as Europe;
  const ctx = JSON.parse(readFileSync(new URL("../../public/data/context.json", import.meta.url), "utf8")) as Context;
  const s = new SpainSeries(spain);
  const e = new EuropeSeries(eu, meta.geos);
  const causal = /(debido a|porque|gracias a|culpa|because|due to|thanks to)/i;
  const evaluative = /(mejor|peor|excesiv|insuficiente|despilfarr|better|worse|excessive|wasteful)/i;
  it.each(["es", "en"] as const)("A, B, C and D produce neutral sentences in %s", (l) => {
    const texts = [
      insightWhat(s, meta.categories, 2024, l),
      insightChange(s, meta.categories, 2019, 2024, "real", l),
      insightChange(s, meta.categories, 2010, 2014, "real", l),
      insightChange(s, meta.categories, 2019, 2024, "pct_gdp", l),
      insightEurope(e, meta.categories, meta.geos, "TOTAL", 2024, l),
      insightEurope(e, meta.categories, meta.geos, "GF07", 2024, l),
      insightContext(e, ctx, meta.categories, "GF10", "pop65", 2024, l),
    ];
    for (const t of texts) {
      expect(t.length).toBeGreaterThan(30);
      expect(t).not.toMatch(causal);
      expect(t).not.toMatch(evaluative);
      expect(t).not.toMatch(/NaN|undefined|null/);
    }
  });
  it("describes a falling total as a fall", () => {
    expect(insightChange(s, meta.categories, 2010, 2014, "real", "es")).toMatch(/de la caída/);
  });
  it("uses percentage points for shares", () => {
    expect(insightEurope(e, meta.categories, meta.geos, "TOTAL", 2024, "es")).toMatch(/p\.p\./);
  });
});

import { groupDef } from "./cofogGroups";

describe("group definitions", () => {
  it("every published group (except inter-government transfers) has a definition in both languages", () => {
    const meta = JSON.parse(readFileSync(new URL("../../public/data/meta.json", import.meta.url), "utf8")) as Meta;
    const groups = meta.categories.filter((c) => c.level === 2);
    expect(groups.length).toBeGreaterThan(60);
    const missing = groups.filter((g) => !groupDef(g.code, "es") || !groupDef(g.code, "en")).map((g) => `${g.code} ${g.es}`);
    expect(missing).toEqual([]);
  });
});
