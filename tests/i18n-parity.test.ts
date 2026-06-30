// Mirrors scripts/check-i18n-parity.mjs as a unit test: ja/en must share the
// exact key set with no empty values (CI also runs the script).
import ja from "../messages/ja.json";
import en from "../messages/en.json";

type Catalog = Record<string, unknown>;

function flatten(obj: Catalog, prefix = ""): [string, unknown][] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === "object"
      ? flatten(v as Catalog, key)
      : ([[key, v]] as [string, unknown][]);
  });
}

const jaMap = new Map(flatten(ja as Catalog));
const enMap = new Map(flatten(en as Catalog));

describe("i18n parity", () => {
  it("has identical key sets in ja and en", () => {
    const jaKeys = [...jaMap.keys()].sort();
    const enKeys = [...enMap.keys()].sort();
    expect(jaKeys).toEqual(enKeys);
  });

  it("has no empty values", () => {
    for (const [loc, map] of [
      ["ja", jaMap],
      ["en", enMap],
    ] as const) {
      for (const [key, value] of map) {
        if (String(value).trim() === "") {
          throw new Error(`${loc}.${key} should not be empty`);
        }
      }
    }
  });
});
