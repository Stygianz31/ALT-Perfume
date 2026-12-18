import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { browserPolicy } from './scripts/browserConfig.ts'
import hosting from './vercel.json' with { type: 'json' }

const headers = Object.fromEntries(hosting.headers[0].headers.map(({ key, value }) => [key, value]))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_SUPABASE_')
  const policy = browserPolicy(env)
  const configured = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY
  return {
    server: { headers, host: 'localhost' },
    preview: { headers },
    build: {
      rollupOptions: {
        output: {
          manualChunks: configured ? { supabase: ['@supabase/supabase-js'] } : undefined,
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'alt-production-csp',
        apply: 'build',
        transformIndexHtml() {
          return [
            {
              tag: 'meta',
              attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
              injectTo: 'head-prepend',
            },
          ]
        },
      },
    ],
  }
})
