import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({mode}) => {
  const isGas = mode === 'gas';

  return {
    base: isGas ? './' : '/ACRPT_V1.1/',

    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      ...(!isGas
        ? [
            {
              name: 'copy-unbundled-src-assets',
              apply: 'build' as const,
              closeBundle(error?: Error): void {
                if (error) {
                  return;
                }
                const distDir = path.resolve(__dirname, 'dist');
                const srcAssets = path.resolve(__dirname, 'src/assets');
                const distAssets = path.resolve(distDir, 'src/assets');
                if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
                  fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
                }
              },
            },
          ]
        : [
            {
              name: 'inline-gas-singlefile',
              apply: 'build' as const,
              closeBundle(error?: Error): void {
                if (error) {
                  return;
                }
                const distGasDir = path.resolve(__dirname, 'dist-gas');
                const gasOutDir = path.resolve(__dirname, 'gas');
                const htmlPath = path.join(distGasDir, 'index.html');
                if (!fs.existsSync(htmlPath)) {
                  return;
                }

                let html = fs.readFileSync(htmlPath, 'utf-8');
                const files = fs.readdirSync(distGasDir);
                const cssFiles = files.filter((f) => f.endsWith('.css'));
                const jsFiles = files.filter((f) => f.endsWith('.js'));

                const cssContent = cssFiles
                  .map((f) => fs.readFileSync(path.join(distGasDir, f), 'utf-8'))
                  .join('\n');
                const jsContent = jsFiles
                  .map((f) => fs.readFileSync(path.join(distGasDir, f), 'utf-8'))
                  .join('\n')
                  .replace(/<\/script>/gi, '<\\/script>');

                html = html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, (tag) =>
                  tag.includes('https://') ? tag : '',
                );
                html = html.replace(/<script\b[^>]*\bsrc=["'][^"']+["'][^>]*><\/script>/gi, '');

                if (cssContent) {
                  html = html.replace('</head>', () => `<style>\n${cssContent}\n</style>\n</head>`);
                }
                if (jsContent) {
                  html = html.replace('</body>', () => `<script>\n${jsContent}\n</script>\n</body>`);
                }

                fs.mkdirSync(gasOutDir, {recursive: true});
                fs.writeFileSync(path.join(gasOutDir, 'index.html'), html, 'utf-8');
                fs.rmSync(distGasDir, {recursive: true, force: true});
              },
            },
          ]),
    ],
    build: isGas
      ? {
          outDir: 'dist-gas',
          emptyOutDir: true,
          cssCodeSplit: false,
          assetsInlineLimit: 100000000,
          rollupOptions: {
            output: {
              format: 'iife',
              inlineDynamicImports: true,
              entryFileNames: 'bundle.js',
              assetFileNames: 'bundle.[ext]',
            },
          },
        }
      : undefined,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
