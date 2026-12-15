import type { Metadata } from "next";

import { AccountView } from "@/components/account/AccountView";

export const metadata: Metadata = {
  title: "Member account",
  description:
    "Sign in with a one-time email code to see your Crunch Fitness shop orders, their status and tracking.",
  alternates: { canonical: "/account" },
  // A personal account area has no business in search results.
  robots: { index: false, follow: false },
};

/**
 * Board 14, restyled to what exists (decision of 15 Dec): email-OTP sign-in
 * and My Orders, plus the "Get the CrunchX app" panel. The member dashboard
 * the board draws (plan, freeze, PT left, dues, bookings, invoices, streak,
 * badges) needs member data the Website API doesn't have — it is a follow-up.
 */
export default function AccountPage() {
  return <AccountView />;
}
