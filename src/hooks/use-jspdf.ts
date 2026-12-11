import { useEffect, useState } from "react";

type JsPdfModule = typeof import("jspdf");

/**
 * Loads jsPDF in the browser ahead of the click, so a download button can build and hand
 * over the file synchronously (browsers drop the click's permission after an await).
 */
export function useJsPdf(): JsPdfModule | null {
  const [mod, setMod] = useState<JsPdfModule | null>(null);
  useEffect(() => {
    let active = true;
    void import("jspdf").then((loaded) => {
      if (active) setMod(loaded);
    });
    return () => {
      active = false;
    };
  }, []);
  return mod;
}
