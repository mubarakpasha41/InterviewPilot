import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Keyboard, Mic, Plus, Trash2 } from "lucide-react";

import { btnOutline, btnPrimary, card, eyebrow } from "@/components/styles";
import { deleteInterview } from "@/lib/interview.functions";
import { interviewsQuery } from "@/lib/interview.queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "My interviews — InterviewPilot" },
      { name: "description", content: "Your past mock interviews and feedback." },
      { property: "og:title", content: "My interviews — InterviewPilot" },
      { property: "og:description", content: "Your past mock interviews and feedback." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(interviewsQuery),
  component: Dashboard,
  errorComponent: DashboardError,
  notFoundComponent: () => <p className="p-10 text-center">Page not found.</p>,
});

function DashboardError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-md px-5 py-20 text-center">
      <h1 className="font-display text-3xl">Your interviews didn't load</h1>
      <button
        type="button"
        className={`${btnPrimary} mt-6`}
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </main>
  );
}

function Dashboard() {
  const { data: interviews } = useSuspenseQuery(interviewsQuery);
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteInterview);
  const deletion = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["interviews"] }),
  });

  return (
    <main className="mx-auto max-w-5xl px-5 pb-20 pt-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <p className={eyebrow}>Your practice</p>
          <h1 className="mt-2 font-display text-5xl leading-tight">My interviews</h1>
        </div>
        <Link to="/interview" className={btnPrimary}>
          <Plus className="size-4" />
          New interview
        </Link>
      </div>

      {interviews.length === 0 ? (
        <div className={`${card} mt-8 p-10 text-center`}>
          <h2 className="font-display text-3xl">No interviews yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-muted-foreground">
            Paste a job description and do your first mock interview. Your feedback will be saved here.
          </p>
          <Link to="/interview" className={`${btnPrimary} mt-6`}>
            Start a mock interview
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {interviews.map((interview) => (
            <li
              key={interview.id}
              className={`${card} grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 p-4 sm:p-5`}
            >
              <span className="grid size-14 place-items-center rounded-full bg-primary font-display text-2xl text-primary-foreground">
                {interview.overallScore}
              </span>
              <div className="min-w-0">
                <Link
                  to="/interviews/$id"
                  params={{ id: interview.id }}
                  className="block truncate font-display text-2xl hover:underline"
                >
                  {interview.roleTitle}
                </Link>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                  {interview.mode === "typed" ? <Keyboard className="size-3.5" /> : <Mic className="size-3.5" />}
                  {interview.mode === "typed" ? "Typed" : "Voice"} · {interview.level} ·{" "}
                  {new Date(interview.createdAt).toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Link to="/interviews/$id" params={{ id: interview.id }} className={`${btnOutline} max-sm:hidden`}>
                  View feedback
                </Link>
                <button
                  type="button"
                  aria-label={`Delete interview for ${interview.roleTitle}`}
                  disabled={deletion.isPending}
                  onClick={() => {
                    if (window.confirm("Delete this interview and its feedback?")) deletion.mutate(interview.id);
                  }}
                  className="grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {deletion.isError && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          That interview couldn't be deleted. Please try again.
        </p>
      )}
    </main>
  );
}
