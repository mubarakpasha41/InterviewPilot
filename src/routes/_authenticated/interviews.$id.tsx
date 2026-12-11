import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { ReportView } from "@/components/interview/ReportView";
import { btnGhost, btnPrimary } from "@/components/styles";
import { interviewQuery } from "@/lib/interview.queries";

export const Route = createFileRoute("/_authenticated/interviews/$id")({
  head: () => ({
    meta: [
      { title: "Interview feedback — InterviewPilot" },
      { name: "description", content: "Your saved mock interview feedback." },
      { property: "og:title", content: "Interview feedback — InterviewPilot" },
      { property: "og:description", content: "Your saved mock interview feedback." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound();
    const interview = await context.queryClient.ensureQueryData(interviewQuery(params.id));
    if (!interview) throw notFound();
  },
  component: SavedInterview,
  errorComponent: SavedError,
  notFoundComponent: Missing,
});

function Missing() {
  return (
    <main className="mx-auto max-w-md px-5 py-20 text-center">
      <h1 className="font-display text-3xl">We couldn't find that interview</h1>
      <Link to="/dashboard" className={`${btnPrimary} mt-6`}>
        Back to my interviews
      </Link>
    </main>
  );
}

function SavedError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-md px-5 py-20 text-center">
      <h1 className="font-display text-3xl">This feedback didn't load</h1>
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

function SavedInterview() {
  const { id } = Route.useParams();
  const { data: interview } = useSuspenseQuery(interviewQuery(id));
  if (!interview) return <Missing />;
  return (
    <main className="mx-auto max-w-5xl px-5 pb-20 pt-2">
      <Link to="/dashboard" className={`${btnGhost} mb-3 -ml-3`}>
        ← My interviews
      </Link>
      <ReportView
        plan={interview.plan}
        level={interview.level}
        feedback={interview.feedback}
        turns={interview.transcript}
        note={`Interview taken on ${new Date(interview.createdAt).toLocaleDateString(undefined, { dateStyle: "long" })}.`}
      />
    </main>
  );
}
