// قاب مشترک پنل اعضا در زمان Build و Dev (هم‌الگو با src/admin/vite-plugin.mjs).
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { NAV } from './nav.js'
import { icon as adminIcon } from '../admin/js/icons.js'

const EXTRA = {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2.4"/><circle cx="8.5" cy="11" r="1.8"/><path d="M5.8 15.5c.5-1.4 1.5-2 2.7-2s2.2.6 2.7 2M14 10h4M14 14h3"/>',
  wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3M4 7.5v10A2.5 2.5 0 0 0 6.500 20H20V8H6.500A2.500 2.500 0 0 1 4 7.500Z"/><path d="M16 14h1"/>',
  cap: '<path d="m2.500 9 9.500-4.500L21.500 9 12 13.500 2.500 9Z"/><path d="M6.500 11v5c3 2.500 8 2.500 11 0v-5M21.500 9v5"/>',
  ticket: '<path d="M3.500 7.500h17v3a1.800 1.800 0 0 0 0 3.500v3h-17v-3a1.800 1.800 0 0 0 0-3.500v-3ZM14.500 7.500v9.500"/>',
  folder: '<path d="M3.500 6.500h6l2 2.500h9v10h-17v-12.500Z"/>',
  bell: '<path d="M18 9a6 6 0 0 0-12 0c0 7-2.500 7.500-2.500 9h17c0-1.500-2.500-2-2.500-9ZM10 21h4"/>',
  more: '<path d="M4 6.500h16M4 12h16M4 17.500h16"/>',
}
const icon = (name, cls = '') => EXTRA[name]
  ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${EXTRA[name]}</svg>`
  : adminIcon(name, cls)

const local = (name) => fs.readFileSync(fileURLToPath(new URL(`./partials/${name}.html`, import.meta.url)), 'utf8')
const shared = (name) => fs.readFileSync(fileURLToPath(new URL(`../admin/partials/${name}.html`, import.meta.url)), 'utf8')
const fill = (s) => s.replaceAll(/\{icon:(\w+)(?::([\w-]+))?\}/g, (_, n, c) => icon(n, c))

const nav = () => NAV.map((g) => `${g.title ? `<p class="member-nav-title">${g.title}</p>` : ''}<ul class="nav-list" role="list">${g.items.map((it) =>
  `<li><a class="nav-link" href="${it.href}" title="${it.label}" :class="{ 'is-active': activeItem === '${it.id}' }" :aria-current="activeItem === '${it.id}' ? 'page' : null">${icon(it.icon, 'nav-icon')}<span class="nav-label">${it.label}</span>${it.id === 'notifications' ? '<span class="nav-badge" x-show="unreadNotes" x-text="fa(unreadNotes)" x-cloak></span>' : ''}${it.id === 'messages' ? '<span class="nav-badge" x-show="unreadMessages" x-text="fa(unreadMessages)" x-cloak></span>' : ''}</a></li>`,
).join('')}</ul>`).join('<div class="nav-divider" aria-hidden="true"></div>')

export default function memberChrome() {
  return {
    name: 'kanoon-member-chrome',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes('<!-- MEMBER_TOP -->')) return html
        return html
          .replace('<!-- MEMBER_TOP -->', () => fill(local('chrome-top').replace('<!-- NAV -->', () => nav())))
          .replace(/<!-- MEMBER_VIEW:([\w-]+) -->/g, (_, v) => fill(local(`view-${v}`)
            .replaceAll('<!-- STATE -->', () => local('state'))
            .replaceAll('<!-- FIELDS -->', () => shared('fields'))))
          .replace('<!-- MEMBER_BOTTOM -->', () => fill(local('chrome-bottom')))
      },
    },
    handleHotUpdate({ file, server }) {
      if (file.includes('/src/member/partials/')) server.ws.send({ type: 'full-reload' })
    },
  }
}
