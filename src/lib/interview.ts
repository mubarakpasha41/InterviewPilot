// Client-safe schemas, types and pure helpers shared by the interview screens and the server.
import { z } from "zod";

export const LEVELS = ["Entry level", "Mid level", "Senior", "Lead / Manager"] as const;
export const FOCUS_AREAS = ["Mixed", "Technical", "Behavioural"] as const;
export const MIN_QUESTIONS = 3;
export const MAX_QUESTIONS = 8;
export const MIN_JD_LENGTH = 80;
export const MAX_JD_LENGTH = 8000;
export const MAX_RESUME_LENGTH = 12000;
export const MAX_YEARS = 40;
export const CANDIDATE_TYPES = ["Fresher", "Experienced"] as const;
export type CandidateType = (typeof CANDIDATE_TYPES)[number];
/** Levels offered to an experienced candidate; a fresher is always "Entry level". */
export const EXPERIENCED_LEVELS = ["Mid level", "Senior", "Lead / Manager"] as const;

export const setupSchema = z.object({
  jobDescription: z.string().trim().min(MIN_JD_LENGTH).max(MAX_JD_LENGTH),
  level: z.enum(LEVELS),
  focus: z.enum(FOCUS_AREAS),
  questionCount: z.number().int().min(MIN_QUESTIONS).max(MAX_QUESTIONS),
  candidateType: z.enum(CANDIDATE_TYPES),
  yearsExperience: z.number().int().min(0).max(MAX_YEARS).optional(),
  resume: z.string().trim().max(MAX_RESUME_LENGTH).optional(),
});
export type SetupInput = z.infer<typeof setupSchema>;

/** Short label for screens and PDFs, e.g. "Fresher" or "Senior · 8 yrs". */
export function levelLabel(setup: Pick<SetupInput, "candidateType" | "level" | "yearsExperience">): string {
  if (setup.candidateType === "Fresher") return "Fresher";
  return setup.yearsExperience ? `${setup.level} · ${setup.yearsExperience} yrs` : setup.level;
}

export const planSchema = z.object({
  roleTitle: z.string().trim().min(1).max(120),
  questions: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(400),
        category: z.string().trim().max(40),
        lookingFor: z.string().trim().max(500),
      }),
    )
    .min(1)
    .max(MAX_QUESTIONS),
});
export type InterviewPlan = z.infer<typeof planSchema>;

export const MODES = ["voice", "typed"] as const;
export type InterviewMode = (typeof MODES)[number];

/** The interview details the voice interview needs. */
export const interviewContextSchema = z.object({
  roleTitle: z.string().trim().min(1).max(120),
  level: z.string().trim().min(1).max(40),
  jobDescription: z.string().trim().min(1).max(MAX_JD_LENGTH),
  questions: z.array(z.string().trim().min(1).max(400)).min(1).max(MAX_QUESTIONS),
});
export type InterviewContext = z.infer<typeof interviewContextSchema>;

export type Speaker = "interviewer" | "candidate";
export type Fragment = { role: Speaker; text: string; startMs: number };
export type Turn = { role: Speaker; text: string };

export const transcriptSchema = z
  .array(z.object({ role: z.enum(["interviewer", "candidate"]), text: z.string().min(1).max(8000) }))
  .max(400);

export const reviewInputSchema = z.object({
  roleTitle: z.string().trim().min(1).max(120),
  level: z.enum(LEVELS),
  focus: z.enum(FOCUS_AREAS),
  mode: z.enum(MODES),
  candidateType: z.enum(CANDIDATE_TYPES).optional(),
  yearsExperience: z.number().int().min(0).max(MAX_YEARS).optional(),
  resume: z.string().trim().max(MAX_RESUME_LENGTH).optional(),
  jobDescription: z.string().trim().min(1).max(MAX_JD_LENGTH),
  questions: planSchema.shape.questions,
  transcript: transcriptSchema.min(1),
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;

export const feedbackSchema = z.object({
  overallScore: z.number(),
  verdict: z.string(),
  summary: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  questions: z.array(
    z.object({
      question: z.string(),
      answerSummary: z.string(),
      score: z.number(),
      feedback: z.string(),
      betterAnswer: z.string(),
    }),
  ),
  nextSteps: z.array(z.string()),
});
export type Feedback = z.infer<typeof feedbackSchema>;

export type PrepareResult = { ok: true; plan: InterviewPlan } | { ok: false; error: string };
export type FeedbackResult = { ok: true; feedback: Feedback } | { ok: false; error: string };
/** savedId is null when the feedback was written but could not be saved to the history. */
export type ReviewResult = { ok: true; feedback: Feedback; savedId: string | null } | { ok: false; error: string };

export type InterviewSummary = {
  id: string;
  roleTitle: string;
  level: string;
  mode: string;
  overallScore: number;
  createdAt: string;
};

export type SavedInterview = InterviewSummary & {
  plan: InterviewPlan;
  transcript: Turn[];
  feedback: Feedback;
};

/**
 * Caption fragments arrive out of order and overlap. Order them by when they were spoken
 * (arrival order breaks ties) and join neighbouring fragments of one speaker into a turn,
 * concatenating the text exactly as received.
 */
export function buildTurns(fragments: readonly Fragment[]): Turn[] {
  const ordered = fragments
    .map((fragment, index) => ({ fragment, index }))
    .sort((a, b) => a.fragment.startMs - b.fragment.startMs || a.index - b.index);
  const turns: Turn[] = [];
  for (const { fragment } of ordered) {
    const last = turns[turns.length - 1];
    if (last && last.role === fragment.role) last.text += fragment.text;
    else turns.push({ role: fragment.role, text: fragment.text });
  }
  return turns.map((turn) => ({ ...turn, text: turn.text.trim() })).filter((turn) => turn.text);
}

/** The candidate must have said something real before feedback is worth asking for. */
export function candidateWordCount(turns: readonly Turn[]): number {
  return turns
    .filter((turn) => turn.role === "candidate")
    .reduce((total, turn) => total + turn.text.split(/\s+/).filter(Boolean).length, 0);
}

export function clampScore(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, Math.round(value)));
}
