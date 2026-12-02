import { useTripInstructionsQuery } from "@traveler/api/trips/instructions";
import { TripInstructionNotice } from "@traveler/components/TripInstructionNotice";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function TripInstructions({ tripId }: { tripId: string }) {
  const { t } = useTranslation();
  const titleId = useId();
  const query = useTripInstructionsQuery(tripId);
  const instructions = query.data?.instructions;
  if (query.isError && !query.data)
    return <p role="alert">{t("tripInstructionsLoadFailed")}</p>;
  if (!instructions?.length) return null;

  return (
    <section className="grid gap-3" aria-labelledby={titleId}>
      <h3 id={titleId} className="text-base font-bold">
        {t("tripInstructions")}
      </h3>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-3">
        {instructions.map(({ id, ...instruction }) => (
          <TripInstructionNotice key={id} as="li" {...instruction} />
        ))}
      </ul>
    </section>
  );
}
