import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { ReadyScreen } from "@/components/interview/ReadyScreen";
import { ReportView } from "@/components/interview/ReportView";
import { SetupForm } from "@/components/interview/SetupForm";
import { TypedInterview } from "@/components/interview/TypedInterview";
import { VoiceInterview } from "@/components/interview/VoiceInterview";
import { btnOutline, btnPrimary, card } from "@/components/styles";
import { levelLabel, type InterviewMode, type InterviewPlan, type SetupInput, type Turn } from "@/lib/interview";
import { prepareInterview, reviewInterview } from "@/lib/interview.functions";

export const Route = createFileRoute("/_authenticated/interview")({
  head: () => ({
    meta: [
      { title: "New mock interview — InterviewPilot" },
      { name: "description", content: "Paste a job description, add your resume and start a mock interview." },
      { property: "og:title", content: "New mock interview — InterviewPilot" },
      { property: "og:description", content: "Paste a job description and start a live mock interview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: InterviewFlow,
});

type Stage = "setup" | "ready" | InterviewMode | "report";

function InterviewFlow() {
  const queryClient = useQueryClient();
  const [stage, setStage] = useState<Stage>("setup");
  const [setup, setSetup] = useState<SetupInput | null>(null);
  const [plan, setPlan] = useState<InterviewPlan | null>(null);
  const [mode, setMode] = useState<InterviewMode>("voice");
  const [turns, setTurns] = useState<Turn[]>([]);

  const prepareFn = useServerFn(prepareInterview);
  const reviewFn = useServerFn(reviewInterview);

  const prepare = useMutation({
    mutationFn: (input: SetupInput) => prepareFn({ data: input }),
    onSuccess: (result, input) => {
      if (!result.ok) return;
      setSetup(input);
      setPlan(result.plan);
      setStage("ready");
    },
  });

  const review = useMutation({
    mutationFn: (input: { setup: SetupInput; plan: InterviewPlan; mode: InterviewMode; turns: Turn[] }) =>
      reviewFn({
        data: {
          roleTitle: input.plan.roleTitle,
          level: input.setup.level,
          focus: input.setup.focus,
          mode: input.mode,
          candidateType: input.setup.candidateType,
          ...(input.setup.yearsExperience !== undefined ? { yearsExperience: input.setup.yearsExperience } : {}),
          ...(input.setup.resume ? { resume: input.setup.resume } : {}),
          jobDescription: input.setup.jobDescription,
          questions: input.plan.questions,
          transcript: input.turns,
        },
      }),
    onSuccess: (result) => {
      if (result.ok && result.savedId) void queryClient.invalidateQueries({ queryKey: ["interviews"] });
    },
  });

  function finish(finished: Turn[], finishedMode: InterviewMode) {
    if (!setup || !plan) return;
    setTurns(finished);
    setStage("report");
    review.mutate({ setup, plan, mode: finishedMode, turns: finished });
  }

  const prepareError = prepare.isError
    ? "We couldn't prepare the questions. Please try again."
    : prepare.data && !prepare.data.ok
      ? prepare.data.error
      : null;
  const reviewError = review.isError
    ? "We couldn't write your feedback. Please try again."
    : review.data && !review.data.ok
      ? review.data.error
      : null;

  return (
    <main className="mx-auto max-w-5xl px-5 pb-20 pt-2">
      {stage === "setup" && (
        <SetupForm
          initial={setup}
          pending={prepare.isPending}
          error={prepareError}
          onSubmit={(input) => prepare.mutate(input)}
        />
      )}

      {stage === "ready" && plan && setup && (
        <ReadyScreen
          plan={plan}
          level={levelLabel(setup)}
          onBack={() => setStage("setup")}
          onStart={(chosen) => {
            setMode(chosen);
            setStage(chosen);
          }}
        />
      )}

      {stage === "voice" && plan && setup && (
        <VoiceInterview
          interview={{
            roleTitle: plan.roleTitle,
            level: setup.level,
            jobDescription: setup.jobDescription,
            questions: plan.questions.map((item) => item.question),
          }}
          onFinish={(finished) => finish(finished, "voice")}
          onBack={() => setStage("ready")}
        />
      )}

      {stage === "typed" && plan && (
        <TypedInterview
          plan={plan}
          onFinish={(finished) => finish(finished, "typed")}
          onBack={() => setStage("ready")}
        />
      )}

      {stage === "report" && plan && setup && (
        <>
          {review.isPending && (
            <div className={`${card} p-10 text-center`} role="status">
              <div className="mx-auto size-12 rounded-full border-4 border-secondary border-t-live motion-safe:animate-spin" />
              <h1 className="mt-6 font-display text-4xl">Reviewing your interview…</h1>
              <p className="mt-2 text-muted-foreground">
                Your interviewer is writing feedback on every answer. This can take up to a minute.
              </p>
            </div>
          )}
          {!review.isPending && reviewError && (
            <div className={`${card} p-10 text-center`}>
              <h1 className="font-display text-3xl">Your feedback isn't ready</h1>
              <p role="alert" className="mt-2 text-muted-foreground">
                {reviewError}
              </p>
              <button
                type="button"
                className={`${btnPrimary} mt-6`}
                onClick={() => review.mutate({ setup, plan, mode, turns })}
              >
                Try again
              </button>
            </div>
          )}
          {review.data?.ok && (
            <>
              <ReportView
                plan={plan}
                level={levelLabel(setup)}
                feedback={review.data.feedback}
                turns={turns}
                note={
                  review.data.savedId
                    ? "Saved to My interviews."
                    : "This feedback couldn't be saved to your history. Download the report to keep it."
                }
              />
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btnPrimary}
                  onClick={() => {
                    review.reset();
                    setTurns([]);
                    setStage("ready");
                  }}
                >
                  Practise this role again
                </button>
                <button
                  type="button"
                  className={btnOutline}
                  onClick={() => {
                    review.reset();
                    prepare.reset();
                    setSetup(null);
                    setPlan(null);
                    setStage("setup");
                  }}
                >
                  New job description
                </button>
                <Link to="/dashboard" className={btnOutline}>
                  My interviews
                </Link>
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}
