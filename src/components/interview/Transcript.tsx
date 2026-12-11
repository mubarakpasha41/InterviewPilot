import type { Turn } from "@/lib/interview";

export function Transcript({ turns, tone = "light" }: { turns: readonly Turn[]; tone?: "light" | "dark" }) {
  const label = tone === "dark" ? "text-primary-foreground/60" : "text-muted-foreground";
  return (
    <ol className="space-y-4">
      {turns.map((turn, index) => (
        <li key={index}>
          <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${label}`}>
            {turn.role === "candidate" ? "You" : "Interviewer"}
          </p>
          <p className="mt-1 whitespace-pre-wrap leading-relaxed">{turn.text}</p>
        </li>
      ))}
    </ol>
  );
}
