import {
  useSkiDayThreeMutation,
  useSkiDayThreeStaffQuery,
} from "@traveler/api/trips/ski-day-three";
import { Button, Card } from "@traveler/components/ui";
import { useState } from "react";
import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { ProfileDate } from "./ProfileDate";

export function SkiDayThreeDeadlineSettings({ tripId }: { tripId: string }) {
  const { t } = useTranslation();
  const query = useSkiDayThreeStaffQuery(tripId);
  const save = useSkiDayThreeMutation(tripId);
  const [draft, setDraft] = useState<string>();
  const saved = query.data?.deadline;
  const value = draft ?? saved ?? "";

  function update(deadline: string | null) {
    const submittedDraft = draft;
    save.mutate(
      { kind: "deadline", deadline },
      {
        onSuccess: () =>
          setDraft((current) =>
            current === submittedDraft ? undefined : current,
          ),
      },
    );
  }

  return (
    <Card
      as="section"
      spacing="compact"
      arrangement="stack"
      aria-labelledby="ski-day-three-settings-title"
    >
      <h4 id="ski-day-three-settings-title" className="font-semibold">
        {t("skiOnDayThree")}
      </h4>
      {query.isPending && <p role="status">{t("skiDayThreeLoading")}</p>}
      {query.isError && <p role="alert">{t("skiDayThreeLoadFailed")}</p>}
      {query.data && (
        <Form
          className="grid min-w-0 gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (value && !save.isPending) update(value);
          }}
        >
          <ProfileDate
            label={t("skiDayThreeDeadline")}
            description={t("skiDayThreeDeadlineHint")}
            value={value}
            onChange={setDraft}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              isDisabled={save.isPending || !value || value === saved}
            >
              {t("save")}
            </Button>
            {saved && (
              <Button
                appearance="quiet"
                isDisabled={save.isPending}
                onPress={() => update(null)}
              >
                {t("skiDayThreeClose")}
              </Button>
            )}
          </div>
        </Form>
      )}
      {save.isError && <p role="alert">{t("skiDayThreeSaveFailed")}</p>}
      {save.isSuccess && <p role="status">{t("skiDayThreeDeadlineSaved")}</p>}
    </Card>
  );
}
