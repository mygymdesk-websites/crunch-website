"use client";

import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { MyOrders } from "@/components/account/MyOrders";
import { useLocation } from "@/components/providers/LocationProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { CheckIcon } from "@/components/ui/Icons";
import { Card, Container, Eyebrow, Heading, SkeletonBlock } from "@/components/ui/Primitives";
import { TRANSPORT_MESSAGE, isTransportFailure } from "@/lib/auth-errors";
import { formatPhone, isValidEmail } from "@/lib/format";
import { telLink } from "@/lib/location-format";
import { firstName } from "@/lib/schedule";
import { getBrowserSupabase } from "@/lib/supabase/browser";

type Phase = "loading" | "signedOut" | "sending" | "codeSent" | "verifying" | "signedIn";

/** Board 14 sets the page title at 64 px. */
const TITLE_STYLE = { fontSize: "clamp(40px, 5.4vw, 64px)" } as const;

/**
 * Member account (board 14) — sign in, then My Orders.
 *
 * SCOPE NOTE: the SoW is explicit that the website does NOT do member
 * self-service — that is the CrunchX app's job, and the Website API has no
 * member data. Customers sign in here for ONE reason: to look at their shop
 * orders. The board's dashboard (plan, freeze, PT, dues, bookings, invoices,
 * streak, badges, notification switch) is deliberately not built and no copy
 * here promises it. See HANDOFF.md and the V2 spec (decisions, 15 Dec).
 *
 * COPY RULE: visitor-facing text says "the CrunchX app" / "the gym's
 * system", never "MyGymDesk". The platform is the gym's supplier, not their
 * customers' concern. Internal comments and the admin panel name it freely.
 *
 * Auth is Supabase email OTP (not the board's phone OTP — that needs an SMS
 * provider, DLT registration and a member-lookup endpoint).
 */
export function AccountView() {
  const supabase = getBrowserSupabase();

  // With no Supabase project there is no session to look up, so start at the
  // final state rather than flashing a skeleton and then setting it in an
  // effect.
  const [phase, setPhase] = useState<Phase>(supabase ? "loading" : "signedOut");
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setPhase(data.session ? "signedIn" : "signedOut");
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setPhase(next ? "signedIn" : "signedOut");
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  async function sendCode(event: React.FormEvent) {
    event.preventDefault();
    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!supabase) {
      setError(
        "Sign-in isn't connected yet. Please call the gym for your order status.",
      );
      return;
    }

    setError(null);
    setPhase("sending");

    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      // Order viewing only — no self-serve account creation on the website.
      options: { shouldCreateUser: true },
    });

    if (otpError) {
      setError(isTransportFailure(otpError) ? TRANSPORT_MESSAGE : otpError.message);
      setPhase("signedOut");
      return;
    }
    setPhase("codeSent");
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    if (code.trim().length < 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }

    setError(null);
    setPhase("verifying");

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: "email",
    });

    if (verifyError) {
      setError(
        isTransportFailure(verifyError) ? TRANSPORT_MESSAGE : verifyError.message,
      );
      setPhase("codeSent");
    }
  }

  async function signOut() {
    await supabase?.auth.signOut();
  }

  if (phase === "loading") return <AccountSkeleton />;

  if (phase === "signedIn" && session) {
    return <SignedIn session={session} onSignOut={signOut} />;
  }

  return (
    <SignedOut
      phase={phase}
      email={email}
      code={code}
      error={error}
      onEmail={setEmail}
      onCode={setCode}
      onSendCode={sendCode}
      onVerifyCode={verifyCode}
      onChangeEmail={() => {
        setPhase("signedOut");
        setCode("");
        setError(null);
      }}
    />
  );
}

/* -------------------------------------------------------------------------- */

