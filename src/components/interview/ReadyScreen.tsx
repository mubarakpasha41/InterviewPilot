import { Download, Keyboard, Mic } from "lucide-react";

import { useJsPdf } from "@/hooks/use-jspdf";
import { deliverFile } from "@/lib/download";
import type { InterviewMode, InterviewPlan } from "@/lib/interview";
import { buildQuestionsPdf, fileSlug } from "@/lib/report-pdf";

import { btnGhost, btnOutline, card, eyebrow } from "../styles";

export function ReadyScreen(props: {
  plan: InterviewPlan;
  level: string;
  onStart: (mode: InterviewMode) => void;
  onBack: () => void;
}) {
  const jspdf = useJsPdf();
  const { plan } = props;

  return (
    <section className={`${card} p-6 sm:p-9`}>
      <p className={eyebrow}>Step 2 of 3</p>
      <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">Your interview is ready</h1>
      <p className="mt-3 text-muted-foreground">
        {plan.roleTitle} · {props.level} · {plan.questions.length} questions
      </p>

      <h2 className={`${eyebrow} mt-8`}>How do you want to answer?</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => props.onStart("voice")}
          className="group rounded-3xl bg-primary p-6 text-left text-primary-foreground transition-colors hover:bg-primary-deep"
        >
          <Mic className="size-6 text-live" />
          <span className="mt-4 block font-display text-2xl">Start voice interview</span>
          <span className="mt-1 block text-sm opacity-80">
            Maya, your AI interviewer, asks out loud and you answer with your microphone.
          </span>
        </button>
        <button
          type="button"
          onClick={() => props.onStart("typed")}
          className="rounded-3xl border border-input bg-background p-6 text-left transition-colors hover:bg-secondary"
        >
          <Keyboard className="size-6 text-primary" />
          <span className="mt-4 block font-display text-2xl">Start typed interview</span>
          <span className="mt-1 block text-sm text-muted-foreground">
            Questions appear one at a time and you type your answers.
          </span>
        </button>
      </div>

      <details className="mt-8 rounded-2xl border border-border bg-background p-5">
        <summary className="cursor-pointer text-sm font-medium">Peek at the questions</summary>
        <ol className="mt-4 space-y-4">
          {plan.questions.map((item, index) => (
            <li key={index} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              <span className="font-display text-2xl leading-none text-live">{index + 1}</span>
              <div className="min-w-0">
                <p className="font-medium">{item.question}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {item.category} · {item.lookingFor}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </details>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!jspdf}
          onClick={() => {
            if (!jspdf) return;
            void deliverFile(
              buildQuestionsPdf(jspdf, plan, props.level),
              `interview-questions-${fileSlug(plan.roleTitle)}.pdf`,
            );
          }}
          className={btnOutline}
        >
          <Download className="size-4" />
          Download questions
        </button>
        <button type="button" onClick={props.onBack} className={btnGhost}>
          Change job description
        </button>
      </div>
    </section>
  );
}
