import { ApiError } from "@traveler/api/client";
import {
  AgencySpreadsheetTransferError,
  useAgencySpreadsheetMutation,
} from "@traveler/api/imports/mutations";
import { Button, Card } from "@traveler/components/ui";
import { FileDropZone } from "@traveler/components/ui/FileDropZone";
import type { TranslationKey } from "@traveler/i18n/resources";
import type { FormEvent } from "react";
import { useState } from "react";
import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

const exportErrors: Partial<Record<string, TranslationKey>> = {
  agency_room_plan_missing: "agencySpreadsheetRoomPlanMissing",
  agency_room_inventory_mismatch: "agencySpreadsheetRoomCapacityMismatch",
  agency_room_capacity_mismatch: "agencySpreadsheetRoomCapacityMismatch",
  agency_room_inventory_missing: "agencySpreadsheetInventoryMissing",
  agency_rooming_sheet_missing: "agencySpreadsheetSheetMissing",
  agency_rooming_headers_missing: "agencySpreadsheetHeadersMissing",
  invalid_rooming_template: "agencySpreadsheetTemplateUnreadable",
  xlsx_file_required: "agencySpreadsheetFileTypeRequired",
  import_file_size_not_allowed: "agencySpreadsheetFileSizeInvalid",
  unauthorized: "agencySpreadsheetSignInRequired",
  forbidden: "agencySpreadsheetAccessDenied",
};

export function AgencySpreadsheetForm({ tripId }: { tripId: string }) {
  const { t } = useTranslation();
  const spreadsheetMutation = useAgencySpreadsheetMutation(tripId);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<TranslationKey>();

  async function prepareSpreadsheet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || spreadsheetMutation.isPending) return;
    setMessage(undefined);
    if (file.size === 0 || file.size > 4 * 1024 * 1024) {
      setMessage("agencySpreadsheetFileSizeInvalid");
      return;
    }
    try {
      const response = await spreadsheetMutation.mutateAsync(file);
      const disposition = response.headers.get("content-disposition") ?? "";
      const filename =
        disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1] ??
        disposition.match(/filename="?([^";]+)"?/i)?.[1] ??
        "rooming-agency.xlsx";
      const downloadUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = decodeURIComponent(filename);
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1_000);
      setMessage("agencySpreadsheetIsReady");
    } catch (error) {
      if (error instanceof AgencySpreadsheetTransferError) {
        setMessage(
          error.phase === "read"
            ? "agencySpreadsheetLocalReadFailed"
            : "agencySpreadsheetNetworkFailed",
        );
        return;
      }
      setMessage(
        error instanceof ApiError
          ? ((error.code ? exportErrors[error.code] : undefined) ??
              (error.status === 413
                ? "agencySpreadsheetFileSizeInvalid"
                : "agencySpreadsheetCouldNotBePrepared"))
          : "agencySpreadsheetCouldNotBePrepared",
      );
    }
  }

  return (
    <Card
      as={Form}
      spacing="compact"
      arrangement="stack"
      onSubmit={prepareSpreadsheet}
    >
      <h4 className="text-base font-bold">
        {t("prepareTheAgencySpreadsheet")}
      </h4>
      <p className="text-sm text-content-muted">
        {t(
          "uploadThe2025MatriceRoominglisteSkiOnePointXlsxTemplateToFillItWithRoomsTravelersDietaryRequirementsAndTransportInformationKeepTheTrainSeatColumnsFromTheTemplate",
        )}
      </p>
      <FileDropZone
        file={file}
        label={t("dropSpreadsheetOrBrowse")}
        description={t("excelSpreadsheetXlsx")}
        acceptedFileTypes={[
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ]}
        extensions={[".xlsx"]}
        onFileChange={(nextFile) => {
          setFile(nextFile);
          setMessage(undefined);
        }}
      />
      <Button
        appearance="secondary"
        type="submit"
        isDisabled={!file || spreadsheetMutation.isPending}
      >
        {t("downloadTheCompletedAgencySpreadsheet")}
      </Button>
      {message && (
        <p
          className="text-sm text-content-muted"
          role={message === "agencySpreadsheetIsReady" ? "status" : "alert"}
        >
          {t(message)}
        </p>
      )}
    </Card>
  );
}