function SignedOut({
  phase,
  email,
  code,
  error,
  onEmail,
  onCode,
  onSendCode,
  onVerifyCode,
  onChangeEmail,
}: {
  phase: Phase;
  email: string;
  code: string;
  error: string | null;
  onEmail: (value: string) => void;
  onCode: (value: string) => void;
  onSendCode: (event: React.FormEvent) => void;
  onVerifyCode: (event: React.FormEvent) => void;
  onChangeEmail: () => void;
}) {
  const { location } = useLocation();
  const fieldId = useId();
  const sending = phase === "sending";
  const verifying = phase === "verifying";
  const codeStep = phase === "codeSent" || verifying;

  return (
    <Container className="pb-[72px] pt-12">
      <Eyebrow>Member account</Eyebrow>
      <Heading as="h1" size="page" style={TITLE_STYLE}>
        Sign in
      </Heading>
      <p className="m-0 mt-3 max-w-[600px] text-[17px] leading-[1.55] text-muted">
        See your shop orders, their status and tracking. We&rsquo;ll email you a
        one-time code, so there&rsquo;s no password to remember.
      </p>

      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
        <Card className="p-[clamp(22px,4vw,32px)]">
          {/* Announce progress without moving focus. */}
          <p className="sr-only" role="status" aria-live="polite">
            {sending
              ? "Sending your code…"
              : verifying
                ? "Signing you in…"
                : phase === "codeSent"
                  ? `Code sent to ${email}.`
                  : ""}
          </p>

          {codeStep ? (
            <form onSubmit={onVerifyCode} noValidate aria-busy={verifying}>
              <Eyebrow as="div">Step 2 of 2</Eyebrow>
              <Heading as="h2" size="card" style={{ fontSize: "26px" }}>
                Check your email
              </Heading>
              <p className="m-0 mt-2 text-[15px] leading-[1.6] text-muted">
                We sent a 6-digit code to{" "}
                <b className="font-semibold text-ink [overflow-wrap:anywhere]">{email}</b>.
                It is valid for one hour.
              </p>

              <div className="mt-5 grid gap-3">
                <Input
                  id={`${fieldId}-code`}
                  label="6-digit code"
                  placeholder="123456"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  value={code}
                  onChange={(e) => onCode(e.target.value)}
                  error={error}
                  disabled={verifying}
                  autoFocus
                />
                <Button type="submit" block disabled={verifying}>
                  {verifying ? "Signing you in…" : "Sign in"}
                </Button>
                <Button
                  variant="outline"
                  block
                  onClick={onChangeEmail}
                  disabled={verifying}
                >
                  Use a different email
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={onSendCode} noValidate aria-busy={sending}>
              <Eyebrow as="div">Step 1 of 2</Eyebrow>
              <Heading as="h2" size="card" style={{ fontSize: "26px" }}>
                Your email
              </Heading>
              <p className="m-0 mt-2 text-[15px] leading-[1.6] text-muted">
                Use the email you gave at checkout. We&rsquo;ll send a 6-digit
                code to sign you in.
              </p>

              <div className="mt-5 grid gap-3">
                <Input
                  id={`${fieldId}-email`}
                  label="Email address"
                  placeholder="you@example.com"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => onEmail(e.target.value)}
                  error={error}
                  disabled={sending}
                />
                <Button type="submit" block disabled={sending}>
                  {sending ? "Sending your code…" : "Email me a code"}
                </Button>
              </div>

              <p className="m-0 mt-5 text-[13px] leading-[1.6] text-muted">
                Not a member yet?{" "}
                <Link
                  href="/memberships"
                  className="font-semibold text-ink underline underline-offset-2"
                >
                  See memberships
                </Link>
                {location?.short_name ? ` or drop into ${location.short_name}.` : "."}
              </p>
            </form>
          )}
        </Card>

        <AppPanel layout="card" />
      </div>
    </Container>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * Signed in: greeting, sign out, the app panel, then the order history read
 * from the fulfilment mirror. Scoping is RLS's job, not this component's —
 * see `MyOrders`.
 */
function SignedIn({
  session,
  onSignOut,
}: {
  session: Session;
  onSignOut: () => void;
}) {
  const { location } = useLocation();
  const email = session.user.email ?? "";
  const meta = session.user.user_metadata as Record<string, unknown> | undefined;
  const metaName =
    typeof meta?.full_name === "string"
      ? meta.full_name
      : typeof meta?.name === "string"
        ? meta.name
        : "";
  // Email-OTP users rarely have a name on the auth record; the name typed at
  // checkout on their latest order is the next best thing.
  const [orderName, setOrderName] = useState("");
  const name = firstName(metaName) || firstName(orderName);
  const hello = partOfDay();
  const hasPhone = Boolean(location?.phone?.replace(/\D/g, ""));

  return (
    <Container className="pb-[72px] pt-12">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-[1_1_480px]">
          <Eyebrow className="[overflow-wrap:anywhere]">
            Member account · signed in as {email}
          </Eyebrow>
          <Heading as="h1" size="page" style={TITLE_STYLE}>
            {name ? `${hello}, ${name}!` : `Good ${hello.toLowerCase()}!`}
          </Heading>
          <p className="m-0 mt-2 text-[17px] leading-[1.55]">
            Your shop orders are below, with their status and tracking.
          </p>
        </div>
        <Button variant="outline" onClick={onSignOut}>
          Sign out
        </Button>
      </div>

      <div className="mt-7">
        <AppPanel layout="bar" />
      </div>

      <section aria-labelledby="my-orders-title" className="mt-12">
        <div className="mb-5">
          <Eyebrow as="div">Shop</Eyebrow>
          <Heading as="h2" size="sub" id="my-orders-title">
            My orders
          </Heading>
        </div>

        <MyOrders onCustomerName={setOrderName} />

        {hasPhone && location ? (
          <p className="m-0 mt-4 text-[14px] text-muted">
            Question about an order? Call {location.short_name} on{" "}
            <a
              href={telLink(location)}
              className="whitespace-nowrap font-semibold text-ink underline underline-offset-2"
            >
              {formatPhone(location.phone)}
            </a>
            .
          </p>
        ) : null}
      </section>
    </Container>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * "Get the CrunchX app". Text only: there are no store URLs in the codebase
 * yet, and a button to nowhere is worse than none. Add the App Store / Google
 * Play buttons here when Crunch supplies the real links.
 */
function AppPanel({ layout }: { layout: "bar" | "card" }) {
  if (layout === "bar") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 rounded-card bg-ink px-5 py-[18px] text-white">
        <p className="m-0 text-[15px] leading-[1.5]">
          <strong className="font-bold">Get the CrunchX app</strong>
          <span className="text-ink-text">
            {" "}
            · check in with QR, book faster, track progress
          </span>
        </p>
        <p className="m-0 text-[13px] text-ink-muted">
          Your plan, bookings and dues live in the app.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-card bg-ink p-[clamp(22px,4vw,32px)] text-white">
      <Eyebrow as="div" onInk>
        For members
      </Eyebrow>
      <Heading as="h2" size="card" style={{ fontSize: "26px" }}>
        Get the CrunchX app
      </Heading>
      <ul className="m-0 mt-4 grid list-none gap-2.5 p-0 text-[15px]">
        {["Check in with QR", "Book classes faster", "Track your progress"].map((item) => (
          <li key={item} className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-ink"
            >
              <CheckIcon size={14} />
            </span>
            {item}
          </li>
        ))}
      </ul>
      <p className="m-0 mt-5 border-t border-ink-line pt-4 text-[14px] leading-[1.6] text-ink-text">
        Your plan, bookings and dues live in the app. Signing in here shows
        your shop orders.
      </p>
    </div>
  );
}

/** Matches the signed-out layout so nothing jumps when the session resolves. */
function AccountSkeleton() {
  return (
    <Container className="pb-[72px] pt-12">
      <Eyebrow>Member account</Eyebrow>
      <p className="sr-only" role="status">
        Checking your session…
      </p>
      <SkeletonBlock className="h-[56px] w-[min(320px,80%)]" />
      <SkeletonBlock className="mt-4 h-5 w-[min(560px,100%)]" />
      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
        <SkeletonBlock className="h-[300px] rounded-card" />
        <SkeletonBlock className="h-[260px] rounded-card" />
      </div>
    </Container>
  );
}

/** "Morning" / "Afternoon" / "Evening" on the gym's clock (IST). */
function partOfDay(now: Date = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "Asia/Kolkata",
    }).format(now),
  );
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  return "Evening";
}
