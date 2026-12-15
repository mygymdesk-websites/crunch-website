import type { MgdProduct, StockStatus } from "@/lib/mgd/types";
import { isTestItem } from "@/lib/schedule";
import type { SiteLocation } from "@/lib/supabase/types";

/**
 * Website-side shop constants and helpers.
 *
 * Everything about a PRODUCT now comes from `GET /website-products`. What
 * lives here is what the API does not own: the website's shipping rate, how a
 * product becomes a URL, the stock badge rules from the Shop board, and the
 * URL-driven filter state of /shop. All pure, so they are unit-tested.
 */

/** Flat shipping rate quoted on the shop. Website-side policy. */
export const SHIPPING_FLAT_RATE = 79;

/**
 * Kept for compatibility only — nothing on the site adds GST on top any more.
 *
 * `product.price` is the all-in charged amount (tax handling included) and the
 * order endpoint charges exactly the sum of those lines, so every total is
 * shown "incl. GST". The API carries no per-product tax rate (supplements and
 * apparel differ), so no GST figure is computed from this either.
 */
export const GST_RATE = 0.18;

/** The gym fields the stock rules need. */
export type GymRef = Pick<SiteLocation, "slug" | "short_name" | "mgd_location_id">;

// ---------------------------------------------------------------------------
// Catalogue hygiene + URLs
// ---------------------------------------------------------------------------

/**
 * The public catalogue: test fixtures removed (brand "ZZ Nutrition", SKU
 * "ZZ-…", "smoke fixture" descriptions — client fix list). Every shop surface
 * reads through this, so a fixture can never be listed, opened or re-checked
 * into a cart.
 */
export function publicProducts(products: MgdProduct[]): MgdProduct[] {
  return products.filter((p) => !isTestItem(p));
}

/**
 * A stable, readable URL for a product.
 *
 * MyGymDesk has no slug field, and there is no variant engine — a size run is
 * separate products, so name alone is not unique ("Training Tee" in M and L).
 * Name + size + a short id suffix is readable and collision-proof without
 * having to scan the catalogue for clashes.
 */
export function productSlug(product: MgdProduct): string {
  const base = [product.name, product.size]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60)
    .replace(/-+$/, "");

  return `${base}-${product.id.replace(/-/g, "").slice(0, 8)}`;
}

/** Resolve a slug back to a product. */
export function findProductBySlug(
  products: MgdProduct[],
  slug: string,
): MgdProduct | undefined {
  return products.find((p) => productSlug(p) === slug);
}

/** "Protein & Recovery" → "protein-recovery". Used for filter URLs. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, " ")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * The card / page title: the product name, plus its size when the name does
 * not already carry it ("Nitro-Tech Whey Protein" + "1.81 kg").
 */
export function productTitle(product: Pick<MgdProduct, "name" | "size">): string {
  const name = product.name.trim();
  const size = product.size?.trim();
  if (!size) return name;
  // "250 g" and "250g" are the same size; other spacing is kept as a boundary.
  const squash = (s: string) =>
    s.toLowerCase().replace(/\s+/g, " ").replace(/(\d)\s+(?=[a-z])/g, "$1");
  const n = squash(name);
  const s = squash(size);
  // A whole-token match only: "1.81kg" must not count as containing "1kg".
  const at = n.lastIndexOf(s);
  const before = at > 0 ? n[at - 1] : "";
  const after = n[at + s.length] ?? "";
  const whole = at >= 0 && !/[\w.]/.test(before) && !/\w/.test(after);
  return whole ? name : `${name} ${size}`;
}

// ---------------------------------------------------------------------------
// Price
// ---------------------------------------------------------------------------

/**
 * Show the MRP strike-through only when it is HIGHER than the price.
 *
 * The API omits `mrp` when unset or not above `price`; this guard keeps the
 * board's rule ("strike MRP only when higher") true even if that changes.
 */
export function hasDiscount(product: Pick<MgdProduct, "mrp" | "price">): boolean {
  return typeof product.mrp === "number" && product.mrp > product.price;
}

/** "30% off" — whole percent, derived from MRP vs price; null when no discount. */
export function discountPercent(product: Pick<MgdProduct, "mrp" | "price">): number | null {
  if (!hasDiscount(product)) return null;
  const pct = Math.round(((product.mrp! - product.price) / product.mrp!) * 100);
  return pct >= 1 ? pct : null;
}

