"use client";

import { usePathname } from "next/navigation";

import { ButtonLink } from "@/components/ui/Button";

/**
 * Mobile-only sticky "Try it free / Plans" bar (Mobile board, note 3):
 * marketing pages only — hidden wherever the visitor is already buying,
 * signing in or booking.
 */
const HIDDEN_ON = ["/checkout", "/cart", "/account", "/free-trial", "/shop/"];

export function StickyActions() {
  const pathname = usePathname();
  if (HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(p))) return null;
  return (
    <div
      data-no-print
      className="fixed inset-x-0 bottom-0 z-[55] grid grid-cols-2 gap-2.5 border-t border-line bg-white/95 p-3 backdrop-blur sm:hidden"
    >
      <ButtonLink href="/free-trial" size="md">
        Try it free
      </ButtonLink>
      <ButtonLink href="/memberships" size="md" variant="ink">
        Plans
      </ButtonLink>
    </div>
  );
}
