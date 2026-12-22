import { bindings, defineConfig } from 'cf/config'
import * as entrypoint from './worker/index.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    name: 'react-vite',
    compatibilityDate: '2026-12-08',
    entrypoint,
    assets: {
      notFoundHandling: 'single-page-application',
    },
    observability: {
      enabled: true,
    },
    env: {
      // Workers AI для консультанта; локально ходит в настоящий Cloudflare
      AI: bindings.ai({ dev: { remote: true } }),
      // «Фотостудия»: версии фото и фото на сайте
      PHOTOS: bindings.r2(),
      // Пароль «Фотостудии»; без него страница выключена (локально: файл .dev.vars)
      STUDIO_TOKEN: bindings.secret(),
    },
  },
})
