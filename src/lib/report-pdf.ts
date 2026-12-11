// Builds the downloadable PDFs from data (no screenshots). jsPDF is loaded by the caller
// in the browser and passed in, so this module stays safe to import during SSR.
import type { Feedback, InterviewPlan, Turn } from "./interview";

type JsPdfModule = typeof import("jspdf");

const MARGIN = 56;
const INK: [number, number, number] = [20, 20, 20];
const SOFT: [number, number, number] = [110, 100, 100];
const GREEN: [number, number, number] = [200, 30, 30];

// The built-in PDF fonts cover Latin text only.
function clean(text: string) {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "-")
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, "");
}

function writer(mod: JsPdfModule) {
  const pdf = new mod.jsPDF({ unit: "pt", format: "a4" });
  const width = pdf.internal.pageSize.getWidth() - MARGIN * 2;
  const bottom = pdf.internal.pageSize.getHeight() - MARGIN;
  let y = MARGIN;

  function text(
    value: string,
    options: { size?: number; bold?: boolean; color?: [number, number, number]; indent?: number; after?: number } = {},
  ) {
    const size = options.size ?? 10.5;
    const indent = options.indent ?? 0;
    pdf.setFont("helvetica", options.bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...(options.color ?? INK));
    const lines = pdf.splitTextToSize(clean(value), width - indent) as string[];
    const lineHeight = size * 1.45;
    for (const line of lines) {
      if (y + lineHeight > bottom) {
        pdf.addPage();
        y = MARGIN;
      }
      pdf.text(line, MARGIN + indent, y + size);
      y += lineHeight;
    }
    y += options.after ?? 6;
  }

  return {
    title: (value: string) => text(value, { size: 22, bold: true, color: GREEN, after: 4 }),
    subtitle: (value: string) => text(value, { size: 11, color: SOFT, after: 18 }),
    heading: (value: string) => {
      y += 10;
      text(value, { size: 13.5, bold: true, color: GREEN, after: 6 });
    },
    label: (value: string) => text(value, { size: 9, bold: true, color: SOFT, after: 1 }),
    strong: (value: string) => text(value, { bold: true, after: 3 }),
    para: (value: string, indent = 0) => text(value, { indent }),
    bullet: (value: string) => text(`-  ${value}`, { indent: 6, after: 3 }),
    gap: (points: number) => {
      y += points;
    },
    blob: () => pdf.output("blob"),
  };
}

function today() {
  return new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export function buildQuestionsPdf(mod: JsPdfModule, plan: InterviewPlan, level: string): Blob {
  const doc = writer(mod);
  doc.title("Interview questions");
  doc.subtitle(`${plan.roleTitle} - ${level} - ${today()} - InterviewPilot`);
  plan.questions.forEach((item, index) => {
    doc.label(item.category.toUpperCase());
    doc.strong(`${index + 1}. ${item.question}`);
    doc.para(`A strong answer: ${item.lookingFor}`, 14);
    doc.gap(8);
  });
  return doc.blob();
}

export function buildReportPdf(
  mod: JsPdfModule,
  report: { plan: InterviewPlan; level: string; feedback: Feedback; turns: readonly Turn[] },
): Blob {
  const { plan, feedback } = report;
  const doc = writer(mod);
  doc.title("Mock interview feedback");
  doc.subtitle(`${plan.roleTitle} - ${report.level} - ${today()} - InterviewPilot`);
  doc.strong(`Overall score: ${feedback.overallScore} / 100 - ${feedback.verdict}`);
  doc.para(feedback.summary);

  doc.heading("What went well");
  feedback.strengths.forEach(doc.bullet);
  doc.heading("What to improve");
  feedback.improvements.forEach(doc.bullet);

  doc.heading("Question by question");
  feedback.questions.forEach((item, index) => {
    doc.strong(`${index + 1}. ${item.question}  (${item.score}/10)`);
    doc.label("YOUR ANSWER");
    doc.para(item.answerSummary, 0);
    doc.label("FEEDBACK");
    doc.para(item.feedback, 0);
    doc.label("A STRONGER ANSWER");
    doc.para(item.betterAnswer, 0);
    doc.gap(8);
  });

  doc.heading("Next steps");
  feedback.nextSteps.forEach(doc.bullet);

  doc.heading("Transcript");
  report.turns.forEach((turn) => {
    doc.label(turn.role === "candidate" ? "YOU" : "INTERVIEWER");
    doc.para(turn.text);
  });
  return doc.blob();
}

export function fileSlug(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "interview"
  );
}
