"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";

import { useLocation } from "@/components/providers/LocationProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { ChevronDownIcon } from "@/components/ui/Icons";
import { Modal } from "@/components/ui/Modal";
import { Card, Heading, SkeletonBlock } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format";
import type { MgdProduct } from "@/lib/mgd/types";
import {
  EMPTY_FILTERS,
  SHIPPING_FLAT_RATE,
  SHOP_SORTS,
  activeFilterCount,
  applyShopFilters,
  brandOptions,
  categoryOptions,
  parseShopFilters,
  sanitizeFilters,
  shopFiltersToQuery,
  type FacetOption,
  type ShopFilters,
  type ShopSort,
} from "@/lib/shop";
import { ProductCard } from "./ProductCard";

/**
 * The /shop grid with search, filters and sort (Shop board, pins 0–2).
 *
 *   - Search is client-side over name / brand / size: the API has no search,
 *     and the whole location catalogue arrives in one cached call anyway.
 *   - Filters are URL-driven (`?category=…&brand=…&stock=in&sort=…&q=…`), so a
 *     filtered view can be shared or bookmarked. State is mirrored into the
 *     URL with `history.replaceState`, which the App Router syncs with
 *     `useSearchParams` without a server round trip.
 *   - Facets come from the catalogue that came back — a new brand or category
 *     in GymDesk gets a checkbox with no code change, and a filter never
 *     offers a value that would return nothing.
 *   - Filters sit in a side column on desktop and a drawer on mobile.
 *
 * `products` must already be test-filtered (`publicProducts`).
 */
