"use client";

import Link from "next/link";
import { useState } from "react";

import { BuyButton } from "@/components/memberships/PurchaseProvider";
import {
  QUIZ_QUESTIONS,
  pickPlan,
  quizExtra,
  quizPriceLine,
  quizWhy,
  targetDays,
  validityText,
  type QuizAnswers,
} from "@/components/memberships/plan-copy";
import { Chip, Container, Eyebrow, Heading } from "@/components/ui/Primitives";
import type { MgdPlan } from "@/lib/mgd/types";
import { planLabel } from "@/lib/plans";

/**
 * "Which plan fits you?" — the 30-second quiz (Memberships board, note 0).
 *
 * Three single-select questions, answered in place; the match is one of the
 * plans GymDesk actually sells, with its live price. Nothing is stored and no
 * contact details are asked for. Starts on the board's default answers
 * (3–4 times · a few months · classes) so a match always shows.
 */
export function PlanQuiz({
  memberships,
  passes,
  recovery,
  popularId,
  bestValueId,
  classNames,
}: {
  memberships: MgdPlan[];
  passes: MgdPlan[];
  recovery: MgdPlan[];
  popularId: string | null;
  bestValueId: string | null;
  /** This week's class names at the selected gym, test items removed. */
  classNames: string[];
}) {
  const [answers, setAnswers] = useState<QuizAnswers>({ often: 1, long: 1, love: 0 });

  const plan = pickPlan(targetDays(answers), memberships, passes);
  const label = plan ? planLabel(plan) : null;
  const extra = plan ? quizExtra(answers.love, plan, { classNames, recovery }) : null;
  const validity = plan ? validityText(plan) : "";

  return (
    <section id="quiz" aria-labelledby="quiz-title" className="scroll-mt-24 bg-cream">
      <Container className="grid items-start gap-10 py-14 sm:py-16 lg:grid-cols-2">
        <div className="min-w-0">
          <Eyebrow>30-second quiz</Eyebrow>
          <Heading id="quiz-title" className="!text-[clamp(34px,4.6vw,52px)]">
            Which plan fits you?
          </Heading>
          <p className="m-0 mt-2 text-[16px] text-muted">Three taps. No email needed.</p>

          <div className="mt-6 grid gap-[22px]">
            {QUIZ_QUESTIONS.map((q) => (
              <fieldset key={q.key} className="m-0 min-w-0 border-0 p-0">
                <legend className="mb-2.5 p-0 font-bold">{q.label}</legend>
                <div className="flex flex-wrap gap-2">
                  {q.options.map((option, i) => (
                    <Chip
                      key={option}
                      active={answers[q.key] === i}
                      onClick={() => setAnswers((a) => ({ ...a, [q.key]: i }))}
                      style={{ minHeight: 44, paddingInline: 16 }}
                    >
                      {option}
                    </Chip>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </div>

        <div
          aria-live="polite"
          className="relative min-w-0 rounded-card border-2 border-ink bg-white p-6 shadow-[8px_8px_0_var(--accent)] sm:p-[30px]"
        >
          <span className="sticker absolute -top-4 left-6">Your match</span>
          {plan && label ? (
            <>
              <div className="mt-2.5 font-display text-[clamp(40px,5vw,56px)] font-bold uppercase leading-[1.02] tracking-[.01em]">
                {label}
              </div>
              <div className="font-display text-[clamp(22px,2.6vw,30px)] font-bold uppercase leading-[1.1] text-accent-text">
                {quizPriceLine(plan)}
              </div>
              <p className="m-0 mt-1 text-[13px] text-muted">
                incl. GST{validity ? ` · ${validity}` : ""}
              </p>
              <p className="m-0 mb-[18px] mt-3.5 text-[16px] leading-[1.5]">
                {quizWhy(plan, { popularId, bestValueId, memberships })}
              </p>
              {extra ? (
                <div className="rounded-[14px] bg-cream px-4 py-3.5 text-[14px] leading-[1.5]">
                  {extra.text}
                  {extra.link ? (
                    <>
                      {" "}
                      <Link href={extra.link.href} className="font-semibold text-ink underline underline-offset-2">
                        {extra.link.label}
                      </Link>
                    </>
                  ) : null}
                </div>
              ) : null}
              <BuyButton plan={plan} block className="mt-5">
                Start with {label}
              </BuyButton>
            </>
          ) : (
            <p className="m-0 mt-4 text-[16px]">
              Plans for this gym are being set up. Try a session first and the desk will
              talk you through the options.
            </p>
          )}
          <Link
            href="/free-trial"
            className="mt-1 block py-2.5 text-center text-[14px] font-semibold text-ink underline underline-offset-2"
          >
            Or try a free session first
          </Link>
        </div>
      </Container>
    </section>
  );
}
