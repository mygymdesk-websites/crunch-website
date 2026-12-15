import { describe, expect, it } from "vitest";

import type { MgdProduct, MgdProductBranchStock } from "../mgd/types";
import {
  activeFilterCount,
  applyShopFilters,
  brandOptions,
  categoryOptions,
  checkCartLine,
  discountPercent,
  EMPTY_FILTERS,
  findProductBySlug,
  hasDiscount,
  joinNames,
  parseShopFilters,
  productSlug,
  productTitle,
  publicProducts,
  sanitizeFilters,
  shopFiltersToQuery,
  sizeSiblings,
  stockAtGym,
  stockBadge,
  type GymRef,
} from "../shop";

const WEST_BRANCH = "branch-west";
const EAST_BRANCH = "branch-east";

const WEST: GymRef = { slug: "westpark", short_name: "Westpark", mgd_location_id: WEST_BRANCH };
const EAST: GymRef = { slug: "eastside", short_name: "Eastside", mgd_location_id: EAST_BRANCH };
const GYMS = [WEST, EAST];

function product(p: Partial<MgdProduct> & Pick<MgdProduct, "id" | "name">): MgdProduct {
  return {
    description: null,
    category: { id: "c-protein", name: "Protein" },
    price: 1000,
    currency: "INR",
    unit: null,
    sku: null,
    imageUrl: null,
    brand: "MuscleTech",
    size: null,
    inStock: true,
    stockStatus: "in_stock",
    displayOrder: 0,
    ...p,
  } as MgdProduct;
}

function rows(west: MgdProductBranchStock["stockStatus"], east: MgdProductBranchStock["stockStatus"]) {
  return [
    { locationId: WEST_BRANCH, locationName: "Branch W", stockStatus: west },
    { locationId: EAST_BRANCH, locationName: "Branch E", stockStatus: east },
  ];
}

/** The real fixture the live API returns today (15 Dec 2026). */
const LIVE_FIXTURE = product({
  id: "814635e7-c5cd-42bf-864b-60d3cd10094c",
  name: "MuscleTech Whey Ripped 1.81kg",
  description: "Smoke fixture — remove at real client onboarding.",
  sku: "ZZ-WHEY-1KG",
  brand: "ZZ Nutrition",
  size: "1kg",
  price: 4899,
  mrp: 6999,
});

describe("publicProducts — test items never reach the shop", () => {
  it("drops the live ZZ fixture, so today's shop is empty", () => {
    expect(publicProducts([LIVE_FIXTURE])).toEqual([]);
  });

  it("drops each marker on its own: ZZ brand, ZZ- SKU, smoke-fixture description", () => {
    const real = product({ id: "1", name: "Nitro-Tech Whey" });
    expect(publicProducts([real, product({ id: "2", name: "A", brand: "ZZ Nutrition" })])).toEqual([real]);
    expect(publicProducts([real, product({ id: "3", name: "B", sku: "ZZ-1" })])).toEqual([real]);
    expect(
      publicProducts([real, product({ id: "4", name: "C", description: "Smoke fixture" })]),
    ).toEqual([real]);
  });

  it("the fixture's slug resolves to nothing once filtered (→ 404)", () => {
    const slug = productSlug(LIVE_FIXTURE);
    expect(slug).toBe("muscletech-whey-ripped-181kg-1kg-814635e7");
    expect(findProductBySlug([LIVE_FIXTURE], slug)).toBeDefined();
    expect(findProductBySlug(publicProducts([LIVE_FIXTURE]), slug)).toBeUndefined();
  });
});

describe("stock badge — Shop board rules for the selected gym", () => {
  it("in stock here → In stock (Pick up today on the Home teaser)", () => {
    const p = product({ id: "1", name: "Whey", stockByLocation: rows("in_stock", "out_of_stock") });
    expect(stockBadge(p, WEST, GYMS)).toMatchObject({ kind: "in_stock", label: "In stock", orderable: true });
    expect(stockBadge(p, WEST, GYMS, { teaser: true }).label).toBe("Pick up today");
  });

  it("low here → Few left, never an invented count", () => {
    const p = product({ id: "1", name: "Creatine", stockByLocation: rows("low_stock", "in_stock") });
    const badge = stockBadge(p, WEST, GYMS);
    expect(badge).toMatchObject({ kind: "low_stock", label: "Few left", orderable: true });
    expect(badge.label).not.toMatch(/\d/);
  });

  it("out here but in at the other gym → At {other short_name} only", () => {
    const p = product({ id: "1", name: "Gym bag", stockByLocation: rows("out_of_stock", "low_stock") });
    expect(stockBadge(p, WEST, GYMS)).toMatchObject({
      kind: "elsewhere",
      label: "At Eastside only",
      orderable: false,
    });
    // And the other way round, from Eastside.
    const q = product({ id: "2", name: "Straps", stockByLocation: rows("in_stock", "out_of_stock") });
    expect(stockBadge(q, EAST, GYMS).label).toBe("At Westpark only");
  });

  it("out everywhere → Out of stock", () => {
    const p = product({ id: "1", name: "Straps", stockByLocation: rows("out_of_stock", "out_of_stock") });
    expect(stockBadge(p, WEST, GYMS)).toMatchObject({ kind: "out", label: "Out of stock", orderable: false });
  });

  it("without stockByLocation, uses the branch-filtered stockStatus", () => {
    const p = product({ id: "1", name: "Tee", stockStatus: "low_stock" });
    expect(stockAtGym(p, WEST)).toBe("low_stock");
    const out = product({ id: "2", name: "Tee", stockStatus: "out_of_stock", inStock: false });
    // No per-branch data → cannot claim it is at another gym.
    expect(stockBadge(out, WEST, GYMS).kind).toBe("out");
  });

  it("ignores GymDesk branches that are not a site gym", () => {
    const p = product({
      id: "1",
      name: "Bag",
      stockByLocation: [
        { locationId: WEST_BRANCH, locationName: "W", stockStatus: "out_of_stock" },
        { locationId: "branch-unlisted", locationName: "Old", stockStatus: "in_stock" },
      ],
    });
    expect(stockBadge(p, WEST, GYMS).kind).toBe("out");
  });

  it("joins several gym names", () => {
    expect(joinNames(["Eastside"])).toBe("Eastside");
    expect(joinNames(["Eastside", "Northgate"])).toBe("Eastside & Northgate");
    expect(joinNames(["A", "B", "C"])).toBe("A, B & C");
  });
});

