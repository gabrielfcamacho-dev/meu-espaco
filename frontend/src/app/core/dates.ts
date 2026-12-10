const LOCALE = 'pt-BR';

/** Converte 'Y-m-d' em Date ao meio-dia local (evita pular de dia por fuso). */
export function parseDay(day: string): Date {
  return new Date(`${day}T12:00:00`);
}

export function addDays(day: string, amount: number): string {
  const date = parseDay(day);
  date.setDate(date.getDate() + amount);
  return toDay(date);
}

export function toDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Domingo a sábado da semana que contém `day`. */
export function weekRange(day: string): { start: string; end: string } {
  const start = addDays(day, -parseDay(day).getDay());
  return { start, end: addDays(start, 6) };
}

function capitalize(value: string): string {
  return value.charAt(0).toLocaleUpperCase(LOCALE) + value.slice(1);
}

/** "Quarta-feira, 9 de dezembro" */
export function longDay(day: string): string {
  return capitalize(
    new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }).format(
      parseDay(day),
    ),
  );
}

/** "09 dez" */
export function shortDay(day: string): string {
  return new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: 'short' })
    .format(parseDay(day))
    .replace('.', '')
    .replace(' de ', ' ');
}

/** "09 dez 2026" */
export function shortDayWithYear(day: string): string {
  return `${shortDay(day)} ${parseDay(day).getFullYear()}`;
}

/** "Qua 09 dez" */
export function weekdayShortDay(iso: string, timeZone: string): string {
  const date = new Date(iso);
  const weekday = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', timeZone })
    .format(date)
    .replace('.', '');
  const dayMonth = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: 'short', timeZone })
    .format(date)
    .replace('.', '')
    .replace(' de ', ' ');
  return `${capitalize(weekday)} ${dayMonth}`;
}

/** "14:30" no fuso do painel. */
export function time(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone }).format(
    new Date(iso),
  );
}

/** "em 25 minutos", "em 2 horas" */
export function fromNow(iso: string, now = Date.now()): string {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60000);
  const format = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
  return Math.abs(minutes) < 60
    ? format.format(minutes, 'minute')
    : format.format(Math.round(minutes / 60), 'hour');
}

export function minutesBetween(startIso: string, endIso: string): number {
  return Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000);
}

/** Saudação pela hora atual no fuso do painel. */
export function greeting(timeZone: string, now = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(now),
  );
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}