// ---------------------------------------------------------------------------
// Stock — the Shop board's badge rules
// ---------------------------------------------------------------------------

/**
 * Copy for the tri-state stock status.
 *
 * The API deliberately never exposes counts, so the board's "N left" cannot be
 * drawn — that number would be invented. `low_stock` reads "Few left".
 */
export function stockLabel(status: StockStatus): string {
  switch (status) {
    case "in_stock":
      return "In stock";
    case "low_stock":
      return "Few left";
    case "out_of_stock":
      return "Out of stock";
  }
}

export function stockTone(status: StockStatus): "muted" | "accent" {
  return status === "low_stock" ? "accent" : "muted";
}

export function isOutOfStock(product: MgdProduct): boolean {
  // `inStock` is the API's own convenience boolean; trust it over re-deriving.
  return !product.inStock;
}

/**
 * Stock at ONE gym.
 *
 * `stockByLocation` (tenant-wide key) is matched on the gym's MyGymDesk branch
 * UUID. Without it — or without a row for this branch — the product's own
 * `stockStatus` is used: the catalogue is fetched with `?location_id=` for the
 * selected gym, so that status already IS this branch's.
 */
export function stockAtGym(product: MgdProduct, gym: GymRef): StockStatus {
  const branch = gym.mgd_location_id;
  if (branch && product.stockByLocation?.length) {
    const row = product.stockByLocation.find((r) => r.locationId === branch);
    if (row) return row.stockStatus;
  }
  return product.stockStatus;
}

/**
 * The OTHER site gyms where this product is in stock. Only gyms the visitor
 * can actually switch to (active site locations with a branch UUID) count; a
 * GymDesk branch that is not on the site is never suggested.
 */
export function otherGymsWithStock<G extends GymRef>(
  product: MgdProduct,
  gym: GymRef,
  gyms: G[],
): G[] {
  const rows = product.stockByLocation;
  if (!rows?.length) return [];
  return gyms.filter((g) => {
    if (!g.mgd_location_id || g.slug === gym.slug) return false;
    if (g.mgd_location_id === gym.mgd_location_id) return false;
    const row = rows.find((r) => r.locationId === g.mgd_location_id);
    return Boolean(row && row.stockStatus !== "out_of_stock");
  });
}

/** "Eastside" · "Eastside & Northgate" · "A, B & C". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

export type StockBadgeKind = "in_stock" | "low_stock" | "elsewhere" | "out";

export interface StockBadge {
  kind: StockBadgeKind;
  label: string;
  /** Can the selected gym fulfil it (pickup, or delivery from this branch)? */
  orderable: boolean;
  /** Gyms that do have it — set for `elsewhere`. */
  elsewhere: GymRef[];
}

/**
 * The Shop board's stock badge, for the selected gym:
 *
 *   in stock here          → "In stock"
 *   low here               → "Few left" (status only — no invented count)
 *   out here, in elsewhere → "At {other gym} only"
 *   out everywhere         → "Out of stock" (kept listed, greyed, at the end)
 *
 * `teaser` swaps "In stock" for the Home board's "Pick up today".
 */
export function stockBadge(
  product: MgdProduct,
  gym: GymRef,
  gyms: GymRef[],
  options: { teaser?: boolean } = {},
): StockBadge {
  const here = stockAtGym(product, gym);
  if (here === "in_stock") {
    return {
      kind: "in_stock",
      label: options.teaser ? "Pick up today" : "In stock",
      orderable: true,
      elsewhere: [],
    };
  }
  if (here === "low_stock") {
    return { kind: "low_stock", label: "Few left", orderable: true, elsewhere: [] };
  }
  const others = otherGymsWithStock(product, gym, gyms);
  if (others.length > 0) {
    return {
      kind: "elsewhere",
      label: `At ${joinNames(others.map((g) => g.short_name))} only`,
      orderable: false,
      elsewhere: others,
    };
  }
  return { kind: "out", label: "Out of stock", orderable: false, elsewhere: [] };
}

// ---------------------------------------------------------------------------
// /shop filters — URL-driven
// ---------------------------------------------------------------------------

export type ShopSort = "popular" | "price-asc" | "price-desc" | "name";

