import { useParticipantDirectoryQuery } from "@traveler/api/participants/queries";
import { useTripTransportQuery } from "@traveler/api/transport/queries";
import { Card } from "@traveler/components/ui";
import { UsersRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { summarizeOrganizerDashboard } from "./organizer-dashboard";
import { SkiDayThreeRequests } from "./SkiDayThreeRequests";

export function OrganizerDashboard({ tripId }: { tripId: string }) {
  const { t } = useTranslation();
  const participants = useParticipantDirectoryQuery(tripId);
  const transport = useTripTransportQuery(tripId);
  const stats =
    participants.data && transport.data
      ? summarizeOrganizerDashboard(
          participants.data,
          transport.data.participants,
        )
      : null;

  return (
    <div className="grid min-w-0 gap-4">
      {stats && transport.data ? (
        <>
          <Card arrangement="row" spacing="compact">
            <UsersRound aria-hidden="true" size={22} className="text-accent" />
            <div className="grid gap-1">
              <span className="text-sm text-content-muted">
                {t("dashboardParticipantTotal")}
              </span>
              <strong className="text-3xl tabular-nums">{stats.total}</strong>
            </div>
          </Card>
          <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-3">
            {[
              {
                id: "packages",
                label: t("dashboardByPackage"),
                rows: [
                  { id: "ski", label: t("ski"), value: stats.ski },
                  { id: "spa", label: t("spa"), value: stats.spa },
                  {
                    id: "unknown",
                    label: t("notProvided"),
                    value: stats.packageUnknown,
                  },
                ],
              },
              {
                id: "transport",
                label: t("dashboardByTransport"),
                rows: [
                  ...transport.data.groups.map((group) => ({
                    id: `group:${group.id}`,
                    label: group.name,
                    value: stats.groupCounts.get(group.id) ?? 0,
                  })),
                  {
                    id: "none",
                    label: t("noGroupTransport"),
                    value: stats.noTransport,
                  },
                  {
                    id: "unknown",
                    label: t("toBeConfirmed"),
                    value: stats.unassignedTransport,
                  },
                ],
              },
              {
                id: "options",
                label: t("dashboardByOption"),
                rows: [
                  {
                    id: "skiDayThree",
                    label: t("skiOnDayThree"),
                    value: stats.skiDayThree,
                  },
                  {
                    id: "noSkiDayThree",
                    label: t("dashboardSkiWithoutThirdDay"),
                    value: stats.withoutSkiDayThree,
                  },
                ],
              },
            ].map(({ id, label, rows }) => (
              <Card
                as="section"
                key={id}
                spacing="compact"
                className="grid content-start gap-3"
                aria-labelledby={`dashboard-${id}`}
              >
                <h4 id={`dashboard-${id}`} className="font-semibold">
                  {label}
                </h4>
                <dl className="grid gap-2 text-sm">
                  {rows.map((row) => (
                    <div
                      className="flex min-w-0 items-baseline justify-between gap-3"
                      key={row.id}
                    >
                      <dt className="min-w-0 wrap-anywhere text-content-muted">
                        {row.label}
                      </dt>
                      <dd className="font-semibold tabular-nums">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Card>
            ))}
          </div>
        </>
      ) : participants.isError || transport.isError ? (
        <p role="alert">{t("dashboardLoadFailed")}</p>
      ) : (
        <p role="status">{t("dashboardLoading")}</p>
      )}
      <SkiDayThreeRequests tripId={tripId} />
    </div>
  );
}
