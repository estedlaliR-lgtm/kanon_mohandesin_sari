import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import adminChrome from './src/admin/vite-plugin.mjs'
import memberChrome from './src/member/vite-plugin.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))

// همه‌ی صفحه‌های پنل مدیریت (admin/**/index.html)
const adminPages = Object.fromEntries(
  readdirSync(resolve(root, 'admin'), { recursive: true })
    .filter((file) => file.endsWith('index.html'))
    .map((file) => [`admin_${file.replace(/[\\/]?index\.html$/, '').replace(/[\\/]/g, '_') || 'home'}`, resolve(root, 'admin', file)]),
)

// صفحه‌های پنل اعضا (member/**/index.html)
const memberPages = Object.fromEntries(
  readdirSync(resolve(root, 'member'), { recursive: true })
    .filter((file) => file.endsWith('index.html'))
    .map((file) => [`member_${file.replace(/[\\/]?index\.html$/, '').replace(/[\\/]/g, '_') || 'home'}`, resolve(root, 'member', file)]),
)

export default defineConfig({
  plugins: [adminChrome(), memberChrome()],
  build: {
    rollupOptions: {
      input: {
        root: resolve(root, 'index.html'),
        home: resolve(root, 'home/index.html'),
        news: resolve(root, 'news/index.html'),
        app: resolve(root, 'app/index.html'),
        services: resolve(root, 'services/index.html'),
        workgroup: resolve(root, 'workgroup/index.html'),
        contact: resolve(root, 'contact/index.html'),
        info: resolve(root, 'info/index.html'),
        members: resolve(root, 'members/index.html'),
        login: resolve(root, 'login/index.html'),
        communication: resolve(root, 'Communication/index.html'),
        pwa: resolve(root, 'pwa/index.html'),
        ...adminPages,
        ...memberPages,
      },
    },
  },
})
