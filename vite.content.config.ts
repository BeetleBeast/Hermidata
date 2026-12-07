// vite.content.config.ts
import { defineConfig } from 'vite'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = dirname(fileURLToPath(import.meta.url))

// `npm run dev` builds with `--mode development`: source maps and readable output.
// `npm run build` is the release build: minified, no source maps.
export default defineConfig(({ mode }) => {
    const isDev = mode === 'development';
    return {
        build: {
            outDir: 'dist',
            emptyOutDir: false,   // ← important, don't wipe the main build
            sourcemap: isDev,
            minify: !isDev,
            rollupOptions: {
                input: { content: resolve(rootDir, 'scripts/content/content.ts'), },
                output: { format: 'iife', entryFileNames: 'scripts/[name].js', chunkFileNames: 'scripts/chunks/[name].js', assetFileNames: 'assets/[name].[ext]' }
            }
        }
    }
})
