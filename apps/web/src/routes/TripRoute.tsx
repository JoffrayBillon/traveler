import { PageContainer } from "@traveler/components/ui";
import { TripWorkspace } from "@traveler/features/trips/TripWorkspace";
import type { TravelerProfile } from "@traveler/types/profile";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { NotFoundRoute } from "./NotFoundRoute";
import { PageTitle } from "./PageTitle";

export function TripRoute({ profile }: { profile: TravelerProfile }) {
  const { t } = useTranslation();
  const { tripId = "" } = useParams();
  const trip = profile.trips.find((item) => item.tripId === tripId);
  if (!trip) return <NotFoundRoute />;
  return (
    <PageContainer as="section" spacing="regular" aria-label={trip.tripName}>
      <PageTitle title={trip.tripName} />
      <h1 className="sr-only" data-route-heading tabIndex={-1}>
        {trip.tripName}
      </h1>
      <div className="flex w-full items-center justify-between gap-4 max-[480px]:items-start max-[480px]:flex-col">
        <Link
          className="inline-flex items-center gap-2 text-sm font-semibold text-content-muted no-underline hover:text-accent"
          to="/trips"
        >
          <ArrowLeft aria-hidden="true" size={17} /> {t("allMyTrips")}
        </Link>
        {trip.role !== "traveler" && (
          <Link
            className="inline-flex items-center gap-2 text-sm font-semibold text-content-muted no-underline hover:text-accent"
            to={`/trips/${encodeURIComponent(tripId)}/organize`}
          >
            {t("organizerTools")} <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        )}
      </div>
      <TripWorkspace
        key={`${profile.user.id}:${tripId}`}
        tripId={tripId}
        logoVersion={trip.logoVersion}
        role={trip.role}
        userId={profile.user.id}
      />
    </PageContainer>
  );
}
