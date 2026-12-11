import type React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, FileDown, Mic } from "lucide-react";

import { btnOutline, btnPrimary, card, eyebrow } from "@/components/styles";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "InterviewPilot — AI mock interviews from your job description" },
      {
        name: "description",
        content:
          "Paste a job description and practise a live mock interview with an AI interviewer, by voice or by typing. Get written feedback and download your questions and report.",
      },
      { property: "og:title", content: "InterviewPilot — AI mock interviews from your job description" },
      {
        property: "og:description",
        content: "A live mock interview built from your job description, with feedback you can download.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  {
    icon: ClipboardList,
    title: "Paste the job description",
    text: "Your interviewer writes questions for that exact role, level and focus.",
  },
  {
    icon: Mic,
    title: "Do the interview live",
    text: "Answer out loud to a speaking interviewer, or type your answers if you prefer.",
  },
  {
    icon: FileDown,
    title: "Get feedback you can keep",
    text: "A score, what worked, what to fix and a stronger answer for every question, as a PDF.",
  },
];

function Index() {
  return (
    <main className="mx-auto max-w-5xl px-5 pb-20">
      <section className="py-12 sm:py-20">
        <p className={`${eyebrow} animate-rise text-primary`}>AI mock interviews</p>
        <h1
          className="animate-rise mt-4 max-w-3xl font-display text-6xl leading-[0.95] sm:text-8xl"
          style={{ "--delay": "120ms" } as React.CSSProperties}
        >
          Sit the interview <em className="text-shine pr-2">before</em> the interview.
        </h1>
        <p
          className="animate-rise mt-6 max-w-xl text-lg text-muted-foreground"
          style={{ "--delay": "260ms" } as React.CSSProperties}
        >
          InterviewPilot reads your job description, interviews you live and tells you exactly how to answer better
          next time.
        </p>
        <div className="animate-rise mt-8 flex flex-wrap gap-3" style={{ "--delay": "400ms" } as React.CSSProperties}>
          <Link to="/interview" className={`${btnPrimary} btn-pulse px-7 py-3 text-base`}>
            Start a mock interview
          </Link>
          <Link to="/dashboard" className={`${btnOutline} px-7 py-3 text-base`}>
            My past interviews
          </Link>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        {steps.map((step, index) => (
          <div
            key={step.title}
            className={`${card} animate-rise p-6`}
            style={{ "--delay": `${550 + index * 140}ms` } as React.CSSProperties}
          >
            <div className="flex items-center justify-between">
              <step.icon className="animate-float size-6 text-primary" />
              <span className="font-display text-4xl text-live">{index + 1}</span>
            </div>
            <h2 className="mt-5 font-display text-2xl">{step.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
