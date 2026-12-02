import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiGet, apiRequest } from "@traveler/api/client";
import { queryKeys } from "@traveler/api/query-keys";

type TripInstruction = {
  id: string;
  message: string;
  important: boolean;
  format?: "markdown" | undefined;
};
type TripInstructions = { version: number; instructions: TripInstruction[] };

export const tripInstructionMaximumLength = 500;
export const tripInstructionMaximumCount = 30;

function instructionsPath(tripId: string) {
  return `/api/trips/${encodeURIComponent(tripId)}/instructions`;
}

export function useTripInstructionsQuery(tripId: string) {
  return useQuery({
    queryKey: queryKeys.tripInstructions(tripId),
    queryFn: ({ signal }) =>
      apiGet<TripInstructions>(instructionsPath(tripId), signal),
  });
}

export function usePublishTripInstructionsMutation(tripId: string) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.tripInstructions(tripId);
  return useMutation({
    mutationFn: (payload: TripInstructions) =>
      apiRequest<TripInstructions>(instructionsPath(tripId), {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    onSuccess: async (published) => {
      await queryClient.cancelQueries({ queryKey, exact: true });
      queryClient.setQueryData(queryKey, published);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409)
        return queryClient.invalidateQueries({ queryKey, exact: true });
    },
  });
}

export type { TripInstruction };
