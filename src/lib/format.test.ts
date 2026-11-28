import { describe, expect, it } from "vitest";
import { eur, eurM, num, pct, pp, signed } from "./format";
import { readParam, writeParam } from "./url";

describe("format", () => {
  it("groups thousands, including four-digit numbers", () => {
    expect(num(15286.2, "es")).toBe("15.286");
    expect(num(15286.2, "en")).toBe("15,286");
    expect(num(725001, "es")).toBe("725.001");
    expect(num(45.353, "es", 1)).toBe("45,4");
    expect(num(45.353, "en", 1)).toBe("45.4");
    expect(num(-1234.5, "es", 1)).toBe("−1.234,5");
  });
  it("distinguishes percent from percentage points", () => {
    expect(pct(45.35, "es")).toBe("45,4 %");
    expect(pct(45.35, "en")).toBe("45.4%");
    expect(pp(1.26, "es")).toBe("+1,3 p.p.");
    expect(pp(-0.5, "en")).toBe("−0.5 pp");
    expect(signed(0, "es")).toBe("±0,0");
  });
  it("formats euros by language", () => {
    expect(eurM(725001, "es")).toBe("725.001 M€");
    expect(eurM(725001, "en", "short")).toBe("€725.0bn");
    expect(eurM(92551, "es", "short")).toBe("92,6 mil M€");
    expect(eur(40.53, "es", 2)).toBe("40,53 €");
  });
});

describe("url params", () => {
  it("reads and writes without losing other params", () => {
    const s = writeParam("?anio=2024&m=real", "cat", "GF07");
    expect(readParam(s, "cat")).toBe("GF07");
    expect(readParam(s, "anio")).toBe("2024");
    expect(writeParam("?cat=GF07", "cat", null)).toBe("");
  });
});
