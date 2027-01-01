import { load } from './api.js';
import { today, toISO, fromISO, addDays, parts, monthStart, monthDays, monthLabel, longDate, fa } from './jalali.js';

export const calendar = () => ({
  calDate: today(), selected: toISO(today()), calEvents: [], calState: 'loading', calError: '',
  get calendarMonthLabel() { return monthLabel(this.calDate); },
  get selectedLabel() { return longDate(fromISO(this.selected)); },
  get selectedEvents() { return this.calEvents.filter((e) => String(e.start_date).slice(0, 10) === this.selected); },
  get calendarCells() {
    const days = monthDays(this.calDate);
    const lead = (days[0].getUTCDay() + 1) % 7; // هفته از شنبه
    const t = toISO(today());
    return [
      ...Array.from({ length: lead }, (_, i) => ({ key: `b${toISO(days[0])}-${i}`, empty: true })),
      ...days.map((d) => { const key = toISO(d); return { key, day: fa(parts(d).day), label: longDate(d), isToday: key === t, hasEvent: this.calEvents.some((e) => String(e.start_date).slice(0, 10) === key) }; }),
    ];
  },
  async loadEvents() {
    const days = monthDays(this.calDate);
    const res = await load('/events', { from: toISO(days[0]), to: toISO(days.at(-1)), per_page: 200 });
    this.calState = res.state; this.calError = res.message || '';
    this.calEvents = res.data?.items || [];
  },
  showMonth(d) { this.calDate = d; this.selected = toISO(d); this.loadEvents(); },
  previousMonth() { this.showMonth(monthStart(addDays(monthStart(this.calDate), -1))); },
  nextMonth() { this.showMonth(addDays(monthDays(this.calDate).at(-1), 1)); },
  goToday() { this.calDate = today(); this.selected = toISO(today()); this.loadEvents(); },
});
