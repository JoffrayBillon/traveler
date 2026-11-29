import { tripLogoUrl } from "@traveler/api/trips/logo";
import { type ReactNode, useState } from "react";

export function TripLogo({
  tripId,
  logoVersion,
  alt = "",
  fallback = null,
}: {
  tripId: string;
  logoVersion: string | null | undefined;
  alt?: string;
  fallback?: ReactNode;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  if (!logoVersion) return fallback;
  const url = tripLogoUrl(tripId, logoVersion);
  if (url === failedUrl) return fallback;
  return (
    <img
      className="block h-12 w-28 min-w-0 max-w-full rounded-control border border-border bg-logo-surface object-contain p-1.5"
      src={url}
      alt={alt}
      width={112}
      height={48}
      decoding="async"
      onError={() => setFailedUrl(url)}
    />
  );
}
