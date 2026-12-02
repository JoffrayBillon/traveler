import type { TripInstruction } from "@traveler/api/trips/instructions";
import { messageStyles } from "@traveler/components/ui";
import { CircleAlert, Info } from "lucide-react";
import { useTranslation } from "react-i18next";
import { TripInstructionBody } from "./TripInstructionBody";

export function TripInstructionNotice({
  as: Element = "div",
  message,
  format,
  important,
}: Omit<TripInstruction, "id"> & { as?: "li" | "div" }) {
  const { t } = useTranslation();
  const Icon = important ? CircleAlert : Info;
  return (
    <Element
      className={messageStyles({
        tone: important ? "warning" : "info",
        class: "flex min-w-0 items-start gap-3",
      })}
    >
      <Icon
        size={17}
        aria-hidden="true"
        className={
          important
            ? "mt-0.5 shrink-0 text-warning"
            : "mt-0.5 shrink-0 text-accent"
        }
      />
      <div className="grid min-w-0 gap-1">
        {important && <strong>{t("tripInstructionImportant")}</strong>}
        <TripInstructionBody message={message} format={format} />
      </div>
    </Element>
  );
}
