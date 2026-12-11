import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

// Plain Vite config: no hosted-platform wrapper. Server code reads secrets (OPENAI_API_KEY, ...)
// from process.env, so copy every variable from .env into process.env while developing.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }
  return {
    server: { port: 3000 },
    plugins: [
      tsConfigPaths(),
      // Use src/server.ts (our SSR error wrapper) as the server entry.
      tanstackStart({ server: { entry: "server" } }),
      nitro(),
      viteReact(),
      tailwindcss(),
    ],
  };
});
