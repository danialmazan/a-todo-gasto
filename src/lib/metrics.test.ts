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
