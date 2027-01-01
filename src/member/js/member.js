import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
// هویت بصری مشترک با پنل مدیریت؛ فقط member.css مخصوص این پنل است.
import '../../admin/css/tailwind.css';
import '../../admin/css/styles.css';
import '../../admin/css/header.css';
import '../../admin/css/dashboard.css';
import '../../admin/css/admin.css';
import '../css/member.css';
import Alpine from 'alpinejs';
import { initApi } from './api.js';
import { registerShell } from './shell.js';
import { registerPages } from './pages.js';

await initApi();
registerShell(Alpine);
registerPages(Alpine);
window.Alpine = Alpine;
Alpine.start();