describe("price display", () => {
  it("strikes MRP only when it is higher", () => {
    expect(hasDiscount({ price: 4899, mrp: 6999 })).toBe(true);
    expect(hasDiscount({ price: 4899, mrp: 4899 })).toBe(false);
    expect(hasDiscount({ price: 4899, mrp: 3999 })).toBe(false);
    expect(hasDiscount({ price: 4899 })).toBe(false);
  });

  it("derives the % off chip from MRP vs price", () => {
    expect(discountPercent({ price: 4899, mrp: 6999 })).toBe(30);
    expect(discountPercent({ price: 399 })).toBeNull();
  });

  it("adds the size to the title only when the name lacks it", () => {
    expect(productTitle({ name: "Nitro-Tech Whey Protein", size: "1.81 kg" })).toBe(
      "Nitro-Tech Whey Protein 1.81 kg",
    );
    expect(productTitle({ name: "Creatine 250 g", size: "250g" })).toBe("Creatine 250 g");
    // "1.81kg" does not contain the whole token "1kg".
    expect(productTitle({ name: "Whey 1.81kg", size: "1kg" })).toBe("Whey 1.81kg 1kg");
    expect(productTitle({ name: "Shaker bottle", size: null })).toBe("Shaker bottle");
  });
});

describe("URL-driven filters", () => {
  it("parses and serialises round-trip", () => {
    const f = parseShopFilters(
      new URLSearchParams("category=protein,creatine&brand=MuscleTech&stock=in&sort=price-asc&q=whey"),
    );
    expect(f).toEqual({
      q: "whey",
      categories: ["protein", "creatine"],
      brands: ["muscletech"],
      inStock: true,
      sort: "price-asc",
    });
    expect(shopFiltersToQuery(f)).toBe(
      "?category=protein%2Ccreatine&brand=muscletech&stock=in&sort=price-asc&q=whey",
    );
    expect(parseShopFilters(new URLSearchParams(shopFiltersToQuery(f)))).toEqual(f);
  });

  it("defaults: no query string, unknown sort falls back to popular", () => {
    expect(shopFiltersToQuery(EMPTY_FILTERS)).toBe("");
    expect(parseShopFilters({ sort: "cheapest" }).sort).toBe("popular");
    expect(parseShopFilters({ category: ["protein", "apparel"] }).categories).toEqual([
      "protein",
      "apparel",
    ]);
  });

  it("drops values the catalogue does not have and counts active filters", () => {
    const catalogue = [product({ id: "1", name: "Whey" })];
    const f = sanitizeFilters(
      { ...EMPTY_FILTERS, categories: ["protein", "gone"], brands: ["nope"], inStock: true },
      catalogue,
    );
    expect(f.categories).toEqual(["protein"]);
    expect(f.brands).toEqual([]);
    expect(activeFilterCount(f)).toBe(2);
  });

  it("builds facets with counts from the catalogue", () => {
    const catalogue = [
      product({ id: "1", name: "Whey", brand: "MuscleTech" }),
      product({ id: "2", name: "Tee", brand: "Crunch", category: { id: "c2", name: "Apparel" } }),
      product({ id: "3", name: "Iso", brand: "MuscleTech" }),
    ];
    expect(categoryOptions(catalogue)).toEqual([
      { value: "apparel", label: "Apparel", count: 1 },
      { value: "protein", label: "Protein", count: 2 },
    ]);
    expect(brandOptions(catalogue).map((o) => o.value)).toEqual(["crunch", "muscletech"]);
  });
});

