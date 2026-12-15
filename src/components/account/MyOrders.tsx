"use client";

import { useEffect, useState } from "react";

import { useLocation } from "@/components/providers/LocationProvider";
import { EmptyState } from "@/components/states/EmptyState";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ChevronDownIcon } from "@/components/ui/Icons";
import { Badge, SkeletonBlock } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { formatDate, formatINR } from "@/lib/format";
import { STATUS_LABEL } from "@/lib/orders";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import type {
  Shipment,
  ShopOrder,
  ShopOrderItem,
  ShopOrderStatus,
} from "@/lib/supabase/types";

/**
 * Status chip colours. Placed is neutral, in transit is amber, "ready for
 * pickup" is the one that needs the customer (Crunch red), done is green.
 */
const STATUS_CHIP: Record<ShopOrderStatus, string> = {
  placed: "border-line-strong bg-white text-ink",
  packed: "border-[#F3DDA0] bg-warn-soft text-warn",
  shipped: "border-[#F3DDA0] bg-warn-soft text-warn",
  ready_for_pickup: "border-accent bg-accent text-accent-ink",
  delivered: "border-ok-line bg-ok-soft text-ok-ink",
  collected: "border-ok-line bg-ok-soft text-ok-ink",
};

interface OrdersState {
  loading: boolean;
  orders: ShopOrder[];
  items: ShopOrderItem[];
  shipments: Shipment[];
  error: string | null;
}

const LOAD_FAILED = "We couldn't load your orders just now.";

/**
 * A customer's own orders, read straight from the mirror.
 *
 * The query is deliberately unfiltered by identity: RLS decides what comes
 * back. A policy that only returns your own rows is a stronger guarantee than
 * a `.eq("customer_email", …)` a client could rewrite, and it means this
 * component cannot leak someone else's order even if it asks badly.
 *
 * `onCustomerName` hands the name on the latest order up to the greeting —
 * pass a stable function (a state setter).
 */
