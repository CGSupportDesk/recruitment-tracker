import { defineConfig } from 'vite';
import { execFileSync } from 'node:child_process';
import react from '@vitejs/plugin-react';

function releaseSha() {
  const vercelSha = process.env.VERCEL_GIT_COMMIT_SHA?.trim();
  if (vercelSha) return vercelSha;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

export default defineConfig({
  plugins: [react(), {
    name: 'truhyre-release-marker',
    transformIndexHtml(html) {
      return html.replace('%TRUHYRE_RELEASE_SHA%', releaseSha());
    },
  }],
  build: {
    modulePreload: {
      // Modern browsers support modulepreload natively. The injected fallback
      // runtime otherwise creates a hard dependency on the chart chunk from
      // the entry bundle, even though charts are route-lazy.
      polyfill: false,
      // Charts are only needed after an authenticated dashboard route opens.
      // Do not put the 400KB chart vendor chunk on the login critical path.
      resolveDependencies: (_filename, dependencies) => dependencies.filter((dependency) => !dependency.includes('charts-')),
    },
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('react') || id.includes('scheduler')) return 'react';
          // PDF rendering and DOCX conversion are only needed by the Resume
          // Database/Briefcase routes. Keep them out of the shared vendor
          // chunk so ordinary login and operational routes do not download
          // document-processing code.
          if (id.includes('pdfjs-dist')) return 'pdf';
          if (id.includes('mammoth')) return 'documents';
          // Keep chart dependencies with the lazy dashboard route. A shared
          // chart chunk can make the entry bundle import React through that
          // chunk and defeat the login critical path split.
          if (id.includes('lucide-react')) return 'icons';
          return 'vendor';
        },
      },
    },
  },
});
