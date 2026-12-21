import { dayKey, recordDay } from '../../frontend/src/lib/wellness-metrics.mjs';

export function moodWeek(logs, now = new Date()) {
  const values = new Map();
  for (const log of logs) {
    const day = recordDay(log);
    if (!values.has(day) && log.mood_score >= 1 && log.mood_score <= 10) values.set(day, log.mood_score);
  }
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + index - 6);
    const key = dayKey(date);
    return { key, date, value: values.get(key) ?? null };
  });
}

export function durationLabel(hours) {
  if (hours == null || !Number.isFinite(Number(hours)) || Number(hours) <= 0) return '';
  const minutes = Math.round(Number(hours) * 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && h + ' h', m && m + ' min'].filter(Boolean).join(' ');
}

export function formatClockInput(input, previous = '') {
  if (input.length < previous.length) return input;
  const digits = input.replace(/\D/g, '').slice(0,4);
  return digits.length <= 2 ? digits : digits.slice(0,2) + ':' + digits.slice(2);
}