export function MyOrders({
  onCustomerName,
}: {
  onCustomerName?: (name: string) => void;
}) {
  const supabase = getBrowserSupabase();
  const { location, locations } = useLocation();
  const [attempt, setAttempt] = useState(0);
  // With no Supabase project there is nothing to load, so start at the final
  // state rather than setting it synchronously inside the effect.
  const [state, setState] = useState<OrdersState>({
    loading: Boolean(supabase),
    orders: [],
    items: [],
    shipments: [],
    error: null,
  });
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;

    const fail = () =>
      setState({ loading: false, orders: [], items: [], shipments: [], error: LOAD_FAILED });

    (async () => {
      try {
        const { data: orders, error } = await supabase
          .from("shop_orders")
          .select("*")
          .order("placed_at", { ascending: false })
          .limit(50);

        if (cancelled) return;
        if (error) {
          fail();
          return;
        }

        const rows = (orders ?? []) as ShopOrder[];
        let items: ShopOrderItem[] = [];
        let shipments: Shipment[] = [];

        if (rows.length) {
          const ids = rows.map((o) => o.id);
          const [{ data: itemRows }, { data: shipRows }] = await Promise.all([
            supabase.from("shop_order_items").select("*").in("order_id", ids),
            supabase.from("shipments").select("*").in("order_id", ids),
          ]);
          items = (itemRows ?? []) as ShopOrderItem[];
          shipments = (shipRows ?? []) as Shipment[];
        }

        if (!cancelled) {
          setState({ loading: false, orders: rows, items, shipments, error: null });
          const latestName = rows.find((o) => o.customer_name?.trim())?.customer_name;
          if (latestName) onCustomerName?.(latestName);
        }
      } catch {
        // A transport failure (offline, blocked origin) rejects rather than
        // returning an error object. Without this the view would sit on the
        // skeleton forever, which reads as a hang, not a problem.
        if (!cancelled) fail();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [supabase, attempt, onCustomerName]);

  if (state.loading) return <OrdersSkeleton />;

  if (state.error) {
    return (
      <EmptyState
        tone="danger"
        titleAs="h3"
        title="Your orders didn't load"
        body={`${state.error} Try again in a moment.`}
        actions={
          <Button
            variant="ink"
            onClick={() => {
              setState((s) => ({ ...s, loading: true, error: null }));
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </Button>
        }
      />
    );
  }

  if (state.orders.length === 0) {
    return (
      <EmptyState
        titleAs="h3"
        title="No orders yet"
        body={`Shop orders placed on this site appear here with their status, tracking and GST invoice number.${
          location?.short_name
            ? ` The counter at ${location.short_name} has everything in the meantime.`
            : ""
        }`}
        actions={<ButtonLink href="/shop">Browse the shop</ButtonLink>}
      />
    );
  }

  const itemsByOrder = new Map<string, ShopOrderItem[]>();
  for (const item of state.items) {
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  }
  const shipmentByOrder = new Map(state.shipments.map((s) => [s.order_id, s]));
  const gymName = (slug: string | null) =>
    locations.find((l) => l.slug === slug)?.short_name ?? null;

  return (
    <ul className="m-0 list-none overflow-hidden rounded-card border border-card-line bg-white p-0">
      {state.orders.map((order) => {
        const lines = itemsByOrder.get(order.id) ?? [];
        const shipment = shipmentByOrder.get(order.id);
        const expanded = open === order.id;
        const panelId = `order-${order.id}`;
        const gym = gymName(order.location_slug);
        const fulfilment =
          order.fulfilment === "pickup"
            ? gym
              ? `Collect at ${gym}`
              : "Collect at the gym"
            : "Delivery";

        return (
          <li key={order.id} className="border-b border-line last:border-b-0">
            <button
              type="button"
              onClick={() => setOpen(expanded ? null : order.id)}
              aria-expanded={expanded}
              aria-controls={panelId}
              className="flex min-h-[72px] w-full cursor-pointer flex-wrap items-center gap-x-4 gap-y-2 border-0 bg-transparent px-5 py-4 text-left text-ink transition-colors duration-150 hover:bg-surface2"
            >
              <span className="min-w-0 flex-[1_1_200px]">
                <span className="block text-[15px] font-bold [overflow-wrap:anywhere]">
                  {order.mgd_order_number ?? order.order_number}
                </span>
                <span className="mt-0.5 block text-[13px] text-muted">
                  {formatDate(order.placed_at)} · {fulfilment}
                </span>
              </span>

              <span className="flex flex-wrap items-center gap-2">
                {order.oversold ? <Badge tone="warn">Stock check</Badge> : null}
                <span
                  className={cn(
                    "inline-flex min-h-8 items-center rounded-pill border px-3 text-[11px] font-bold uppercase tracking-[.08em]",
                    STATUS_CHIP[order.status],
                  )}
                >
                  {STATUS_LABEL[order.status]}
                </span>
              </span>

              <span className="ml-auto flex shrink-0 items-center gap-3">
                <span className="text-[16px] font-bold tabular-nums">
                  {formatINR(order.grand_total)}
                </span>
                <ChevronDownIcon
                  size={14}
                  className={cn(
                    "transition-transform duration-200",
                    expanded && "rotate-180",
                  )}
                />
                <span className="sr-only">
                  {expanded ? "Hide order details" : "Show order details"}
                </span>
              </span>
            </button>

            {expanded ? (
              <div id={panelId} className="border-t border-line bg-surface2 px-5 py-5">
                {lines.length ? (
                  <ul className="m-0 grid list-none gap-2 p-0">
                    {lines.map((line) => (
                      <li key={line.id} className="flex justify-between gap-3 text-[14px]">
                        <span className="min-w-0">
                          {line.quantity} × {line.name}
                          {line.variant ? (
                            <span className="text-muted"> · {line.variant}</span>
                          ) : null}
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums">
                          {formatINR(line.line_total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <OrderTotals order={order} className={lines.length ? "mt-4" : undefined} />

                {order.oversold ? (
                  <p className="m-0 mt-4 rounded-[14px] border border-[#F3DDA0] bg-warn-soft p-3.5 text-[13px] leading-[1.6] text-ink">
                    One item went out of stock as you paid. Your payment is safe:
                    the gym will confirm availability before dispatch.
                  </p>
                ) : null}

                {order.fulfilment === "pickup" ? (
                  order.status === "collected" ? null : (
                    <p className="m-0 mt-4 text-[13px] leading-[1.6] text-ink">
                      {order.status === "ready_for_pickup"
                        ? `Ready to collect at the ${gym ? `${gym} ` : ""}front desk. Quote your order number.`
                        : `Collect at the ${gym ? `${gym} ` : ""}front desk once it shows Ready for pickup.`}
                    </p>
                  )
                ) : shipment?.tracking_url && shipment.awb ? (
                  <p className="m-0 mt-4 text-[13px] leading-[1.6]">
                    {shipment.courier ?? "Courier"} · {shipment.awb} ·{" "}
                    <a
                      href={shipment.tracking_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-ink underline underline-offset-2"
                    >
                      Track this parcel
                    </a>
                  </p>
                ) : (
                  <p className="m-0 mt-4 text-[13px] text-muted">
                    Tracking appears here once the parcel is booked with the
                    courier.
                  </p>
                )}

                {order.mgd_invoice_id ? (
                  <p className="m-0 mt-3 text-[13px] text-muted [overflow-wrap:anywhere]">
                    GST invoice {order.mgd_invoice_id} was emailed to{" "}
                    {order.customer_email}.
                  </p>
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Subtotal, any discount or shipping that was stored, and the total charged.
 * Every figure is a snapshot from the order row — nothing is recomputed.
 */
function OrderTotals({ order, className }: { order: ShopOrder; className?: string }) {
  const rows: Array<{ label: string; value: string }> = [];
  if (order.subtotal > 0 && order.subtotal !== order.grand_total) {
    rows.push({ label: "Subtotal", value: formatINR(order.subtotal) });
  }
  if (order.discount_total > 0) {
    rows.push({
      label: order.promo_code ? `Discount (${order.promo_code})` : "Discount",
      value: `−${formatINR(order.discount_total)}`,
    });
  }
  if (order.shipping_total > 0) {
    rows.push({ label: "Shipping", value: formatINR(order.shipping_total) });
  }

  return (
    <dl className={cn("m-0 grid gap-1.5 border-t border-line pt-3 text-[14px]", className)}>
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between gap-3 text-muted">
          <dt>{row.label}</dt>
          <dd className="m-0 tabular-nums">{row.value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-3 font-bold">
        <dt>
          Total <span className="font-normal text-muted">incl. GST</span>
        </dt>
        <dd className="m-0 tabular-nums">{formatINR(order.grand_total)}</dd>
      </div>
    </dl>
  );
}

function OrdersSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-card-line bg-white" aria-busy="true">
      <p className="sr-only" role="status">
        Loading your orders…
      </p>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-5 last:border-b-0"
        >
          <span className="min-w-0 flex-[1_1_200px]">
            <SkeletonBlock className="h-4 w-36" />
            <SkeletonBlock className="mt-2 h-3 w-52 max-w-full" />
          </span>
          <SkeletonBlock className="h-8 w-28 rounded-pill" />
          <SkeletonBlock className="ml-auto h-5 w-20" />
        </div>
      ))}
    </div>
  );
}
