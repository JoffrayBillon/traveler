import { ApiError } from "@traveler/api/client";
import { useUpdateTripLogoMutation } from "@traveler/api/trips/logo";
import { TripLogo } from "@traveler/components/TripLogo";
import { Button, Card } from "@traveler/components/ui";
import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { FileTrigger } from "react-aria-components";
import { useTranslation } from "react-i18next";

const logoFileTypes = ["image/png", "image/jpeg", "image/webp"];

export function TripLogoSettings({
  tripId,
  logoVersion,
}: {
  tripId: string;
  logoVersion: string | null | undefined;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const formatId = useId();
  const uploadButton = useRef<HTMLButtonElement>(null);
  const mutation = useUpdateTripLogoMutation(tripId);
  const wasRemoved = mutation.isSuccess && mutation.data.logoVersion === null;
  useEffect(() => {
    if (wasRemoved) uploadButton.current?.focus();
  }, [wasRemoved]);
  const error = mutation.error;
  const errorMessage =
    error instanceof ApiError && error.status === 413
      ? t("tripLogoTooLarge")
      : error instanceof ApiError && error.code === "invalid_trip_logo"
        ? t("tripLogoInvalid")
        : error
          ? t("tripLogoUpdateFailed")
          : null;

  return (
    <Card
      as="section"
      spacing="compact"
      arrangement="stack"
      aria-labelledby={titleId}
    >
      <div className="grid gap-1">
        <h5 className="text-base font-semibold" id={titleId}>
          {t("tripLogo")}
        </h5>
        <p className="text-sm text-content-muted" id={formatId}>
          {t("tripLogoFormats")}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <TripLogo
          tripId={tripId}
          logoVersion={logoVersion}
          alt={t("currentTripLogo")}
        />
        <FileTrigger
          acceptedFileTypes={logoFileTypes}
          onSelect={(files) => {
            const logo = files?.item(0);
            if (logo) mutation.mutate(logo);
          }}
        >
          <Button
            ref={uploadButton}
            appearance="secondary"
            aria-describedby={formatId}
            isDisabled={mutation.isPending}
          >
            <ImagePlus aria-hidden="true" size={16} />
            {logoVersion ? t("replaceTripLogo") : t("uploadTripLogo")}
          </Button>
        </FileTrigger>
        {logoVersion && (
          <Button
            appearance="quiet"
            isDisabled={mutation.isPending}
            onPress={() => mutation.mutate(null)}
          >
            <Trash2 aria-hidden="true" size={16} />
            {t("removeTripLogo")}
          </Button>
        )}
      </div>
      {errorMessage ? (
        <p role="alert" className="text-sm text-danger">
          {errorMessage}
        </p>
      ) : (
        <p role="status" className="empty:hidden text-sm text-content-muted">
          {mutation.isPending
            ? t("saving")
            : mutation.isSuccess
              ? mutation.data.logoVersion
                ? t("tripLogoUpdated")
                : t("tripLogoRemoved")
              : ""}
        </p>
      )}
    </Card>
  );
}
