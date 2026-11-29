import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@traveler/api/client";
import { queryKeys } from "@traveler/api/query-keys";
import type { TravelerProfile } from "@traveler/types/profile";

export function tripLogoUrl(tripId: string, version?: string) {
  const path = `/api/trips/${encodeURIComponent(tripId)}/logo`;
  return version ? `${path}?v=${encodeURIComponent(version)}` : path;
}

export function useUpdateTripLogoMutation(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      file: File | null,
    ): Promise<{ logoVersion: string | null }> => {
      if (!file)
        return apiRequest<{ logoVersion: null }>(tripLogoUrl(tripId), {
          method: "DELETE",
        });
      const body = new FormData();
      body.set("file", file);
      return apiRequest<{ logoVersion: string }>(tripLogoUrl(tripId), {
        method: "PUT",
        body,
      });
    },
    onSuccess: async ({ logoVersion }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.me, exact: true });
      queryClient.setQueryData<TravelerProfile | null>(
        queryKeys.me,
        (profile) =>
          profile
            ? {
                ...profile,
                trips: profile.trips.map((trip) =>
                  trip.tripId === tripId ? { ...trip, logoVersion } : trip,
                ),
              }
            : profile,
      );
      return queryClient.invalidateQueries({
        queryKey: queryKeys.me,
        exact: true,
      });
    },
  });
}
