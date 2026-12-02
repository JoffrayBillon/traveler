import { useCurrentTravelerQuery } from "@traveler/api/auth/queries";
import { useUpdateTripNameMutation } from "@traveler/api/trips/mutations";
import {
  Button,
  Card,
  messageStyles,
  textFieldStyles,
} from "@traveler/components/ui";
import { type FormEvent, lazy, Suspense, useEffect, useState } from "react";
import { Form, Input, Label, TextField } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { ProfileDate } from "./ProfileDate";
import { SkiDayThreeDeadlineSettings } from "./SkiDayThreeDeadlineSettings";
import { TripLogoSettings } from "./TripLogoSettings";
import { TripRoomInventorySettings } from "./TripRoomInventorySettings";

const TransportGroupSettingsPanel = lazy(() =>
  import("./TransportGroupSettingsPanel").then((module) => ({
    default: module.TransportGroupSettingsPanel,
  })),
);

export function TripSettingsPanel({ tripId }: { tripId: string }) {
  const { t } = useTranslation();
  const profileQuery = useCurrentTravelerQuery();
  const trip = profileQuery.data?.trips.find((trip) => trip.tripId === tripId);
  const tripName = trip?.tripName ?? "";
  const tripEndDate = trip?.endsOn ?? "";
  const mutation = useUpdateTripNameMutation(tripId);
  const [name, setName] = useState(tripName);
  const [endsOn, setEndsOn] = useState(tripEndDate);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setName(tripName);
    setEndsOn(tripEndDate);
  }, [tripEndDate, tripName]);

  async function saveTripName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await mutation.mutateAsync({ name: name.trim(), endsOn });
      setMessage(t("theTripNameHasBeenUpdated"));
    } catch {
      setMessage(t("theTripNameCouldNotBeUpdated"));
    }
  }

  return (
    <section className="grid gap-4" aria-labelledby="trip-settings-title">
      <div className="grid gap-1">
        <h4 className="text-base font-bold" id="trip-settings-title">
          {t("tripInformation")}
        </h4>
        <p className="text-sm leading-relaxed text-content-muted">
          {t("manageTripAndOptionsDescription")}
        </p>
      </div>
      <Card
        as={Form}
        spacing="compact"
        arrangement="stack"
        onSubmit={saveTripName}
      >
        <div className="grid min-w-0 items-start gap-4 sm:grid-cols-2">
          <TextField
            className="grid min-w-0 gap-2"
            value={name}
            onChange={setName}
            isRequired
          >
            <Label className={textFieldStyles().label()}>{t("tripName")}</Label>
            <Input className={textFieldStyles().input()} maxLength={120} />
          </TextField>
          <ProfileDate
            label={t("tripEndDate")}
            description={t("tripEndDateRetentionHint")}
            value={endsOn}
            onChange={setEndsOn}
          />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {message && (
            <p className={messageStyles({ class: "me-auto" })} role="status">
              {message}
            </p>
          )}
          <Button
            appearance="secondary"
            type="submit"
            isDisabled={mutation.isPending}
            className="w-full sm:w-auto"
          >
            {t("save")}
          </Button>
        </div>
      </Card>
      <TripLogoSettings
        key={tripId}
        tripId={tripId}
        logoVersion={trip?.logoVersion}
      />
      <TripRoomInventorySettings tripId={tripId} />
      <SkiDayThreeDeadlineSettings key={tripId} tripId={tripId} />
      <Suspense fallback={<p role="status">{t("loadingTransportGroups")}</p>}>
        <TransportGroupSettingsPanel tripId={tripId} />
      </Suspense>
    </section>
  );
}
