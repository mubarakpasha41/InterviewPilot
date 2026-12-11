import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";

import type { InterviewPlan, Turn } from "@/lib/interview";

import { btnGhost, btnOutline, btnPrimary, card, eyebrow } from "../styles";
import { Transcript } from "./Transcript";

/** Builds the same interviewer/candidate transcript a voice call produces. */
export function TypedInterview(props: {
  plan: InterviewPlan;
  onFinish: (turns: Turn[]) => void;
  onBack: () => void;
}) {
  const { questions } = props.plan;
  const [index, setIndex] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const current = questions[index];
  const last = index >= questions.length - 1;
  const hasAnswers = turns.some((turn) => turn.role === "candidate");

  useEffect(() => {
    input.current?.focus();
  }, [index]);

  function advance(answer: string | null) {
    if (!current) return;
    const next: Turn[] = [...turns, { role: "interviewer", text: current.question }];
    if (answer) next.push({ role: "candidate", text: answer });
    setDraft("");
    if (last) {
      if (next.some((turn) => turn.role === "candidate")) props.onFinish(next);
      else setTurns(next);
      return;
    }
    setTurns(next);
    setIndex(index + 1);
  }

  return (
    <section className={`${card} p-6 sm:p-9`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className={eyebrow}>
          Step 3 of 3 · Question {Math.min(index + 1, questions.length)} of {questions.length}
        </p>
        <button type="button" onClick={props.onBack} className={btnGhost}>
          Back to questions
        </button>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-live transition-[width]"
          style={{ width: `${(index / questions.length) * 100}%` }}
        />
      </div>

      {turns.length > 0 && (
        <details className="mt-6 rounded-2xl border border-border bg-background p-4 text-sm">
          <summary className="cursor-pointer font-medium">Earlier questions and answers</summary>
          <div className="mt-4">
            <Transcript turns={turns} />
          </div>
        </details>
      )}

      {current && (
        <form
          className="mt-7"
          onSubmit={(event) => {
            event.preventDefault();
            if (draft.trim()) advance(draft.trim());
          }}
        >
          <p className={eyebrow}>{current.category}</p>
          <h1 className="mt-2 font-display text-3xl leading-snug sm:text-4xl">{current.question}</h1>
          <label htmlFor="answer" className="sr-only">
            Your answer
          </label>
          <textarea
            id="answer"
            ref={input}
            value={draft}
            onChange={(event) => setDraft(event.target.value.slice(0, 6000))}
            rows={8}
            placeholder="Type your answer as you would say it in the interview…"
            className="mt-6 w-full resize-y rounded-2xl border border-input bg-background p-4 leading-relaxed focus-visible:outline-2 focus-visible:outline-ring"
          />
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="submit" disabled={!draft.trim()} className={`${btnPrimary} px-7 py-3 text-base`}>
              <Send className="size-4" />
              {last ? "Send answer and finish" : "Send answer"}
            </button>
            <button type="button" onClick={() => advance(null)} className={btnOutline}>
              Skip question
            </button>
            {hasAnswers && !last && (
              <button type="button" onClick={() => props.onFinish(turns)} className={btnGhost}>
                Finish early
              </button>
            )}
          </div>
          {last && !hasAnswers && (
            <p className="mt-4 text-sm text-muted-foreground">Answer at least one question to get feedback.</p>
          )}
        </form>
      )}
    </section>
  );
}
