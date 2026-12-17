import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

function installHeaders(server) {
  const rules = readFileSync(new URL('./public/_headers', import.meta.url), 'utf8')
    .trim().split(/\r?\n(?=\/)/).map(block => block.split(/\s+Content-Security-Policy:\s*/));
  server.middlewares.use((req, res, next) => {
    const path = req.url.split('?')[0];
    for (const [pattern, policy] of rules) {
      if (pattern.endsWith('*') ? path.startsWith(pattern.slice(0,-1)) : path === pattern)
        res.setHeader('Content-Security-Policy', policy);
    }
    next();
  });
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: "dev-only-react-refresh",
      apply: "serve",
      transformIndexHtml(html) {
        return html.replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>/i, "");
      },
    },
    {name: "local-headers",configureServer: installHeaders,configurePreviewServer: installHeaders},
  ],
  base: "./",
});