describe("applyShopFilters — search, filters, sort, out-of-stock last", () => {
  const whey = product({ id: "whey", name: "Nitro-Tech Whey", price: 4899, stockByLocation: rows("in_stock", "in_stock") });
  const straps = product({
    id: "straps",
    name: "Lifting straps",
    brand: "Crunch",
    category: { id: "c3", name: "Accessories" },
    price: 499,
    stockByLocation: rows("out_of_stock", "out_of_stock"),
  });
  const bag = product({
    id: "bag",
    name: "Gym bag",
    brand: "Crunch",
    category: { id: "c3", name: "Accessories" },
    price: 1499,
    stockByLocation: rows("out_of_stock", "in_stock"),
  });
  const shaker = product({
    id: "shaker",
    name: "Shaker bottle",
    brand: "Crunch",
    category: { id: "c3", name: "Accessories" },
    price: 399,
    stockByLocation: rows("low_stock", "in_stock"),
  });
  const all = [straps, whey, bag, shaker];
  const ids = (list: MgdProduct[]) => list.map((p) => p.id);

  it("popular keeps the API order but sends out-everywhere to the end", () => {
    expect(ids(applyShopFilters(all, EMPTY_FILTERS, WEST, GYMS))).toEqual(["whey", "bag", "shaker", "straps"]);
  });

  it("price sorts keep out-of-stock last", () => {
    expect(ids(applyShopFilters(all, { ...EMPTY_FILTERS, sort: "price-asc" }, WEST, GYMS))).toEqual([
      "shaker",
      "bag",
      "whey",
      "straps",
    ]);
    expect(ids(applyShopFilters(all, { ...EMPTY_FILTERS, sort: "price-desc" }, WEST, GYMS))).toEqual([
      "whey",
      "bag",
      "shaker",
      "straps",
    ]);
  });

  it("'In stock at {gym}' uses the selected gym", () => {
    expect(ids(applyShopFilters(all, { ...EMPTY_FILTERS, inStock: true }, WEST, GYMS))).toEqual([
      "whey",
      "shaker",
    ]);
    expect(ids(applyShopFilters(all, { ...EMPTY_FILTERS, inStock: true }, EAST, GYMS))).toEqual([
      "whey",
      "bag",
      "shaker",
    ]);
  });

  it("searches name and brand; filters by category and brand", () => {
    expect(ids(applyShopFilters(all, { ...EMPTY_FILTERS, q: "whey" }, WEST, GYMS))).toEqual(["whey"]);
    expect(ids(applyShopFilters(all, { ...EMPTY_FILTERS, q: "crunch bag" }, WEST, GYMS))).toEqual(["bag"]);
    expect(
      ids(applyShopFilters(all, { ...EMPTY_FILTERS, categories: ["accessories"] }, WEST, GYMS)),
    ).toEqual(["bag", "shaker", "straps"]);
    expect(ids(applyShopFilters(all, { ...EMPTY_FILTERS, brands: ["muscletech"] }, WEST, GYMS))).toEqual([
      "whey",
    ]);
  });
});

describe("sizeSiblings — a size run is separate products", () => {
  it("groups by name + brand when there are two or more sizes", () => {
    const a = product({ id: "a", name: "Gold Whey", size: "1 kg" });
    const b = product({ id: "b", name: "Gold Whey", size: "2 kg" });
    const c = product({ id: "c", name: "Gold Whey", size: "2 kg", brand: "Other" });
    expect(ids(sizeSiblings(a, [a, b, c]))).toEqual(["a", "b"]);
    expect(sizeSiblings(c, [a, b, c])).toEqual([]);
    expect(sizeSiblings(product({ id: "d", name: "Tee" }), [a, b])).toEqual([]);
  });
  const ids = (list: MgdProduct[]) => list.map((p) => p.id);
});

describe("checkCartLine — price/stock re-check notices", () => {
  const live = product({ id: "p1", name: "Whey", price: 4999, stockByLocation: rows("in_stock", "in_stock") });
  const map = new Map([[live.id, live]]);

  it("flags a price change and totals at the live price", () => {
    const check = checkCartLine({ productId: "p1", snapshot: { price: 4899 } }, map, WEST, GYMS);
    expect(check).toMatchObject({ state: "ok", unitPrice: 4999, priceWas: 4899, blocking: false });
  });

  it("a product no longer listed (or a filtered test item) blocks the order", () => {
    const check = checkCartLine({ productId: "zz", snapshot: { price: 10 } }, map, WEST, GYMS);
    expect(check).toMatchObject({ state: "gone", blocking: true });
  });

  it("out at this gym blocks, and names the gym that has it", () => {
    const outHere = product({ id: "p2", name: "Bag", stockByLocation: rows("out_of_stock", "in_stock") });
    const check = checkCartLine(
      { productId: "p2", snapshot: { price: 1000 } },
      new Map([[outHere.id, outHere]]),
      WEST,
      GYMS,
    );
    expect(check.state).toBe("out");
    expect(check.blocking).toBe(true);
    expect(check.elsewhere.map((g) => g.short_name)).toEqual(["Eastside"]);
  });

  it("an unreachable catalogue never flags lines", () => {
    const check = checkCartLine({ productId: "zz", snapshot: { price: 10 } }, new Map(), WEST, GYMS, true);
    expect(check).toMatchObject({ state: "unchecked", unitPrice: 10, blocking: false });
  });
});
