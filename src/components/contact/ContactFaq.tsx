import { Eyebrow, Heading } from "@/components/ui/Primitives";

/**
 * "Before you write" (Contact board, note 5). Copy from the board. The class
 * cancellation window is 4 hours and PT needs 24 hours — the same numbers the
 * Timetable, Checkout and Account pages use.
 */
const FAQS = [
  {
    q: "Do I need to book a trial in advance?",
    a: "Yes. One session per person, and evening slots fill up. The form or WhatsApp both work.",
  },
  {
    q: "Can I visit before joining?",
    a: "Walk in during opening hours and ask for a floor tour. No appointment needed.",
  },
  {
    q: "Do you do corporate plans?",
    a: "Yes, for teams of five and up. Pick “Corporate / bulk plans” in the form and we will send rates.",
  },
  {
    q: "How do I cancel a class booking?",
    a: "From the Member App, up to 4 hours before the class. Personal training sessions need 24 hours’ notice.",
  },
] as const;

export function ContactFaq() {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-10">
      <div>
        <Eyebrow>Before you write</Eyebrow>
        <Heading>Answers to the usual questions</Heading>
        <p className="m-0 mt-3.5 max-w-[52ch] text-[15px] text-muted">
          If none of these covers it, the form gets a reply within one working day. For anything
          urgent, like a locked locker or a class starting in an hour, call the desk.
        </p>
      </div>
      <div className="grid content-start gap-2.5">
        {FAQS.map((faq) => (
          <details key={faq.q} className="group rounded-card border border-card-line bg-white">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-5 py-[18px] font-bold [&::-webkit-details-marker]:hidden">
              <span
                aria-hidden="true"
                className="inline-block text-[11px] transition-transform duration-150 group-open:rotate-90"
              >
                ▶
              </span>
              {faq.q}
            </summary>
            <p className="m-0 pb-[18px] pl-[43px] pr-5 text-[15px] text-muted">{faq.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
