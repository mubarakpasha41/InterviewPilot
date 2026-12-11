import { Download } from "lucide-react";

import { useJsPdf } from "@/hooks/use-jspdf";
import { deliverFile } from "@/lib/download";
import type { Feedback, InterviewPlan, Turn } from "@/lib/interview";
import { buildQuestionsPdf, buildReportPdf, fileSlug } from "@/lib/report-pdf";

import { btnLive, btnOutline, card, eyebrow } from "../styles";
import { Transcript } from "./Transcript";

function ScoreRing({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 52;
  return (
    <div className="relative grid size-36 shrink-0 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r="52" fill="none" strokeWidth="9" className="stroke-primary" />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${(score / 100) * circumference} ${circumference}`}
          className="stroke-live"
        />
      </svg>
      <p className="text-center">
        <span className="block font-display text-5xl leading-none">{score}</span>
        <span className="text-xs opacity-70">out of 100</span>
      </p>
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div className={`${card} p-6`}>
      <h2 className="font-display text-2xl">{title}</h2>
      <ul className="mt-3 space-y-2.5 text-sm leading-relaxed">
        {items.map((item, index) => (
          <li key={index} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            <span className="mt-2 size-1.5 rounded-full bg-live" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ReportView(props: {
  plan: InterviewPlan;
  level: string;
  feedback: Feedback;
  turns: readonly Turn[];
  note?: string;
}) {
  const jspdf = useJsPdf();
  const { plan, feedback, turns, level } = props;
  const slug = fileSlug(plan.roleTitle);

  return (
    <article className="space-y-5">
      <header className="rounded-3xl bg-primary-deep p-6 text-primary-foreground shadow-soft sm:p-9">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <ScoreRing score={feedback.overallScore} />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-foreground/60">
              Your feedback · {plan.roleTitle} · {level}
            </p>
            <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">{feedback.verdict}</h1>
            <p className="mt-3 max-w-2xl text-primary-foreground/80">{feedback.summary}</p>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!jspdf}
            onClick={() => {
              if (!jspdf) return;
              void deliverFile(buildReportPdf(jspdf, { plan, level, feedback, turns }), `interview-feedback-${slug}.pdf`);
            }}
            className={btnLive}
          >
            <Download className="size-4" />
            Download feedback report
          </button>
          <button
            type="button"
            disabled={!jspdf}
            onClick={() => {
              if (!jspdf) return;
              void deliverFile(buildQuestionsPdf(jspdf, plan, level), `interview-questions-${slug}.pdf`);
            }}
            className={`${btnOutline} border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary`}
          >
            <Download className="size-4" />
            Download questions
          </button>
        </div>
        {props.note && <p className="mt-4 text-sm text-primary-foreground/70">{props.note}</p>}
      </header>

      <div className="grid gap-5 md:grid-cols-2">
        <List title="What went well" items={feedback.strengths} />
        <List title="What to improve" items={feedback.improvements} />
      </div>

      <section className={`${card} p-6 sm:p-8`}>
        <h2 className="font-display text-3xl">Question by question</h2>
        <ol className="mt-5 divide-y divide-border">
          {feedback.questions.map((item, index) => (
            <li key={index} className="py-6 first:pt-0 last:pb-0">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                <h3 className="font-medium">
                  {index + 1}. {item.question}
                </h3>
                <span className="rounded-full bg-accent px-3 py-1 text-sm font-medium tabular-nums text-accent-foreground">
                  {item.score}/10
                </span>
              </div>
              <dl className="mt-3 space-y-3 text-sm leading-relaxed">
                <div>
                  <dt className={eyebrow}>Your answer</dt>
                  <dd className="mt-1">{item.answerSummary}</dd>
                </div>
                <div>
                  <dt className={eyebrow}>Feedback</dt>
                  <dd className="mt-1">{item.feedback}</dd>
                </div>
                <div className="rounded-2xl bg-accent/60 p-4">
                  <dt className={`${eyebrow} text-accent-foreground`}>A stronger answer</dt>
                  <dd className="mt-1 whitespace-pre-wrap">{item.betterAnswer}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      </section>

      <List title="Next steps before the real interview" items={feedback.nextSteps} />

      <details className={`${card} p-6 text-sm`}>
        <summary className="cursor-pointer font-display text-2xl">Transcript</summary>
        <div className="mt-5">
          <Transcript turns={turns} />
        </div>
      </details>
    </article>
  );
}