export const SHOP_SORTS: Array<{ value: ShopSort; label: string }> = [
  { value: "popular", label: "Popular" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
  { value: "name", label: "Name, A–Z" },
];

export interface ShopFilters {
  q: string;
  /** Category slugs (`slugify(category.name)`). */
  categories: string[];
  /** Brand slugs (`slugify(brand)`). */
  brands: string[];
  /** "In stock at {selected gym}". */
  inStock: boolean;
  sort: ShopSort;
}

export const EMPTY_FILTERS: ShopFilters = {
  q: "",
  categories: [],
  brands: [],
  inStock: false,
  sort: "popular",
};

type ParamSource =
  | URLSearchParams
  | { get(name: string): string | null }
  | Record<string, string | string[] | undefined>;

function readParam(source: ParamSource, key: string): string {
  if (typeof (source as URLSearchParams).get === "function") {
    return (source as URLSearchParams).get(key) ?? "";
  }
  const raw = (source as Record<string, string | string[] | undefined>)[key];
  return Array.isArray(raw) ? raw.join(",") : (raw ?? "");
}

function list(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split(",")
        .map((v) => slugify(v))
        .filter(Boolean),
    ),
  );
}

/**
 * `?category=protein,creatine&brand=muscletech&stock=in&sort=price-asc&q=whey`
 * → filter state. Unknown values are kept here and dropped later against the
 * catalogue's real facets, so a stale link never hides everything silently.
 */
export function parseShopFilters(source: ParamSource): ShopFilters {
  const sort = readParam(source, "sort") as ShopSort;
  return {
    q: readParam(source, "q").trim().slice(0, 80),
    categories: list(readParam(source, "category")),
    brands: list(readParam(source, "brand")),
    inStock: readParam(source, "stock") === "in",
    sort: SHOP_SORTS.some((s) => s.value === sort) ? sort : "popular",
  };
}

