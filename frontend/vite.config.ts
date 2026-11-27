import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { copyFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

export default defineConfig({ base: '/app/netbird-fnos/', plugins: [vue(), { name: 'fnos-ui-license', writeBundle(options) { const dir = resolve(options.dir || 'dist', 'licenses'); mkdirSync(dir, { recursive: true }); copyFileSync(resolve('vendor/fnos-ui/LICENSE'), resolve(dir, 'fnos-ui-MIT.txt')); } }] })
