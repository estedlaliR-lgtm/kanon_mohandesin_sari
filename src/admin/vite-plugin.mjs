// جای‌گذاری قاب مشترک (سایدبار/هدر) و نمای هر صفحه در زمان Build و Dev.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { NAV_GROUPS } from './js/nav.js'
import { icon } from './js/icons.js'

const read = (name) => fs.readFileSync(fileURLToPath(new URL(`./partials/${name}.html`, import.meta.url)), 'utf8')

const item = (it) => {
  const active = `:class="{ 'is-active': activeItem === '${it.id}' }" :aria-current="activeItem === '${it.id}' ? 'page' : null"`
  const link = `<a class="nav-link${it.sub ? ' has-flyout' : ''}" href="${it.href}" title="${it.label}" ${active}${it.sub ? ` @click="openSub($event, '${it.id}')"` : ''}>${icon(it.icon, 'nav-icon')}<span class="nav-label">${it.label}</span></a>`
  const show = it.perm ? ` x-show="can('${it.perm}')"` : ''
  if (!it.sub) return `<li${show}>${link}</li>`
  return `<li class="nav-item-flyout"${show} :class="{ 'is-active': activeItem === '${it.id}', 'is-open': openItem === '${it.id}' }">${link}
  <button class="nav-flyout-toggle" type="button" @click.stop="toggleSub($event, '${it.id}')" :aria-expanded="openItem === '${it.id}'" aria-controls="submenu-${it.id}" aria-label="زیرمنوی ${it.label}">${icon('left')}</button>
  <div id="submenu-${it.id}" class="sidebar-submenu-collapse is-expanded" x-show="openItem === '${it.id}'" x-cloak x-transition.opacity>
    <ul class="sidebar-flyout-list" role="list">${it.sub.map((x) => `<li><a class="sidebar-flyout-link" href="${x.href}" :class="{ 'is-active': isCurrent('${x.href}') }">${x.label}</a></li>`).join('')}</ul>
  </div></li>`
}

const groups = NAV_GROUPS.map((g) => `<section class="nav-group">
  <button class="nav-section-heading" type="button" @click="toggleGroup('${g.id}')" :aria-expanded="openGroup === '${g.id}'" aria-controls="group-${g.id}" title="${g.title}">
    <span class="nav-section-icon" aria-hidden="true">${icon(g.icon)}</span><span class="nav-section-title">${g.title}</span>
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="group-chevron" :class="{ 'is-rotated': openGroup !== '${g.id}' }"><path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </button>
  <div class="sidebar-group-collapse" :class="{ 'is-expanded': openGroup === '${g.id}' }" x-show="openGroup === '${g.id}'" x-transition.opacity.duration.420ms x-cloak>
    <ul id="group-${g.id}" class="nav-list" role="list">${g.items.map(item).join('')}</ul>
  </div></section>`).join('<div class="nav-divider" aria-hidden="true"></div>')

export default function adminChrome() {
  return {
    name: 'kanoon-admin-chrome',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes('<!-- ADMIN_TOP -->')) return html
        const top = read('chrome-top').replace('<!-- NAV -->', () => groups).replaceAll(/\{icon:(\w+)(?::([\w-]+))?\}/g, (_, n, c) => icon(n, c))
        const fill = (s) => s.replaceAll(/\{icon:(\w+)(?::([\w-]+))?\}/g, (_, n, c) => icon(n, c))
        return html
          .replace('<!-- ADMIN_TOP -->', () => top)
          .replace(/<!-- ADMIN_VIEW:([\w-]+) -->/g, (_, v) => fill(read(`view-${v}`)).replaceAll('<!-- CALENDAR -->', () => fill(read('calendar'))).replaceAll('<!-- FIELDS -->', () => read('fields')))
          .replace('<!-- ADMIN_BOTTOM -->', () => fill(read('chrome-bottom')))
      },
    },
    handleHotUpdate({ file, server }) {
      if (file.includes('/src/admin/partials/')) server.ws.send({ type: 'full-reload' })
    },
  }
}
