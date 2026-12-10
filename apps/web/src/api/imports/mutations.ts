import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, apiResponse } from "@traveler/api/client";
import { queryKeys } from "@traveler/api/query-keys";
import type {
  ImportCommitResponse,
  ImportPreviewResponse,
} from "./import.types";

export function usePreviewParticipantImportMutation(tripId: string) {
  return useMutation({
    mutationFn: (form: FormData) =>
      apiRequest<ImportPreviewResponse>(
        `/api/trips/${encodeURIComponent(tripId)}/imports/preview`,
        { method: "POST", body: form },
      ),
    retry: false,
  });
}

export function useCommitParticipantImportMutation(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (form: FormData) =>
      apiRequest<ImportCommitResponse>(
        `/api/trips/${encodeURIComponent(tripId)}/imports/commit`,
        { method: "POST", body: form },
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.rooming(tripId) }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.roomRequests(tripId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.roomingHistory(tripId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.transport(tripId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.trainTickets(tripId),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.traveler(tripId) }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.participantDirectory(tripId),
        }),
      ]);
    },
  });
}

export class AgencySpreadsheetTransferError extends Error {
  constructor(readonly phase: "read" | "network") {
    super(phase);
  }
}

export function useAgencySpreadsheetMutation(tripId: string) {
  return useMutation({
    mutationFn: async (file: File) => {
      let bytes: ArrayBuffer;
      try {
        bytes = await file.arrayBuffer();
      } catch {
        throw new AgencySpreadsheetTransferError("read");
      }

      const form = new FormData();
      form.set("file", new Blob([bytes], { type: file.type }), file.name);
      try {
        return await apiResponse(
          `/api/trips/${encodeURIComponent(tripId)}/rooms/agency-export`,
          { method: "POST", body: form },
        );
      } catch (error) {
        if (error instanceof TypeError)
          throw new AgencySpreadsheetTransferError("network");
        throw error;
      }
    },
    retry: false,
  });
}
