import { useRef, useState } from "react";
import { FileText, Minus, Plus, Sparkles, Upload, X } from "lucide-react";

import {
  CANDIDATE_TYPES,
  EXPERIENCED_LEVELS,
  FOCUS_AREAS,
  MAX_JD_LENGTH,
  MAX_QUESTIONS,
  MAX_RESUME_LENGTH,
  MAX_YEARS,
  MIN_JD_LENGTH,
  MIN_QUESTIONS,
  type CandidateType,
  type SetupInput,
} from "@/lib/interview";
import { extractResumeText } from "@/lib/resume-parse";

import { btnOutline, btnPrimary, card, eyebrow } from "../styles";

function Choice<T extends string>(props: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className={eyebrow}>{props.label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {props.options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={props.value === option}
            onClick={() => props.onChange(option)}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              props.value === option
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card hover:bg-secondary"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Stepper(props: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <div>
      <p className={eyebrow} id={`${props.label.replace(/\s+/g, "-")}-label`}>
        {props.label}
      </p>
      <div className="mt-2 inline-flex items-center gap-3 rounded-full border border-input bg-card p-1">
        <button
          type="button"
          aria-label={`Decrease ${props.label.toLowerCase()}`}
          disabled={props.value <= props.min}
          onClick={() => props.onChange(Math.max(props.min, props.value - 1))}
          className="grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-40"
        >
          <Minus className="size-4" />
        </button>
        <output aria-labelledby={`${props.label.replace(/\s+/g, "-")}-label`} className="w-8 text-center text-lg font-medium tabular-nums">
          {props.value}
        </output>
        <button
          type="button"
          aria-label={`Increase ${props.label.toLowerCase()}`}
          disabled={props.value >= props.max}
          onClick={() => props.onChange(Math.min(props.max, props.value + 1))}
          className="grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-40"
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function SetupForm(props: {
  initial: SetupInput | null;
  pending: boolean;
  error: string | null;
  onSubmit: (input: SetupInput) => void;
}) {
  const [jobDescription, setJobDescription] = useState(props.initial?.jobDescription ?? "");
  const [candidateType, setCandidateType] = useState<CandidateType>(props.initial?.candidateType ?? "Fresher");
  const [experiencedLevel, setExperiencedLevel] = useState<(typeof EXPERIENCED_LEVELS)[number]>(
    props.initial && props.initial.level !== "Entry level"
      ? (props.initial.level as (typeof EXPERIENCED_LEVELS)[number])
      : "Mid level",
  );
  const [years, setYears] = useState(props.initial?.yearsExperience ?? 3);
  const [focus, setFocus] = useState(props.initial?.focus ?? "Mixed");
  const [questionCount, setQuestionCount] = useState(props.initial?.questionCount ?? 5);
  const [resume, setResume] = useState(props.initial?.resume ?? "");
  const [resumeName, setResumeName] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const length = jobDescription.trim().length;
  const tooShort = length < MIN_JD_LENGTH;
  const experienced = candidateType === "Experienced";

  async function onFile(file: File | undefined) {
    if (!file) return;
    setResumeError(null);
    setReading(true);
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("That file is over 5 MB.");
      const text = (await extractResumeText(file)).trim();
      if (text.length < 30) throw new Error("We couldn't find readable text in that file. Paste your resume text instead.");
      setResume(text.slice(0, MAX_RESUME_LENGTH));
      setResumeName(file.name);
    } catch (error) {
      setResumeError(error instanceof Error ? error.message : "We couldn't read that file. Paste your resume text instead.");
    } finally {
      setReading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function submit() {
    const trimmedResume = resume.trim();
    props.onSubmit({
      jobDescription: jobDescription.trim(),
      level: experienced ? experiencedLevel : "Entry level",
      focus,
      questionCount,
      candidateType,
      ...(experienced ? { yearsExperience: years } : {}),
      ...(trimmedResume ? { resume: trimmedResume } : {}),
    });
  }

  return (
    <form
      className={`${card} p-6 sm:p-9`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!tooShort) submit();
      }}
    >
      <p className={eyebrow}>Step 1 of 3</p>
      <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">Tell us about the role and you</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">
        Your interviewer reads the job description and, if you add it, your resume, then writes questions for you.
      </p>

      <label htmlFor="jd" className={`${eyebrow} mt-8 block`}>
        Job description
      </label>
      <textarea
        id="jd"
        value={jobDescription}
        onChange={(event) => setJobDescription(event.target.value.slice(0, MAX_JD_LENGTH))}
        rows={9}
        placeholder="Paste the full job posting here: responsibilities, requirements, tools…"
        className="mt-2 w-full resize-y rounded-2xl border border-input bg-background p-4 text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-ring"
      />
      <p className="mt-1 text-xs text-muted-foreground">
        {tooShort
          ? `Add at least ${MIN_JD_LENGTH} characters (${length} so far).`
          : `${length.toLocaleString()} of ${MAX_JD_LENGTH.toLocaleString()} characters`}
      </p>

      <div className="mt-7 grid gap-7 sm:grid-cols-2">
        <Choice label="I am a" options={CANDIDATE_TYPES} value={candidateType} onChange={setCandidateType} />
        <Choice label="Question focus" options={FOCUS_AREAS} value={focus} onChange={setFocus} />
      </div>

      {experienced ? (
        <div className="mt-7 grid gap-7 sm:grid-cols-2">
          <Choice label="Your level" options={EXPERIENCED_LEVELS} value={experiencedLevel} onChange={setExperiencedLevel} />
          <Stepper label="Years of experience" value={years} min={0} max={MAX_YEARS} onChange={setYears} />
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          As a fresher you will get questions about your education, projects, internships and fundamentals.
        </p>
      )}

      <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="resume" className={eyebrow}>
            Your resume <span className="font-normal normal-case tracking-normal">(optional, recommended)</span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain"
              className="sr-only"
              id="resume-file"
              onChange={(event) => void onFile(event.target.files?.[0])}
            />
            <button type="button" disabled={reading} onClick={() => fileInput.current?.click()} className={btnOutline}>
              <Upload className="size-4" />
              {reading ? "Reading…" : "Upload PDF or TXT"}
            </button>
            {resume && (
              <button
                type="button"
                onClick={() => {
                  setResume("");
                  setResumeName(null);
                  setResumeError(null);
                }}
                className={btnOutline}
              >
                <X className="size-4" />
                Remove
              </button>
            )}
          </div>
        </div>
        {resumeName && (
          <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="size-4" />
            {resumeName} — check the text below before you continue.
          </p>
        )}
        <textarea
          id="resume"
          value={resume}
          onChange={(event) => setResume(event.target.value.slice(0, MAX_RESUME_LENGTH))}
          rows={6}
          placeholder="Upload a file or paste your resume text here. Your interviewer will ask about your own projects and experience."
          className="mt-2 w-full resize-y rounded-2xl border border-input bg-background p-4 text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-ring"
        />
        <p className="mt-1 text-xs text-muted-foreground">
          {resume.length.toLocaleString()} of {MAX_RESUME_LENGTH.toLocaleString()} characters. The text is sent to the AI
          provider to write your questions and feedback; it is not saved in your history.
        </p>
        {resumeError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {resumeError}
          </p>
        )}
      </div>

      <div className="mt-7">
        <p className={eyebrow} id="count-label">
          Number of questions
        </p>
        <div className="mt-2 inline-flex items-center gap-3 rounded-full border border-input bg-card p-1">
          <button
            type="button"
            aria-label="Fewer questions"
            disabled={questionCount <= MIN_QUESTIONS}
            onClick={() => setQuestionCount((count) => Math.max(MIN_QUESTIONS, count - 1))}
            className="grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-40"
          >
            <Minus className="size-4" />
          </button>
          <output aria-labelledby="count-label" className="w-6 text-center text-lg font-medium tabular-nums">
            {questionCount}
          </output>
          <button
            type="button"
            aria-label="More questions"
            disabled={questionCount >= MAX_QUESTIONS}
            onClick={() => setQuestionCount((count) => Math.min(MAX_QUESTIONS, count + 1))}
            className="grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-40"
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>

      {props.error && (
        <p role="alert" className="mt-6 rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
          {props.error}
        </p>
      )}

      <button type="submit" disabled={tooShort || props.pending || reading} className={`${btnPrimary} mt-8 px-7 py-3 text-base`}>
        <Sparkles className="size-4" />
        {props.pending ? "Writing your questions…" : "Prepare my interview"}
      </button>
    </form>
  );
}
