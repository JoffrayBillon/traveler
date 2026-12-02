import { ApiError } from "@traveler/api/client";
import {
  useSkiDayThreeMutation,
  useSkiDayThreeStaffQuery,
} from "@traveler/api/trips/ski-day-three";
import { Button, Card, messageStyles } from "@traveler/components/ui";
import { useTranslation } from "react-i18next";

export function SkiDayThreeRequests({ tripId }: { tripId: string }) {
  const { t } = useTranslation();
  const query = useSkiDayThreeStaffQuery(tripId);
  const decision = useSkiDayThreeMutation(tripId);

  return (
    <Card
      as="section"
      spacing="compact"
      arrangement="stack"
      aria-labelledby="ski-day-three-review-title"
    >
      <h4 id="ski-day-three-review-title" className="font-semibold">
        {t("skiDayThreeRequests")}
      </h4>
      {query.isPending && <p role="status">{t("skiDayThreeLoading")}</p>}
      {query.isError && <p role="alert">{t("skiDayThreeLoadFailed")}</p>}
      {query.data?.requests?.length === 0 && (
        <p className="text-sm text-content-muted">
          {t("skiDayThreeNoRequests")}
        </p>
      )}
      {!!query.data?.requests?.length && (
        <ul className="grid gap-2">
          {query.data.requests.map(({ userId, firstName, lastName }) => {
            const name = `${firstName} ${lastName}`;
            return (
              <li
                key={userId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border p-3"
              >
                <span className="min-w-0 wrap-anywhere text-sm font-semibold">
                  {name}
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    appearance="quiet"
                    isDisabled={decision.isPending}
                    aria-label={t("skiDayThreeRejectFor", { name })}
                    onPress={() =>
                      decision.mutate({
                        kind: "decision",
                        userId,
                        approve: false,
                      })
                    }
                  >
                    {t("skiDayThreeReject")}
                  </Button>
                  <Button
                    size="sm"
                    isDisabled={decision.isPending}
                    aria-label={t("skiDayThreeApproveFor", { name })}
                    onPress={() =>
                      decision.mutate({
                        kind: "decision",
                        userId,
                        approve: true,
                      })
                    }
                  >
                    {t("skiDayThreeApprove")}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {decision.isError && (
        <p role="alert" className={messageStyles({ tone: "danger" })}>
          {decision.error instanceof ApiError &&
          decision.error.code === "ski_day_three_not_eligible"
            ? t("skiDayThreeActivityChanged")
            : t("skiDayThreeSaveFailed")}
        </p>
      )}
      {decision.isSuccess && (
        <p role="status" className="text-sm">
          {t("skiDayThreeDecisionSaved")}
        </p>
      )}
    </Card>
  );
}