export function ShopBrowser({ products }: { products: MgdProduct[] }) {
  const { location, locations } = useLocation();
  const searchParams = useSearchParams();
  const searchId = useId();
  const drawerTitleId = useId();

  const [filters, setFilters] = useState<ShopFilters>(() =>
    parseShopFilters(searchParams),
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  const categories = useMemo(() => categoryOptions(products), [products]);
  const brands = useMemo(() => brandOptions(products), [products]);
  // Values from a stale link that match nothing in this catalogue are ignored.
  const active = useMemo(() => sanitizeFilters(filters, products), [filters, products]);

  const visible = useMemo(
    () => applyShopFilters(products, active, location, locations),
    [products, active, location, locations],
  );

  useEffect(() => {
    // Rewrite only the shop's own keys; ?gym=, utm_*, gclid and anything else
    // a link arrived with stay put.
    const params = new URLSearchParams(window.location.search);
    const own = new URLSearchParams(shopFiltersToQuery(active).replace(/^\?/, ""));
    for (const key of ["category", "brand", "stock", "sort", "q"]) params.delete(key);
    own.forEach((value, key) => params.append(key, value));
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}`;
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [active]);

  const toggle = (key: "categories" | "brands", value: string) =>
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));

  const count = activeFilterCount(active);
  const clearFilters = () => setFilters((f) => ({ ...EMPTY_FILTERS, sort: f.sort }));
  const clearAll = () => setFilters(EMPTY_FILTERS);

  const panel = (idPrefix: string) => (
    <FilterPanel
      idPrefix={idPrefix}
      categories={categories}
      brands={brands}
      filters={active}
      gymName={location.short_name}
      onToggleCategory={(v) => toggle("categories", v)}
      onToggleBrand={(v) => toggle("brands", v)}
      onToggleStock={() => setFilters((f) => ({ ...f, inStock: !f.inStock }))}
      onClear={count > 0 ? clearFilters : undefined}
    />
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pb-6">
        <div className="min-w-0 max-w-[520px] flex-[1_1_320px]">
          <Input
            id={searchId}
            label="Search products"
            showLabel={false}
            type="search"
            autoComplete="off"
            placeholder="Search whey, gloves, tee…"
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
          />
        </div>
        <p className="m-0 text-[14px] text-muted sm:ml-auto">
          Free pickup at {location.short_name} · Delivery across India · flat{" "}
          {formatINR(SHIPPING_FLAT_RATE)}
        </p>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <aside aria-label="Filters" className="hidden w-[240px] shrink-0 lg:block">
          {panel("side")}
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[15px] text-muted" aria-live="polite">
              {visible.length} {visible.length === 1 ? "product" : "products"}
              <span className="text-[13px]"> · all prices incl. GST</span>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-haspopup="dialog"
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-pill border px-4 text-[12px] font-semibold uppercase tracking-[.08em] lg:hidden",
                  count > 0 ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink",
                )}
              >
                Filter{count > 0 ? ` · ${count}` : ""}
              </button>
              <SortSelect
                value={active.sort}
                onChange={(sort) => setFilters((f) => ({ ...f, sort }))}
              />
            </div>
          </div>

          {visible.length === 0 ? (
            <Card className="px-6 py-12 text-center">
              <Heading as="h2" size="card">
                Nothing matches that
              </Heading>
              <p className="m-0 mx-auto mb-5 mt-2 max-w-[44ch] text-[15px] text-muted">
                Try another word, or clear the filters and start again.
              </p>
              <Button size="sm" variant="outline" onClick={clearAll}>
                Clear search and filters
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] sm:gap-5">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        labelledBy={drawerTitleId}
        variant="panel"
        maxWidth={420}
      >
        <Heading as="h2" size="sub" id={drawerTitleId} className="mb-5">
          Filter
        </Heading>
        {panel("drawer")}
        <div className="mt-8">
          <Button block onClick={() => setDrawerOpen(false)}>
            Show {visible.length} {visible.length === 1 ? "product" : "products"}
          </Button>
        </div>
      </Modal>
    </>
  );
}

function SortSelect({
  value,
  onChange,
}: {
  value: ShopSort;
  onChange: (next: ShopSort) => void;
}) {
  const id = useId();
  return (
    <div className="relative inline-flex items-center">
      <label htmlFor={id} className="sr-only">
        Sort products
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as ShopSort)}
        className="min-h-11 cursor-pointer appearance-none rounded-pill border border-line-strong bg-white py-0 pl-4 pr-9 text-[12px] font-semibold uppercase tracking-[.08em] text-ink transition-colors hover:border-ink"
      >
        {SHOP_SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            Sort: {s.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-3.5" />
    </div>
  );
}

function FilterPanel({
  idPrefix,
  categories,
  brands,
  filters,
  gymName,
  onToggleCategory,
  onToggleBrand,
  onToggleStock,
  onClear,
}: {
  idPrefix: string;
  categories: FacetOption[];
  brands: FacetOption[];
  filters: ShopFilters;
  gymName: string;
  onToggleCategory: (value: string) => void;
  onToggleBrand: (value: string) => void;
  onToggleStock: () => void;
  onClear?: () => void;
}) {
  return (
    <div>
      <div className="flex min-h-8 items-center justify-between gap-3">
        <p className="m-0 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text">
          Filter
        </p>
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="min-h-8 cursor-pointer border-0 bg-transparent p-0 text-[12px] font-bold uppercase tracking-[.08em] text-ink underline underline-offset-4 hover:text-accent-hover"
          >
            Clear
          </button>
        ) : null}
      </div>

      {/* One option is no choice at all, so a facet needs two to show. */}
      {categories.length >= 2 ? (
        <CheckGroup
          title="Category"
          name={`${idPrefix}-category`}
          options={categories}
          selected={filters.categories}
          onToggle={onToggleCategory}
        />
      ) : null}
      {brands.length >= 2 ? (
        <CheckGroup
          title="Brand"
          name={`${idPrefix}-brand`}
          options={brands}
          selected={filters.brands}
          onToggle={onToggleBrand}
        />
      ) : null}

      <fieldset className="m-0 mt-4 border-0 p-0">
        <legend className="mb-1 p-0 text-[15px] font-bold">Availability</legend>
        <CheckRow
          id={`${idPrefix}-stock`}
          label={`In stock at ${gymName}`}
          checked={filters.inStock}
          onChange={onToggleStock}
        />
      </fieldset>
    </div>
  );
}

function CheckGroup({
  title,
  name,
  options,
  selected,
  onToggle,
}: {
  title: string;
  name: string;
  options: FacetOption[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <fieldset className="m-0 mt-4 border-0 p-0">
      <legend className="mb-1 p-0 text-[15px] font-bold">{title}</legend>
      {options.map((option) => (
        <CheckRow
          key={option.value}
          id={`${name}-${option.value}`}
          label={option.label}
          checked={selected.includes(option.value)}
          onChange={() => onToggle(option.value)}
        />
      ))}
    </fieldset>
  );
}

function CheckRow({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[14px] lg:min-h-8"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-[18px] w-[18px] shrink-0 cursor-pointer accent-ink"
      />
      <span className="min-w-0">{label}</span>
    </label>
  );
}

/** Loading state for the shop grid — same shape as the final layout. */
export function ShopSkeleton() {
  return (
    <div className="flex flex-col gap-8 lg:flex-row">
      <div className="hidden w-[240px] shrink-0 lg:block">
        <SkeletonBlock className="mb-4 h-4 w-20" />
        {Array.from({ length: 7 }, (_, i) => (
          <SkeletonBlock key={i} className="mb-3 h-4 w-40" />
        ))}
      </div>
      <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] sm:gap-5">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-card border border-card-line bg-white">
            <SkeletonBlock className="aspect-square" />
            <div className="p-4">
              <SkeletonBlock className="mb-2.5 h-3 w-2/5" />
              <SkeletonBlock className="mb-3.5 h-4 w-[85%]" />
              <SkeletonBlock className="h-4 w-[35%]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
