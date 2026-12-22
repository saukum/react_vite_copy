import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

/**
 * Ускоряет первую отрисовку: вставляет стили прямо в HTML (иначе браузер ждёт
 * отдельный файл) и заранее запрашивает шрифты, которые нужны сразу.
 */
function fastFirstPaint(): Plugin {
  return {
    name: 'fast-first-paint',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        const bundle = context.bundle
        if (!bundle) return html

        let result = html.replace(
          /<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/g,
          (tag, file: string) => {
            const asset = bundle[file]
            if (asset?.type !== 'asset') return tag
            delete bundle[file]
            return `<style>${asset.source}</style>`
          },
        )

        // Только кириллица и латиница основного набора: остальное грузится по необходимости
        const fonts = Object.keys(bundle).filter((name) =>
          /inter-(latin|cyrillic)-wght-normal.*\.woff2$/.test(name),
        )
        const preloads = fonts
          .map(
            (name) =>
              `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${name}">`,
          )
          .join('\n    ')
        result = result.replace('</head>', `    ${preloads}\n  </head>`)
        return result
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare(), fastFirstPaint()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
