import { load, send } from './api.js';
import { parseJalali, shortDate, toLatinDigits } from './jalali.js';

// اعتبارسنجی و تبدیل مقادیر؛ سرور نیز باید همین قواعد را اعمال کند.
export function validate(fields, values, files) {
  const errors = {}; const out = {};
  for (const f of fields) {
    let v = f.type === 'file' ? files[f.name] : values[f.name];
    const required = f.required || (f.requiredWhen && values[f.requiredWhen[0]] === f.requiredWhen[1]);
    const empty = v == null || v === '' || (f.type === 'file' && !v.length);
    if (empty) { if (required && f.type !== 'checkbox') errors[f.name] = 'این فیلد الزامی است.'; if (f.type === 'checkbox') out[f.name] = false; continue; }
    if (typeof v === 'string' && f.type !== 'password') v = v.trim();
    if (f.type === 'date') { const iso = parseJalali(v); if (!iso) errors[f.name] = 'تاریخ شمسی معتبر به شکل ۱۴۰۵/۱۰/۰۲ وارد کنید.'; else v = iso; }
    if (f.type === 'mobile') { v = toLatinDigits(v).replace(/[\s-]/g, ''); if (!/^09\d{9}$/.test(v)) errors[f.name] = 'شماره موبایل ۱۱ رقمی با ۰۹ وارد کنید.'; }
    if (f.type === 'nationalId') { v = toLatinDigits(v); if (!/^\d{10}$/.test(v)) errors[f.name] = 'کد ملی باید ۱۰ رقم باشد.'; }
    if (f.type === 'number') { v = Number(toLatinDigits(v)); if (!Number.isInteger(v) || v < 0) errors[f.name] = 'عدد صحیح نامنفی وارد کنید.'; }
    if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) errors[f.name] = 'نشانی ایمیل معتبر نیست.';
    if (f.type === 'url' && !/^https?:\/\/\S+$/i.test(v)) errors[f.name] = 'نشانی باید با http یا https شروع شود.';
    if (f.minlength && v.length < f.minlength) errors[f.name] = `حداقل ${f.minlength} نویسه لازم است.`;
    out[f.name] = v;
  }
  for (const f of fields) {
    if (f.match && (values[f.match] || '') !== (values[f.name] || '')) errors[f.name] = 'تکرار رمز با رمز جدید یکسان نیست.';
    if (f.after && out[f.name] && out[f.after] && out[f.name] < out[f.after]) errors[f.name] = 'تاریخ پایان نباید پیش از تاریخ شروع باشد.';
  }
  if (out.start_date && out.end_date && out.end_date < out.start_date) errors.end_date = 'تاریخ پایان نباید پیش از شروع باشد.';
  if (out.start_date && out.start_date === out.end_date && out.start_time && out.end_time && out.end_time <= out.start_time) errors.end_time = 'ساعت پایان باید پس از شروع باشد.';
  if (values.new_password && !values.current_password) errors.current_password = 'برای تغییر رمز، رمز فعلی لازم است.';
  return { errors, out };
}

export const formState = () => ({
  values: {}, files: {}, errors: {}, result: null, saving: false, sources: {},
  mediaField: '', mediaState: 'loading', mediaItems: [],
  resetForm(record = {}, fields = []) {
    this.errors = {}; this.result = null; this.files = {};
    this.values = Object.fromEntries(fields.filter((f) => f.type !== 'file').map((f) => {
      let v = record[f.name];
      if (f.type === 'date' && v) v = shortDate(v);
      if (f.type === 'checkbox') return [f.name, Boolean(v)];
      if (f.type === 'password') return [f.name, ''];
      return [f.name, v ?? (f.type === 'select' && f.required ? f.options?.[0]?.value ?? '' : '')];
    }));
    fields.filter((f) => f.source).forEach(async (f) => {
      const res = await load(f.source, { per_page: 200 });
      this.sources[f.name] = (res.data?.items || []).map((x) => ({ value: x.id, label: x.name }));
    });
  },
  optionsFor(f) { return f.source ? this.sources[f.name] || [] : f.options || []; },
  async submitForm(fields, method, path) {
    const { errors, out } = validate(fields, this.values, this.files);
    this.errors = errors; this.result = null;
    if (Object.keys(errors).length) {
      this.result = { kind: 'error', message: 'لطفاً خطاهای فرم را برطرف کنید.' };
      this.$nextTick(() => this.$root.querySelector('[aria-invalid="true"]')?.focus());
      return false;
    }
    delete out.confirm_password;
    let body = out;
    if (fields.some((f) => f.type === 'file' && this.files[f.name]?.length)) {
      body = new FormData();
      body.append('data', JSON.stringify(Object.fromEntries(Object.entries(out).filter(([k]) => !this.files[k]))));
      Object.entries(this.files).forEach(([k, list]) => list.forEach((file) => body.append(k, file)));
    }
    this.saving = true;
    this.result = await send(method, path, body);
    this.saving = false;
    return this.result.ok;
  },
  async pickMedia(name) {
    this.mediaField = name; this.mediaState = 'loading';
    this.$root.querySelector('[data-media-dialog]').showModal();
    const res = await load('/media', { type: 'image', per_page: 60 });
    this.mediaState = res.state; this.mediaItems = res.data?.items || [];
  },
  chooseMedia(id) { this.values[this.mediaField] = id; this.$root.querySelector('[data-media-dialog]').close(); },
});
