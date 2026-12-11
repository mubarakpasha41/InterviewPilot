import { describe, expect, it } from "vitest";

import { buildTurns, candidateWordCount, clampScore, levelLabel, setupSchema } from "@/lib/interview";

describe("buildTurns", () => {
  it("joins fragments of one speaker and keeps the text exactly", () => {
    expect(
      buildTurns([
        { role: "interviewer", text: "Tell me ", startMs: 0 },
        { role: "interviewer", text: "about yourself.", startMs: 400 },
        { role: "candidate", text: " I am a ", startMs: 2000 },
        { role: "candidate", text: "nurse.", startMs: 2600 },
      ]),
    ).toEqual([
      { role: "interviewer", text: "Tell me about yourself." },
      { role: "candidate", text: "I am a nurse." },
    ]);
  });

  it("puts a late fragment where it was spoken", () => {
    const turns = buildTurns([
      { role: "interviewer", text: "First question.", startMs: 0 },
      { role: "interviewer", text: "Second question.", startMs: 9000 },
      { role: "candidate", text: "My late answer.", startMs: 4000 },
    ]);
    expect(turns.map((turn) => turn.role)).toEqual(["interviewer", "candidate", "interviewer"]);
  });
});

describe("interview rules", () => {
  it("counts only the candidate's words", () => {
    expect(
      candidateWordCount([
        { role: "interviewer", text: "Why this role?" },
        { role: "candidate", text: "Because I like it" },
      ]),
    ).toBe(4);
  });

  it("keeps scores inside their range", () => {
    expect(clampScore(140, 100)).toBe(100);
    expect(clampScore(-3, 10)).toBe(0);
    expect(clampScore(7.6, 10)).toBe(8);
  });

  it("asks between 3 and 8 questions", () => {
    const base = { jobDescription: "x".repeat(100), level: "Senior", focus: "Mixed", candidateType: "Experienced" };
    expect(setupSchema.safeParse({ ...base, questionCount: 2 }).success).toBe(false);
    expect(setupSchema.safeParse({ ...base, questionCount: 9 }).success).toBe(false);
    expect(setupSchema.safeParse({ ...base, questionCount: 5 }).success).toBe(true);
  });
});

describe("candidate profile", () => {
  const base = { jobDescription: "x".repeat(100), level: "Entry level", focus: "Mixed", questionCount: 5 };

  it("accepts a fresher with or without a resume", () => {
    expect(setupSchema.safeParse({ ...base, candidateType: "Fresher" }).success).toBe(true);
    expect(setupSchema.safeParse({ ...base, candidateType: "Fresher", resume: "BSc Computer Science, two projects" }).success).toBe(true);
  });

  it("accepts years of experience for an experienced candidate and rejects nonsense", () => {
    expect(setupSchema.safeParse({ ...base, level: "Senior", candidateType: "Experienced", yearsExperience: 8 }).success).toBe(true);
    expect(setupSchema.safeParse({ ...base, candidateType: "Experienced", yearsExperience: 80 }).success).toBe(false);
    expect(setupSchema.safeParse({ ...base, candidateType: "Student" }).success).toBe(false);
  });

  it("limits the resume length", () => {
    expect(setupSchema.safeParse({ ...base, candidateType: "Fresher", resume: "r".repeat(12001) }).success).toBe(false);
  });

  it("labels the candidate for screens and PDFs", () => {
    expect(levelLabel({ candidateType: "Fresher", level: "Entry level", yearsExperience: undefined })).toBe("Fresher");
    expect(levelLabel({ candidateType: "Experienced", level: "Senior", yearsExperience: 8 })).toBe("Senior · 8 yrs");
  });
});
