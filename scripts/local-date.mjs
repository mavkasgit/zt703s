// Общие вычисления «сегодня» по локальному календарю машины.
// Один источник для check-docs/check-registry/prove-checks/gates-sync:
// дата ревью — локальный день, а не UTC-сутки. Без toLocaleDateString,
// чтобы результат не зависел от локали и ICU.

export function localToday(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isFuture(value, today = localToday()) {
  return value > today;
}

export function isPast(value, today = localToday()) {
  return value < today;
}

export function isStale(value, days, today = localToday()) {
  return Date.parse(`${today}T00:00:00Z`) - Date.parse(`${value}T00:00:00Z`) > days * 86_400_000;
}
