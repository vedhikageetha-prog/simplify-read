import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function standaloneSingleFilePlugin() {
  return {
    name: 'standalone-singlefile-html',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;

      let html = fs.readFileSync(indexPath, 'utf-8');
      const assetsDir = path.join(distDir, 'assets');
      if (fs.existsSync(assetsDir)) {
        const files = fs.readdirSync(assetsDir);
        const cssFile = files.find((f) => f.endsWith('.css'));
        const jsFile = files.find((f) => f.endsWith('.js'));

        if (cssFile) {
          const css = fs.readFileSync(path.join(assetsDir, cssFile), 'utf-8');
          html = html.replace(
            /<link[^>]+rel="stylesheet"[^>]*>/i,
            () => `<style>${css}</style>`
          );
        }
        if (jsFile) {
          const js = fs
            .readFileSync(path.join(assetsDir, jsFile), 'utf-8')
            .replace(/<\/script>/gi, '<\\/script>');
          // Remove Vite's module script from <head> and inject after <div id="root"></div> before </body>
          html = html.replace(/<script[^>]+type="module"[^>]*><\/script>\s*/i, '');
          html = html.replace(
            /<\/body>/i,
            () => `  <script>${js}</script>\n  </body>`
          );
        }
      }

      fs.writeFileSync(indexPath, html, 'utf-8');
      // Also write a root index.html so opening the project folder or GitHub Pages root serves the full app directly
      const rootIndexPath = path.resolve(__dirname, '..', 'index.html');
      fs.writeFileSync(rootIndexPath, html, 'utf-8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), standaloneSingleFilePlugin()],
  build: {
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.js',
  },
});
