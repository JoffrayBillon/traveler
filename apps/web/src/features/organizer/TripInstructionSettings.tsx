import { ApiError } from "@traveler/api/client";
import {
  type TripInstruction,
  tripInstructionMaximumCount,
  usePublishTripInstructionsMutation,
  useTripInstructionsQuery,
} from "@traveler/api/trips/instructions";
import { messageStyles } from "@traveler/components/ui";
import { useTranslation } from "react-i18next";
import { TripInstructionComposer } from "./TripInstructionComposer";
import { TripInstructionList } from "./TripInstructionList";

export function TripInstructionSettings({ tripId }: { tripId: string }) {
  const { t } = useTranslation();
  const query = useTripInstructionsQuery(tripId);
  const publish = usePublishTripInstructionsMutation(tripId);

  if (!query.data) {
    if (query.isError)
      return <p role="alert">{t("tripInstructionsLoadFailed")}</p>;
    return <p role="status">{t("tripInstructionsLoading")}</p>;
  }
  const { version, instructions } = query.data;
  const atLimit = instructions.length >= tripInstructionMaximumCount;

  function save(next: TripInstruction[]) {
    publish.mutate({ version, instructions: next });
  }

  async function add(message: string, important: boolean) {
    await publish.mutateAsync({
      version,
      instructions: [
        ...instructions,
        {
          id: crypto.randomUUID(),
          message,
          important,
          format: "markdown",
        },
      ],
    });
  }

  function move(index: number, destination: number) {
    const current = instructions[index];
    const target = instructions[destination];
    if (!current || !target || index === destination || publish.isPending)
      return;
    const next = [...instructions];
    next.splice(index, 1);
    next.splice(destination, 0, current);
    save(next);
  }

  return (
    <section
      className="grid gap-4"
      aria-labelledby="trip-instruction-settings-title"
    >
      <div className="grid gap-1">
        <h4
          id="trip-instruction-settings-title"
          className="text-base font-bold"
        >
          {t("tripInstructionSettings")}
        </h4>
        <p className="text-sm text-content-muted">
          {t("tripInstructionsDescription")}
        </p>
      </div>
      <TripInstructionComposer
        atLimit={atLimit}
        isPublishing={publish.isPending}
        onPublish={add}
      />
      {publish.isError && (
        <p role="alert" className={messageStyles({ tone: "danger" })}>
          {publish.error instanceof ApiError && publish.error.status === 409
            ? t("tripInstructionsChanged")
            : t("tripInstructionsSaveFailed")}
        </p>
      )}
      <p role="status" className="sr-only">
        {publish.isSuccess ? t("tripInstructionsUpdated") : ""}
      </p>
      <TripInstructionList
        instructions={instructions}
        isSaving={publish.isPending}
        onMove={move}
        onRemove={(id) => save(instructions.filter((item) => item.id !== id))}
      />
    </section>
  );
}
