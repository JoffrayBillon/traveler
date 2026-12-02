import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiGet, apiRequest } from "@traveler/api/client";
import { queryKeys } from "@traveler/api/query-keys";

type PersonalView = {
  deadline: string | null;
  open: boolean;
  included: boolean;
  status: "pending" | "rejected" | null;
};
type StaffView = {
  deadline: string | null;
  requests: { userId: string; firstName: string; lastName: string }[];
};
type Change =
  | { kind: "request" }
  | { kind: "deadline"; deadline: string | null }
  | { kind: "decision"; userId: string; approve: boolean };

function path(tripId: string) {
  return `/api/trips/${encodeURIComponent(tripId)}/ski-day-three`;
}

export function useSkiDayThreeQuery(tripId: string) {
  return useQuery({
    queryKey: [...queryKeys.skiDayThree(tripId), "personal"],
    queryFn: ({ signal }) => apiGet<PersonalView>(path(tripId), signal),
    refetchInterval: ({ state: { data } }) => {
      if (!data?.open || !data.deadline || data.included || data.status)
        return false;
      const closesAt = parseDate(data.deadline)
        .add({ days: 1 })
        .toDate("Europe/Paris")
        .getTime();
      const delay = closesAt - Date.now() + 50;
      return delay > 0 ? Math.max(1000, Math.min(delay, 2_147_483_647)) : false;
    },
  });
}

export function useSkiDayThreeStaffQuery(tripId: string) {
  return useQuery({
    queryKey: [...queryKeys.skiDayThree(tripId), "staff"],
    queryFn: ({ signal }) =>
      apiGet<StaffView>(`${path(tripId)}/requests`, signal),
  });
}

export function useSkiDayThreeMutation(tripId: string) {
  const client = useQueryClient();
  const refreshRequests = () =>
    client.invalidateQueries({ queryKey: queryKeys.skiDayThree(tripId) });
  return useMutation({
    mutationFn: (change: Change) => {
      const base = path(tripId);
      switch (change.kind) {
        case "request":
          return apiRequest(base, { method: "POST", body: "{}" });
        case "deadline":
          return apiRequest(`${base}/deadline`, {
            method: "PUT",
            body: JSON.stringify({ deadline: change.deadline }),
          });
        case "decision":
          return apiRequest(
            `${base}/requests/${encodeURIComponent(change.userId)}`,
            {
              method: "PATCH",
              body: JSON.stringify({ approve: change.approve }),
            },
          );
      }
    },
    onSuccess: async (_result, change) => {
      await Promise.all([
        refreshRequests(),
        ...(change.kind === "decision" && change.approve
          ? [
              client.invalidateQueries({
                queryKey: queryKeys.traveler(tripId),
              }),
              client.invalidateQueries({
                queryKey: queryKeys.participantDirectory(tripId),
              }),
            ]
          : []),
      ]);
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        (error.status === 404 || error.status === 409)
      )
        return refreshRequests();
    },
  });
}

import { parseDate } from "@internationalized/date";
