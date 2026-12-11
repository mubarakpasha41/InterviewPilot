import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import {
  feedbackSchema,
  planSchema,
  reviewInputSchema,
  setupSchema,
  transcriptSchema,
  type InterviewSummary,
  type ReviewResult,
  type SavedInterview,
} from "./interview";
import { createFeedback, createInterviewPlan } from "./interview.server";

export const prepareInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => setupSchema.parse(data))
  .handler(async ({ data }) => createInterviewPlan(data));

/** Writes the feedback and saves the interview to the caller's history. */
export const reviewInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => reviewInputSchema.parse(data))
  .handler(async ({ data, context }): Promise<ReviewResult> => {
    const result = await createFeedback(data);
    if (!result.ok) return result;
    const { data: row, error } = await context.supabase
      .from("interviews")
      .insert({
        user_id: context.userId,
        role_title: data.roleTitle,
        level: data.level,
        focus: data.focus,
        mode: data.mode,
        job_description: data.jobDescription,
        questions: data.questions,
        transcript: data.transcript,
        feedback: result.feedback,
        overall_score: result.feedback.overallScore,
      })
      .select("id")
      .single();
    if (error) console.error(error);
    return { ...result, savedId: row?.id ?? null };
  });

export const listInterviews = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<InterviewSummary[]> => {
    const { data, error } = await context.supabase
      .from("interviews")
      .select("id, role_title, level, mode, overall_score, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Could not load your interviews");
    return data.map((row) => ({
      id: row.id,
      roleTitle: row.role_title,
      level: row.level,
      mode: row.mode,
      overallScore: row.overall_score,
      createdAt: row.created_at,
    }));
  });

const idInput = z.object({ id: z.string().uuid() });

export const getInterview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }): Promise<SavedInterview | null> => {
    const { data: row, error } = await context.supabase
      .from("interviews")
      .select("id, role_title, level, mode, overall_score, created_at, questions, transcript, feedback")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error("Could not load this interview");
    if (!row) return null;
    return {
      id: row.id,
      roleTitle: row.role_title,
      level: row.level,
      mode: row.mode,
      overallScore: row.overall_score,
      createdAt: row.created_at,
      plan: { roleTitle: row.role_title, questions: planSchema.shape.questions.parse(row.questions) },
      transcript: transcriptSchema.parse(row.transcript),
      feedback: feedbackSchema.parse(row.feedback),
    };
  });

export const deleteInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("interviews").delete().eq("id", data.id);
    if (error) throw new Error("Could not delete this interview");
    return { ok: true };
  });
