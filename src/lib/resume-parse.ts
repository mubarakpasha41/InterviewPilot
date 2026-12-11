// Browser-only: turns an uploaded resume (PDF or plain text) into text for the interviewer.
export async function extractResumeText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return extractPdf(file);
  if (file.type.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".md")) return file.text();
  throw new Error("Upload a PDF or a .txt file, or paste your resume text instead.");
}

async function extractPdf(file: File): Promise<string> {
  // Loaded only when a PDF is chosen, so it never runs on the server.
  const pdfjs = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let number = 1; number <= Math.min(pdf.numPages, 6); number++) {
    const page = await pdf.getPage(number);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
  }
  return pages.join("\n").replace(/[ \t]+/g, " ").trim();
}