/** Filter state → query string ("" when everything is default). */
export function shopFiltersToQuery(filters: ShopFilters): string {
  const params = new URLSearchParams();
  if (filters.categories.length) params.set("category", filters.categories.join(","));
  if (filters.brands.length) params.set("brand", filters.brands.join(","));
  if (filters.inStock) params.set("stock", "in");
  if (filters.sort !== "popular") params.set("sort", filters.sort);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export interface FacetOption {
  value: string;
  label: string;
  count: number;
}

/** Categories present in the catalogue, for the filter column. */
export function categoryOptions(products: MgdProduct[]): FacetOption[] {
  const byKey = new Map<string, FacetOption>();
  for (const p of products) {
    if (!p.category?.name) continue;
    const value = slugify(p.category.name);
    if (!value) continue;
    const hit = byKey.get(value);
    if (hit) hit.count += 1;
    else byKey.set(value, { value, label: p.category.name, count: 1 });
  }
  return Array.from(byKey.values()).sort((a, b) => a.label.localeCompare(b.label));
}

/** Brands present in the catalogue, for the filter column. */
export function brandOptions(products: MgdProduct[]): FacetOption[] {
  const byKey = new Map<string, FacetOption>();
  for (const p of products) {
    if (!p.brand?.trim()) continue;
    const value = slugify(p.brand);
    if (!value) continue;
    const hit = byKey.get(value);
    if (hit) hit.count += 1;
    else byKey.set(value, { value, label: p.brand.trim(), count: 1 });
  }
  return Array.from(byKey.values()).sort((a, b) => a.label.localeCompare(b.label));
}

/** Drop URL values that match nothing in the catalogue. */
export function sanitizeFilters(filters: ShopFilters, products: MgdProduct[]): ShopFilters {
  const cats = new Set(categoryOptions(products).map((o) => o.value));
  const brands = new Set(brandOptions(products).map((o) => o.value));
  return {
    ...filters,
    categories: filters.categories.filter((c) => cats.has(c)),
    brands: filters.brands.filter((b) => brands.has(b)),
  };
}

/** Number of active filters (search and sort excluded). */
export function activeFilterCount(filters: ShopFilters): number {
  return filters.categories.length + filters.brands.length + (filters.inStock ? 1 : 0);
}

/**
 * Filter + sort the grid.
 *
 * Search is client-side over name / brand / size (the API has no search).
 * "Popular" is the owner's display order — the order the API returned.
 * Whatever the sort, products out of stock EVERYWHERE go to the end (stable),
 * per the board; "At {other gym} only" stays in place.
 */
export function applyShopFilters(
  products: MgdProduct[],
  filters: ShopFilters,
  gym: GymRef,
  gyms: GymRef[],
): MgdProduct[] {
  const q = filters.q.trim().toLowerCase();
  const cats = new Set(filters.categories);
  const brands = new Set(filters.brands);

  const filtered = products.filter((p) => {
    if (cats.size && !(p.category?.name && cats.has(slugify(p.category.name)))) return false;
    if (brands.size && !(p.brand && brands.has(slugify(p.brand)))) return false;
    if (filters.inStock && stockAtGym(p, gym) === "out_of_stock") return false;
    if (q) {
      const hay = [p.name, p.brand, p.size].filter(Boolean).join(" ").toLowerCase();
      if (!q.split(/\s+/).every((word) => hay.includes(word))) return false;
    }
    return true;
  });

  const indexed = filtered.map((p, i) => ({ p, i }));
  const byPrice = (a: MgdProduct, b: MgdProduct) => a.price - b.price;
  indexed.sort((a, b) => {
    const outA = stockBadge(a.p, gym, gyms).kind === "out" ? 1 : 0;
    const outB = stockBadge(b.p, gym, gyms).kind === "out" ? 1 : 0;
    if (outA !== outB) return outA - outB;
    let d = 0;
    if (filters.sort === "price-asc") d = byPrice(a.p, b.p);
    else if (filters.sort === "price-desc") d = byPrice(b.p, a.p);
    else if (filters.sort === "name") d = productTitle(a.p).localeCompare(productTitle(b.p));
    return d !== 0 ? d : a.i - b.i;
  });
  return indexed.map((x) => x.p);
}

// ---------------------------------------------------------------------------
// Product page — sizes
// ---------------------------------------------------------------------------

/**
 * Other sizes of the same product.
 *
 * There is no variant engine: a size run is separate products sharing a name
 * and brand. Returns the whole run (current product included, in display
 * order) when there are at least two sizes, else an empty list.
 */
export function sizeSiblings(product: MgdProduct, products: MgdProduct[]): MgdProduct[] {
  if (!product.size) return [];
  const key = (p: MgdProduct) =>
    `${p.name.trim().toLowerCase()}|${(p.brand ?? "").trim().toLowerCase()}`;
  const run = products.filter((p) => p.size && key(p) === key(product));
  return run.length >= 2 ? run : [];
}

// ---------------------------------------------------------------------------
// Cart — re-check a stored line against the live catalogue
// ---------------------------------------------------------------------------

export type LineState = "ok" | "low" | "out" | "gone" | "unchecked";

export interface LineCheck {
  state: LineState;
  /** Unit price to show and total: the live price when known. */
  unitPrice: number;
  /** The price the line was added at, when the live price differs. */
  priceWas: number | null;
  /** Gyms that have it, when it is out here. */
  elsewhere: GymRef[];
  /** True when the line stops the order (gone, or out at this gym). */
  blocking: boolean;
}

/**
 * The cart holds a SNAPSHOT (it renders on every page and cannot call
 * MyGymDesk). This reconciles it against the live, test-filtered catalogue of
 * the selected gym, so price and stock changes show a notice on the line.
 *
 * `degraded` (catalogue unreachable) never flags a line: an empty catalogue
 * would otherwise mark every item "no longer available". The server re-checks
 * everything at payment either way.
 */
export function checkCartLine(
  line: { productId: string; snapshot: { price: number } },
  liveById: Map<string, MgdProduct>,
  gym: GymRef,
  gyms: GymRef[],
  degraded = false,
): LineCheck {
  if (degraded) {
    return {
      state: "unchecked",
      unitPrice: line.snapshot.price,
      priceWas: null,
      elsewhere: [],
      blocking: false,
    };
  }
  const live = liveById.get(line.productId);
  if (!live) {
    return {
      state: "gone",
      unitPrice: line.snapshot.price,
      priceWas: null,
      elsewhere: [],
      blocking: true,
    };
  }
  const priceWas = live.price !== line.snapshot.price ? line.snapshot.price : null;
  const here = stockAtGym(live, gym);
  if (here === "out_of_stock") {
    return {
      state: "out",
      unitPrice: live.price,
      priceWas,
      elsewhere: otherGymsWithStock(live, gym, gyms),
      blocking: true,
    };
  }
  return {
    state: here === "low_stock" ? "low" : "ok",
    unitPrice: live.price,
    priceWas,
    elsewhere: [],
    blocking: false,
  };
}
