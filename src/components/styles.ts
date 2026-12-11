// Shared class recipes so buttons and cards look the same on every screen.
export const btn =
  "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50";
export const btnPrimary = `${btn} bg-primary text-primary-foreground hover:bg-primary/85 btn-glow`;
export const btnOutline = `${btn} border border-input bg-card text-foreground hover:bg-secondary hover:border-primary btn-glow`;
export const btnGhost = `${btn} text-muted-foreground hover:bg-secondary hover:text-foreground`;
export const btnLive = `${btn} bg-live text-live-foreground hover:opacity-90 btn-glow`;
export const card = "rounded-3xl border border-border bg-card shadow-soft lift";
export const eyebrow = "text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground";
