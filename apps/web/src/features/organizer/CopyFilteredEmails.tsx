import { Button } from "@traveler/components/ui";
import { Copy } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CopyFilteredEmails({ recipients }: { recipients: string }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<"pending" | "copied" | "failed">();

  async function copy() {
    setStatus("pending");
    try {
      await navigator.clipboard.writeText(recipients);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        appearance="quiet"
        isPending={status === "pending"}
        onPress={() => void copy()}
      >
        <Copy aria-hidden="true" size={16} />
        {t("copyFilteredParticipantEmails")}
      </Button>
      <span className="text-sm text-content-muted" role="status">
        {status === "copied" && t("filteredParticipantEmailsCopied")}
        {status === "failed" && t("filteredParticipantEmailsCopyFailed")}
      </span>
    </div>
  );
}
