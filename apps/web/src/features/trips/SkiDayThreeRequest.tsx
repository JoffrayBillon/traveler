import {
  useSkiDayThreeMutation,
  useSkiDayThreeQuery,
} from "@traveler/api/trips/ski-day-three";
import { Button } from "@traveler/components/ui";
import { getLocale } from "@traveler/i18n";
import { useTranslation } from "react-i18next";

export function SkiDayThreeRequest({ tripId }: { tripId: string }) {
  const { t } = useTranslation();
  const query = useSkiDayThreeQuery(tripId);
  const request = useSkiDayThreeMutation(tripId);
  const state = query.data;
  const pass = (
    <p>{t(state?.included ? "text3DaySkiPass" : "text2DaySkiPass")}</p>
  );
  if (!state || state.included || (!state.deadline && !state.status)) {
    return (
      <div className="grid gap-2 text-sm text-content-muted">
        {pass}
        {query.isError && !state && (
          <p role="alert">{t("skiDayThreeLoadFailed")}</p>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-2 text-sm text-content-muted">
      {pass}
      {state.status === "pending" ? (
        <p role="status">{t("skiDayThreePending")}</p>
      ) : state.status === "rejected" ? (
        <p>{t("skiDayThreeRejected")}</p>
      ) : state.open && state.deadline ? (
        <>
          <p>
            {t("skiDayThreeAvailableUntil", {
              date: new Intl.DateTimeFormat(getLocale(), {
                dateStyle: "long",
                timeZone: "UTC",
              }).format(new Date(state.deadline)),
            })}
          </p>
          <Button
            size="sm"
            className="justify-self-start"
            isDisabled={request.isPending}
            onPress={() => request.mutate({ kind: "request" })}
          >
            {t("skiDayThreeRequest")}
          </Button>
        </>
      ) : (
        <p>{t("skiDayThreeClosed")}</p>
      )}
      {request.isError && <p role="alert">{t("skiDayThreeSaveFailed")}</p>}
    </div>
  );
}
