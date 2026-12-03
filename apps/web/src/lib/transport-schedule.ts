import {
  type CalendarDate,
  parseDate,
  parseDateTime,
} from "@internationalized/date";

export function normalizeTransportDateTime(
  value: string | null,
  minimumDate?: CalendarDate | null,
): string | null | undefined {
  const text = toIsoDatePrefix(value);
  if (!text) return null;

  const match =
    /^(\d{4}-\d{2}-\d{2})(?:T|,?\s+(?:à\s+)?)(\d{1,2})[:hH](\d{2})(:\d{2}(?:\.\d{1,3})?)?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?$/.exec(
      text,
    );
  if (!match) return undefined;
  const [, date, hours, minutes, seconds = "", offset = ""] = match;
  if (!date || !hours || !minutes) return undefined;
  const local = `${date}T${hours.padStart(2, "0")}:${minutes}${seconds}`;
  try {
    parseDateTime(local);
    const parsedDate = parseDate(date);
    if (minimumDate && parsedDate.compare(minimumDate) < 0) return undefined;
    return local + offset;
  } catch {
    return undefined;
  }
}

export function getTransportDate(value: string | null) {
  const date = /^(\d{4}-\d{2}-\d{2})(?=$|T|\s)/.exec(
    toIsoDatePrefix(value),
  )?.[1];
  if (!date) return null;
  try {
    return parseDate(date);
  } catch {
    return null;
  }
}

function toIsoDatePrefix(value: string | null) {
  return (value ?? "")
    .trim()
    .replace(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})/,
      (_date, day: string, month: string, year: string) =>
        `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`,
    );
}

export function getTransportTiming(value: string | null, locale: string) {
  const normalized = normalizeTransportDateTime(value);
  if (!normalized) return null;

  const date = parseDate(normalized.slice(0, 10)).toDate("UTC");
  return {
    date: new Intl.DateTimeFormat(locale, {
      dateStyle: "long",
      timeZone: "UTC",
    }).format(date),
    calendarDay: date.getTime() / 86_400_000,
    time: normalized.slice(11, 16),
    dateTime: normalized,
  };
}
