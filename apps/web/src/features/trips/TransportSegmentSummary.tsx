import type { TransportSegment } from "@traveler/api/transport/transport.types";
import { getLocale } from "@traveler/i18n";
import { getTransportTiming } from "@traveler/lib/transport-schedule";
import { transportSegmentLabel } from "@traveler/lib/trip-format";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";

export function TransportSegmentSummary({
  segment,
}: {
  segment: TransportSegment;
}) {
  const { t } = useTranslation();
  const locale = getLocale();
  const departure = getTransportTiming(segment.departureAt, locale);
  const arrival = getTransportTiming(segment.arrivalAt, locale);
  const dayOffset =
    departure && arrival ? arrival.calendarDay - departure.calendarDay : 0;
  const pending = t("toBeConfirmed");

  return (
    <li className="grid min-w-0 gap-2 border-t border-border pt-3">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm [overflow-wrap:anywhere]">
        <strong>{t(transportSegmentLabel[segment.mode])}</strong>
        {segment.serviceReference && (
          <span className="text-content-muted">
            <span className="sr-only">{t("reference")} </span>
            {segment.serviceReference}
          </span>
        )}
      </p>
      {departure && (
        <p className="text-xs font-medium text-content-muted">
          {departure.date}
        </p>
      )}
      <dl className="relative grid grid-cols-2 items-start gap-8">
        <div className="grid min-w-0 gap-0.5">
          <dt className="text-xs text-content-muted">{t("departure")}</dt>
          <dd className="flex flex-col items-start [overflow-wrap:anywhere]">
            <ArrowRight
              aria-hidden="true"
              size={16}
              className="absolute left-1/2 top-7 -translate-x-1/2 text-content-muted"
            />
            {departure ? (
              <time
                className="text-xl font-semibold tabular-nums"
                dateTime={departure.dateTime}
              >
                {departure.time}
              </time>
            ) : (
              <span className="text-sm text-content-muted">{pending}</span>
            )}
            <span className="text-sm font-medium">
              {segment.origin || pending}
            </span>
          </dd>
        </div>
        <div className="grid min-w-0 gap-0.5">
          <dt className="text-xs text-content-muted">{t("arrival")}</dt>
          <dd className="flex flex-col items-start [overflow-wrap:anywhere]">
            <span className="flex flex-wrap items-baseline gap-x-1.5">
              {arrival ? (
                <time
                  className="text-xl font-semibold tabular-nums"
                  dateTime={arrival.dateTime}
                >
                  {arrival.time}
                </time>
              ) : (
                <span className="text-sm text-content-muted">{pending}</span>
              )}
              {arrival && dayOffset > 0 && (
                <span className="rounded-control bg-surface-muted px-1.5 text-xs font-semibold text-content">
                  <span aria-hidden="true">
                    {t("transportDayOffset", { days: dayOffset })}
                  </span>
                  <span className="sr-only">{arrival.date}</span>
                </span>
              )}
            </span>
            <span className="text-sm font-medium">
              {segment.destination || pending}
            </span>
            {arrival && (!departure || dayOffset < 0) && (
              <span className="text-xs text-content-muted">{arrival.date}</span>
            )}
          </dd>
        </div>
      </dl>
      {segment.instructions && (
        <p className="whitespace-pre-wrap text-sm text-content-muted [overflow-wrap:anywhere]">
          {segment.instructions}
        </p>
      )}
    </li>
  );
}
