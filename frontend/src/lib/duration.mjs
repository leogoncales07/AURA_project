export function durationLabel(hours) {
  if (hours == null || !Number.isFinite(Number(hours)) || Number(hours) <= 0) return '';
  const minutes = Math.round(Number(hours) * 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && h + ' h', m && m + ' min'].filter(Boolean).join(' ');
}
