import type { TransportSegment } from "@traveler/api/transport/transport.types";
import {
  Button,
  listBoxStyles,
  SelectTrigger,
  textFieldStyles,
} from "@traveler/components/ui";
import { getLocale } from "@traveler/i18n";
import {
  getTransportDate,
  normalizeTransportDateTime,
} from "@traveler/lib/transport-schedule";
import {
  formatJourneyDate,
  transportSegmentLabel,
} from "@traveler/lib/trip-format";
import { ArrowDown, ArrowUp } from "lucide-react";
import {
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Select,
  SelectValue,
  TextArea,
  TextField,
} from "react-aria-components";
import { useTranslation } from "react-i18next";
import { ProfileDateTime } from "./ProfileDateTime";
import { ProfileText } from "./ProfileText";
import { TransportEditorCard } from "./TransportEditorCard";

export function TransportSegmentEditor({
  id,
  segment,
  showErrors,
  onChange,
  onMoveEarlier,
  onMoveLater,
  onRemove,
}: {
  id: string;
  segment: TransportSegment;
  showErrors: boolean;
  onChange: (segment: TransportSegment) => void;
  onMoveEarlier: (() => void) | undefined;
  onMoveLater: (() => void) | undefined;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const locale = getLocale();
  const departure = normalizeTransportDateTime(segment.departureAt);
  const arrival = normalizeTransportDateTime(segment.arrivalAt);
  const summary = [
    [segment.origin, segment.destination].filter(Boolean).join(" → "),
    departure && formatJourneyDate(departure, null, locale),
    arrival && `${t("arrival")} ${formatJourneyDate(arrival, null, locale)}`,
    segment.serviceReference,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <TransportEditorCard
      id={id}
      title={`${t(segment.direction)} · ${t(transportSegmentLabel[segment.mode])}`}
      summary={summary || t("toBeConfirmed")}
    >
      <div className="grid min-w-0 gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            className="grid min-w-0 gap-2"
            selectedKey={segment.direction}
            onSelectionChange={(key) => {
              if (key === "outbound" || key === "return")
                onChange({ ...segment, direction: key });
            }}
          >
            <Label className={textFieldStyles().label()}>{t("journey")}</Label>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <Popover>
              <ListBox className={listBoxStyles().list()}>
                <ListBoxItem id="outbound" className={listBoxStyles().item()}>
                  {t("outbound")}
                </ListBoxItem>
                <ListBoxItem id="return" className={listBoxStyles().item()}>
                  {t("return")}
                </ListBoxItem>
              </ListBox>
            </Popover>
          </Select>
          <Select
            className="grid min-w-0 gap-2"
            selectedKey={segment.mode}
            onSelectionChange={(key) => {
              if (
                key === "train" ||
                key === "flight" ||
                key === "bus" ||
                key === "shuttle"
              )
                onChange({ ...segment, mode: key });
            }}
          >
            <Label className={textFieldStyles().label()}>
              {t("transportMode")}
            </Label>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <Popover>
              <ListBox className={listBoxStyles().list()}>
                {Object.entries(transportSegmentLabel).map(([mode, label]) => (
                  <ListBoxItem
                    key={mode}
                    id={mode}
                    className={listBoxStyles().item()}
                  >
                    {t(label)}
                  </ListBoxItem>
                ))}
              </ListBox>
            </Popover>
          </Select>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <ProfileText
            label={t("origin")}
            value={segment.origin}
            onChange={(origin) => onChange({ ...segment, origin })}
          />
          <ProfileText
            label={t("destination")}
            value={segment.destination}
            onChange={(destination) => onChange({ ...segment, destination })}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <ProfileDateTime
            label={t("departureDateAndTime")}
            value={segment.departureAt ?? ""}
            showErrors={showErrors}
            onChange={(departureAt) =>
              onChange({ ...segment, departureAt: departureAt || null })
            }
          />
          <ProfileDateTime
            label={t("arrivalDateAndTime")}
            value={segment.arrivalAt ?? ""}
            minimumDate={getTransportDate(segment.departureAt)}
            showErrors={showErrors}
            onChange={(arrivalAt) =>
              onChange({ ...segment, arrivalAt: arrivalAt || null })
            }
          />
        </div>
        <ProfileText
          label={t("serviceReference")}
          value={segment.serviceReference ?? ""}
          onChange={(serviceReference) =>
            onChange({ ...segment, serviceReference: serviceReference || null })
          }
        />
        <TextField
          className="grid gap-2"
          value={segment.instructions ?? ""}
          onChange={(instructions) => onChange({ ...segment, instructions })}
        >
          <Label className={textFieldStyles().label()}>
            {t("segmentInstructions")}
          </Label>
          <TextArea
            className={textFieldStyles().input()}
            rows={3}
            maxLength={500}
          />
        </TextField>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            appearance="secondary"
            aria-label={t("moveTransportSegmentEarlier")}
            isDisabled={!onMoveEarlier}
            onPress={() => onMoveEarlier?.()}
          >
            <ArrowUp aria-hidden="true" size={16} />
          </Button>
          <Button
            type="button"
            appearance="secondary"
            aria-label={t("moveTransportSegmentLater")}
            isDisabled={!onMoveLater}
            onPress={() => onMoveLater?.()}
          >
            <ArrowDown aria-hidden="true" size={16} />
          </Button>
          <Button appearance="quietDanger" onPress={onRemove}>
            {t("removeSegment")}
          </Button>
        </div>
      </div>
    </TransportEditorCard>
  );
}
