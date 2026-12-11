import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Mic, PhoneOff, Repeat, SkipForward } from "lucide-react";

import { candidateWordCount, type InterviewContext, type Turn } from "@/lib/interview";

import { btn, btnLive, eyebrow } from "../styles";
import { Transcript } from "./Transcript";

// Voice interview that runs entirely in the browser: the question is read aloud with the browser's
// speech synthesis and the answer is captured with its speech recognition (Chrome, Edge and Safari).
// No audio is sent to this app's server; the transcript feeds the same feedback step as typing.

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};
type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

type Phase = "idle" | "asking" | "listening" | "done";

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function VoiceInterview(props: {
  interview: InterviewContext;
  onFinish: (turns: Turn[]) => void;
  onBack: () => void;
}) {
  const { questions } = props.interview;
  const { onFinish } = props;
  const [supported, setSupported] = useState(true);
  const [phase, setPhase] = useState<Phase>("idle");
  const [index, setIndex] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [live, setLive] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);

  const turnsRef = useRef<Turn[]>([]);
  const indexRef = useRef(0);
  const answerRef = useRef("");
  const interimRef = useRef("");
  const recRef = useRef<Recognition | null>(null);
  const wantListening = useRef(false);
  const alive = useRef(true);
  const token = useRef(0);
  const captionsEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSupported(recognitionConstructor() !== null);
    alive.current = true;
    return () => {
      alive.current = false;
      token.current += 1;
      wantListening.current = false;
      const rec = recRef.current;
      recRef.current = null;
      if (rec) {
        rec.onend = null;
        try {
          rec.abort();
        } catch {
          /* already stopped */
        }
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (phase !== "asking" && phase !== "listening") return;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const addTurn = useCallback((turn: Turn) => {
    turnsRef.current = [...turnsRef.current, turn];
    setTurns(turnsRef.current);
  }, []);

  const stopListening = useCallback(() => {
    wantListening.current = false;
    const rec = recRef.current;
    recRef.current = null;
    if (!rec) return;
    rec.onend = null;
    rec.onresult = null;
    try {
      rec.abort();
    } catch {
      /* already stopped */
    }
  }, []);

  const listen = useCallback(() => {
    const Ctor = recognitionConstructor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || "en-US";
    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result) continue;
        const text = result[0].transcript;
        if (result.isFinal) answerRef.current += `${text} `;
        else interim += text;
      }
      interimRef.current = interim;
      setLive(`${answerRef.current}${interim}`.trim());
    };
    rec.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        wantListening.current = false;
        setNotice("Microphone access is blocked. Allow it in your browser's address bar, or go back and use the typed interview.");
      } else if (event.error === "audio-capture") {
        wantListening.current = false;
        setNotice("No microphone was found. Connect one, or go back and use the typed interview.");
      }
    };
    // Browsers end recognition after a pause; keep it going until the answer is submitted.
    rec.onend = () => {
      if (!wantListening.current || !alive.current) return;
      interimRef.current = "";
      try {
        rec.start();
      } catch {
        /* already started */
      }
    };
    recRef.current = rec;
    wantListening.current = true;
    try {
      rec.start();
    } catch {
      setNotice("We couldn't start the microphone. Try again.");
    }
  }, []);

  /** Reads question `i` aloud, then starts listening for the answer. */
  const deliver = useCallback(
    (i: number) => {
      const question = questions[i];
      if (question === undefined) return;
      const mine = ++token.current;
      stopListening();
      setPhase("asking");
      const next = () => {
        if (!alive.current || mine !== token.current) return;
        setPhase("listening");
        listen();
      };
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        next();
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(question);
      utterance.lang = navigator.language || "en-US";
      let called = false;
      const once = () => {
        if (called) return;
        called = true;
        next();
      };
      utterance.onend = once;
      utterance.onerror = once;
      window.speechSynthesis.speak(utterance);
    },
    [listen, questions, stopListening],
  );

  const ask = useCallback(
    (i: number) => {
      const question = questions[i];
      if (question === undefined) return;
      indexRef.current = i;
      setIndex(i);
      answerRef.current = "";
      interimRef.current = "";
      setLive("");
      addTurn({ role: "interviewer", text: question });
      deliver(i);
    },
    [addTurn, deliver, questions],
  );

  const commitAnswer = useCallback(() => {
    const text = `${answerRef.current}${interimRef.current}`.replace(/\s+/g, " ").trim();
    answerRef.current = "";
    interimRef.current = "";
    setLive("");
    if (text) addTurn({ role: "candidate", text });
  }, [addTurn]);

  const complete = useCallback(() => {
    token.current += 1;
    stopListening();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setPhase("done");
    if (candidateWordCount(turnsRef.current) >= 5) onFinish(turnsRef.current);
    else setNotice("We didn't hear any answers, so there is nothing to give feedback on yet.");
  }, [onFinish, stopListening]);

  function start() {
    turnsRef.current = [];
    setTurns([]);
    setNotice(null);
    setSeconds(0);
    ask(0);
  }

  function next() {
    stopListening();
    commitAnswer();
    if (indexRef.current >= questions.length - 1) complete();
    else ask(indexRef.current + 1);
  }

  function endEarly() {
    stopListening();
    commitAnswer();
    complete();
  }

  function skipVoice() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  function repeat() {
    answerRef.current = "";
    interimRef.current = "";
    setLive("");
    deliver(indexRef.current);
  }

  useEffect(() => {
    captionsEnd.current?.scrollIntoView({ block: "nearest" });
  }, [turns, live]);

  const displayTurns = useMemo<Turn[]>(
    () => (live ? [...turns, { role: "candidate", text: live }] : turns),
    [turns, live],
  );
  const last = index >= questions.length - 1;
  const idle = phase === "idle" || phase === "done";
  const asking = phase === "asking";
  const listening = phase === "listening";
  const answered = candidateWordCount(turns) >= 5;
  const statusText = {
    idle: "Ready when you are",
    asking: "Maya is asking…",
    listening: "Listening. Answer out loud",
    done: "The interview has ended",
  }[phase];

  if (!supported) {
    return (
      <section className="rounded-3xl bg-primary-deep p-8 text-primary-foreground shadow-soft">
        <h1 className="font-display text-3xl">Voice isn't available in this browser</h1>
        <p className="mt-3 max-w-xl text-primary-foreground/80">
          Voice answers need your browser's speech recognition. Open this page in Chrome, Edge or Safari, or choose the
          typed interview instead.
        </p>
        <button type="button" onClick={props.onBack} className={`${btn} mt-6 bg-primary-foreground text-primary-deep`}>
          Back to questions
        </button>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-3xl bg-primary-deep text-primary-foreground shadow-soft">
      <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="flex flex-col items-center text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-foreground/60">
            Step 3 of 3 · {props.interview.roleTitle}
          </p>
          <div className="relative mt-8 grid size-44 place-items-center">
            {(asking || listening) && (
              <span className="absolute inset-0 rounded-full bg-live/30 motion-safe:animate-ping [animation-duration:2.4s]" />
            )}
            <span
              className={`relative grid size-36 place-items-center rounded-full font-display text-5xl ${
                asking || listening ? "bg-live text-live-foreground" : "bg-primary text-primary-foreground"
              }`}
            >
              M
            </span>
          </div>
          <h1 className="mt-6 font-display text-4xl">Maya</h1>
          <p role="status" className="mt-1 text-primary-foreground/75">
            {statusText}
            {(asking || listening) && <span className="ml-2 tabular-nums">{clock(seconds)}</span>}
          </p>
          {(asking || listening) && (
            <p className="mt-1 text-sm text-primary-foreground/60">
              Question {index + 1} of {questions.length}
            </p>
          )}

          <div className="mt-7 flex flex-wrap justify-center gap-2">
            {idle && (
              <button type="button" onClick={start} className={`${btnLive} px-7 py-3 text-base`}>
                <Mic className="size-4" />
                {phase === "done" ? "Start again" : "Start interview"}
              </button>
            )}
            {asking && (
              <button type="button" onClick={skipVoice} className={`${btn} bg-primary text-primary-foreground hover:bg-primary/80`}>
                <SkipForward className="size-4" />
                Skip the voice
              </button>
            )}
            {listening && (
              <>
                <button type="button" onClick={next} className={btnLive}>
                  <SkipForward className="size-4" />
                  {last ? "Done, finish interview" : "Done, next question"}
                </button>
                <button type="button" onClick={repeat} className={`${btn} bg-primary text-primary-foreground hover:bg-primary/80`}>
                  <Repeat className="size-4" />
                  Repeat question
                </button>
              </>
            )}
            {(asking || listening) && (
              <button type="button" onClick={endEarly} className={`${btn} bg-primary text-primary-foreground hover:bg-primary/80`}>
                <PhoneOff className="size-4" />
                End early
              </button>
            )}
          </div>

          {phase === "done" && answered && (
            <button
              type="button"
              onClick={() => onFinish(turnsRef.current)}
              className={`${btn} mt-3 bg-primary-foreground text-primary-deep`}
            >
              Get feedback on my answers so far
            </button>
          )}
          {idle && (
            <button
              type="button"
              onClick={props.onBack}
              className="mt-4 text-sm text-primary-foreground/70 underline underline-offset-4 hover:text-primary-foreground"
            >
              Back to questions
            </button>
          )}

          {notice && <p role="alert" className="mt-5 rounded-2xl bg-primary p-3 text-sm">{notice}</p>}
          {idle && !notice && (
            <p className="mt-5 max-w-xs text-sm text-primary-foreground/60">
              Allow microphone access when asked. A quiet room and headphones work best. Speak your answer, then press
              “Done”.
            </p>
          )}
        </div>

        <div className="min-w-0 rounded-2xl bg-primary/60 p-5">
          <h2 className={`${eyebrow} text-primary-foreground/60`}>Live captions</h2>
          <div className="mt-4 max-h-[26rem] overflow-y-auto pr-2 text-sm" aria-live="polite">
            {displayTurns.length === 0 ? (
              <p className="text-primary-foreground/60">What you and Maya say will appear here.</p>
            ) : (
              <Transcript turns={displayTurns} tone="dark" />
            )}
            <div ref={captionsEnd} />
          </div>
        </div>
      </div>
    </section>
  );
}
