import {
  type CalendarDate,
  parseDateTime,
  toCalendarDateTime,
} from "@internationalized/date";
import { Button, textFieldStyles } from "@traveler/components/ui";
import { getLocale } from "@traveler/i18n";
import {
  getTransportDate,
  normalizeTransportDateTime,
} from "@traveler/lib/transport-schedule";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarHeading,
  DateInput,
  DatePicker,
  DateSegment,
  Dialog,
  FieldError,
  Group,
  I18nProvider,
  Label,
  Popover,
} from "react-aria-components";
import { useTranslation } from "react-i18next";

export function ProfileDateTime({
  label,
  value,
  onChange,
  minimumDate,
  showErrors,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minimumDate?: CalendarDate | null;
  showErrors: boolean;
}) {
  const { t } = useTranslation();
  const locale = getLocale();
  const normalized = normalizeTransportDateTime(value);
  const parsedValue = normalized
    ? parseDateTime(normalized.slice(0, 16))
    : null;
  const minimum = minimumDate ? toCalendarDateTime(minimumDate) : null;
  const date = showErrors && minimumDate ? getTransportDate(value) : null;
  const beforeDeparture = date && minimumDate && date.compare(minimumDate) < 0;
  const invalid =
    showErrors && (normalized === undefined || Boolean(beforeDeparture));
  return (
    <I18nProvider locale={locale}>
      <DatePicker
        className="grid min-w-0 gap-2"
        granularity="minute"
        hourCycle={24}
        value={parsedValue}
        minValue={minimum}
        {...(minimum ? { placeholderValue: minimum } : {})}
        validationBehavior="aria"
        isInvalid={invalid}
        onChange={(dateTime) => onChange(dateTime?.toString() ?? "")}
      >
        <Label className={textFieldStyles().label()}>{label}</Label>
        <Group
          className="flex min-h-11 w-full min-w-0 items-center gap-1 rounded-control border border-border bg-surface px-2 text-content outline-none focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus"
          onCopyCapture={(event) => {
            if (
              !parsedValue ||
              !(event.target instanceof Element) ||
              !event.target.closest("[data-transport-date-segment]")
            )
              return;
            const text = new Intl.DateTimeFormat(locale, {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              hourCycle: "h23",
              timeZone: "UTC",
            })
              .format(parsedValue.toDate("UTC"))
              .replace(/,\s*/, " ");
            event.clipboardData.setData("text/plain", text);
            event.preventDefault();
          }}
          onPasteCapture={(event) => {
            if (
              !(event.target instanceof Element) ||
              !event.target.closest("[data-transport-date-segment]")
            )
              return;
            const pasted = normalizeTransportDateTime(
              event.clipboardData.getData("text"),
            );
            if (!pasted) return;
            event.preventDefault();
            event.stopPropagation();
            onChange(pasted);
          }}
        >
          <DateInput className="flex min-w-0 flex-1 flex-wrap items-center gap-x-0.5 px-1 py-2 tabular-nums">
            {(segment) => (
              <DateSegment
                data-transport-date-segment=""
                className="rounded-sm px-0.5 outline-none data-[focused]:bg-surface-muted data-[placeholder]:text-content-muted"
                segment={segment}
              />
            )}
          </DateInput>
          <Button
            appearance="quiet"
            aria-label={t("transportOpenCalendar", { label })}
            className="size-9 min-h-0 shrink-0 rounded-control px-0"
          >
            <CalendarDays aria-hidden="true" size={17} />
          </Button>
        </Group>
        {invalid && (
          <FieldError className="text-xs text-danger">
            {beforeDeparture
              ? t("transportArrivalBeforeDeparture")
              : t("transportDateTimeInvalid")}
          </FieldError>
        )}
        <Popover className="rounded-card border border-border bg-surface p-3 text-content shadow-panel">
          <Dialog className="outline-none">
            <Calendar
              className="grid gap-3"
              {...(minimumDate && !parsedValue
                ? { defaultFocusedValue: minimumDate }
                : {})}
            >
              <header className="flex items-center justify-between gap-3">
                <Button
                  slot="previous"
                  appearance="quiet"
                  aria-label={t("previousMonth")}
                  className="size-9 min-h-0 rounded-control px-0"
                >
                  <ChevronLeft aria-hidden="true" size={18} />
                </Button>
                <CalendarHeading className="text-sm font-semibold" />
                <Button
                  slot="next"
                  appearance="quiet"
                  aria-label={t("nextMonth")}
                  className="size-9 min-h-0 rounded-control px-0"
                >
                  <ChevronRight aria-hidden="true" size={18} />
                </Button>
              </header>
              <CalendarGrid className="border-separate border-spacing-1">
                <CalendarGridHeader>
                  {(day) => (
                    <CalendarHeaderCell className="size-9 text-center text-xs font-medium text-content-muted">
                      {day}
                    </CalendarHeaderCell>
                  )}
                </CalendarGridHeader>
                <CalendarGridBody>
                  {(date) => (
                    <CalendarCell
                      className="grid size-9 cursor-pointer place-items-center rounded-control text-sm outline-none transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus data-[outside-month]:text-content-muted/50 data-[selected]:bg-surface-muted data-[selected]:font-semibold data-[selected]:text-content data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40"
                      date={date}
                    />
                  )}
                </CalendarGridBody>
              </CalendarGrid>
            </Calendar>
          </Dialog>
        </Popover>
      </DatePicker>
    </I18nProvider>
  );
}
