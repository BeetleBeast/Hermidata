import { defineConfig } from 'vitest/config'
import { resolve } from 'node:path'

// `npm run dev` builds with `--mode development`: source maps and readable output.
// `npm run build` is the release build: minified, no source maps.
export default defineConfig(({ mode }) => {
    const isDev = mode === 'development';
    return {
        base: './',  // ← this is the fix, makes all asset paths relative
        test: {
            environment: "node",
            setupFiles: ["./vitest.setup.ts"],
        },
        build: {
            outDir: 'dist',
            sourcemap: isDev,
            minify: !isDev,
            rollupOptions: {
                input: {
                    // HTML pages — Vite finds the .ts files inside them automatically
                    popup:      resolve(import.meta.dirname, 'pages/popup.html'),
                    settings:   resolve(import.meta.dirname, 'pages/settings.html'),
                    library:    resolve(import.meta.dirname, 'pages/Library.html'),
                    Overview:   resolve(import.meta.dirname, 'pages/Overview.html'),
                    readingList: resolve(import.meta.dirname, 'pages/ReadingList.html'),
                    // Background has no HTML, so it's listed directly
                    background: resolve(import.meta.dirname, 'scripts/background/background.ts'),
                },
                output: {
                    format: 'es',
                    entryFileNames: 'scripts/[name].js',
                    chunkFileNames: 'scripts/chunks/[name].js',
                    assetFileNames: 'assets/[name].[ext]',
                }
            }
        }
    }
})
