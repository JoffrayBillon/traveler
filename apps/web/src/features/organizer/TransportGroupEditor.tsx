import { ApiError } from "@traveler/api/client";
import { useTransportMutations } from "@traveler/api/transport/mutations";
import type {
  TransportGroup,
  TransportGroupInput,
  TransportSegment,
} from "@traveler/api/transport/transport.types";
import { Button, Card } from "@traveler/components/ui";
import { getLocale } from "@traveler/i18n";
import {
  getTransportDate,
  normalizeTransportDateTime,
} from "@traveler/lib/transport-schedule";
import { formatJourneyDate } from "@traveler/lib/trip-format";
import { type FormEvent, useEffect, useState } from "react";
import { DisclosureGroup, Form, type Key } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { ProfileDateTime } from "./ProfileDateTime";
import { ProfileText } from "./ProfileText";
import { TransportEditorCard } from "./TransportEditorCard";
import { TransportSegmentEditor } from "./TransportSegmentEditor";

type DraftSegment = TransportSegment & { draftKey: string };
type GroupDraft = Omit<TransportGroupInput, "segments"> & {
  segments: DraftSegment[];
};

const emptyGroup: GroupDraft = {
  name: "",
  sourceCity: "",
  outboundMeetingAt: null,
  outboundMeetingPlace: null,
  returnMeetingAt: null,
  returnMeetingPlace: null,
  segments: [],
};

export function TransportGroupEditor({
  tripId,
  group,
  onClose,
  onMessage,
}: {
  tripId: string;
  group?: TransportGroup;
  onClose: () => void;
  onMessage: (message: string) => void;
}) {
  const { t } = useTranslation();
  const mutations = useTransportMutations(tripId);
  const [draft, setDraft] = useState(() => toDraft(group));
  const [expanded, setExpanded] = useState(new Set<Key>());
  const [showErrors, setShowErrors] = useState(false);
  const locale = getLocale();
  const pending = t("toBeConfirmed");

  useEffect(() => {
    setDraft(toDraft(group));
    setExpanded(new Set());
    setShowErrors(false);
  }, [group]);

  function update<K extends keyof GroupDraft>(key: K, value: GroupDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateSegment(index: number, segment: TransportSegment) {
    setDraft((current) => ({
      ...current,
      segments: current.segments.map((value, valueIndex) =>
        valueIndex === index ? { ...segment, draftKey: value.draftKey } : value,
      ),
    }));
  }

  function moveSegment(index: number, destination: number) {
    setDraft((current) => {
      const segments = [...current.segments];
      const [segment] = segments.splice(index, 1);
      if (!segment) return current;
      segments.splice(destination, 0, segment);
      return { ...current, segments };
    });
  }

  function addSegment(direction: TransportSegment["direction"]) {
    const segment = blankSegment(direction);
    update("segments", [...draft.segments, segment]);
    setExpanded((current) => new Set([...current, segment.draftKey]));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalidCards = new Set<Key>();
    const outboundMeetingAt = normalizeTransportDateTime(
      draft.outboundMeetingAt,
    );
    const returnMeetingAt = normalizeTransportDateTime(draft.returnMeetingAt);
    if (outboundMeetingAt === undefined) invalidCards.add("outboundMeeting");
    if (returnMeetingAt === undefined) invalidCards.add("returnMeeting");
    const segments = draft.segments.map(({ draftKey, ...segment }) => {
      const departureAt = normalizeTransportDateTime(segment.departureAt);
      const arrivalAt = normalizeTransportDateTime(
        segment.arrivalAt,
        getTransportDate(segment.departureAt),
      );
      if (departureAt === undefined || arrivalAt === undefined)
        invalidCards.add(draftKey);
      return {
        ...segment,
        departureAt: departureAt ?? null,
        arrivalAt: arrivalAt ?? null,
      };
    });
    if (invalidCards.size) {
      setShowErrors(true);
      setExpanded((current) => new Set([...current, ...invalidCards]));
      return;
    }
    setShowErrors(false);
    const input: TransportGroupInput = {
      ...draft,
      outboundMeetingAt: outboundMeetingAt ?? null,
      returnMeetingAt: returnMeetingAt ?? null,
      segments,
    };
    try {
      if (group)
        await mutations.updateGroup.mutateAsync({ id: group.id, input });
      else await mutations.createGroup.mutateAsync(input);
      onMessage(t("transportGroupSaved"));
      onClose();
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.code === "transport_group_has_train_tickets"
      ) {
        onMessage(t("transportGroupHasTrainTickets"));
        return;
      }
      onMessage(
        error instanceof ApiError && error.code === "invalid_group"
          ? t("transportGroupInvalid")
          : t("transportGroupCouldNotBeSaved"),
      );
    }
  }

  async function deleteGroup() {
    if (!group) return;
    try {
      await mutations.deleteGroup.mutateAsync(group.id);
      onMessage(t("transportGroupDeleted"));
      onClose();
    } catch (error) {
      onMessage(
        error instanceof ApiError &&
          error.code === "transport_group_has_train_tickets"
          ? t("transportGroupHasTrainTickets")
          : t("transportGroupCouldNotBeDeletedWithTravelersAssigned"),
      );
    }
  }

  return (
    <Card as="section" spacing="comfortable" arrangement="stack">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h4 className="text-base font-bold">
            {group ? t("editTransportGroup") : t("createTransportGroup")}
          </h4>
          {group?.isDraft && (
            <p className="text-sm text-warning">
              {t("transportGroupNeedsDetails")}
            </p>
          )}
        </div>
        <Button appearance="quiet" onPress={onClose}>
          {t("cancel")}
        </Button>
      </header>
      <Form className="grid gap-4" onSubmit={save}>
        <div className="grid gap-3 sm:grid-cols-2">
          <ProfileText
            label={t("transportGroupName")}
            value={draft.name}
            onChange={(name) => update("name", name)}
          />
          <ProfileText
            label={t("departureCity")}
            value={draft.sourceCity}
            onChange={(sourceCity) => update("sourceCity", sourceCity)}
          />
        </div>
        <DisclosureGroup
          className="grid min-w-0 gap-3"
          allowsMultipleExpanded
          expandedKeys={expanded}
          onExpandedChange={setExpanded}
        >
          {(["outboundMeeting", "returnMeeting"] as const).map((meeting) => {
            const dateKey = `${meeting}At` as const;
            const placeKey = `${meeting}Place` as const;
            const date = normalizeTransportDateTime(draft[dateKey]);
            const summary = [
              draft[placeKey],
              date && formatJourneyDate(date, null, locale),
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <TransportEditorCard
                id={meeting}
                key={meeting}
                title={t(meeting)}
                summary={summary || pending}
              >
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <ProfileDateTime
                    label={t("meetingDateAndTime")}
                    value={draft[dateKey] ?? ""}
                    showErrors={showErrors}
                    onChange={(value) => update(dateKey, value || null)}
                  />
                  <ProfileText
                    label={t("meetingPlace")}
                    value={draft[placeKey] ?? ""}
                    onChange={(value) => update(placeKey, value || null)}
                  />
                </div>
              </TransportEditorCard>
            );
          })}
          <div className="grid gap-3">
            <h5 className="text-sm font-semibold">{t("transportSegments")}</h5>
            {(["outbound", "return"] as const).flatMap((direction) => {
              const indices = draft.segments.flatMap((segment, index) =>
                segment.direction === direction ? [index] : [],
              );
              return [
                <h6
                  key={`heading-${direction}`}
                  className="text-sm font-medium text-content-muted"
                >
                  {t(direction)}
                </h6>,
                ...indices.map((index, position) => {
                  const segment = draft.segments[index];
                  if (!segment) return null;
                  const previous = indices[position - 1];
                  const next = indices[position + 1];
                  return (
                    <TransportSegmentEditor
                      id={segment.draftKey}
                      key={segment.draftKey}
                      segment={segment}
                      showErrors={showErrors}
                      onChange={(value) => updateSegment(index, value)}
                      onMoveEarlier={
                        previous === undefined
                          ? undefined
                          : () => moveSegment(index, previous)
                      }
                      onMoveLater={
                        next === undefined
                          ? undefined
                          : () => moveSegment(index, next)
                      }
                      onRemove={() =>
                        update(
                          "segments",
                          draft.segments.filter(
                            (_, itemIndex) => itemIndex !== index,
                          ),
                        )
                      }
                    />
                  );
                }),
                <Button
                  key={`add-${direction}`}
                  appearance="secondary"
                  className="justify-self-start"
                  onPress={() => addSegment(direction)}
                >
                  {t(
                    direction === "outbound"
                      ? "addOutboundSegment"
                      : "addReturnSegment",
                  )}
                </Button>,
              ];
            })}
          </div>
        </DisclosureGroup>
        {showErrors && (
          <p role="alert" className="text-sm text-danger">
            {t("transportScheduleInvalid")}
          </p>
        )}
        <footer className="flex flex-wrap gap-2">
          <Button
            type="submit"
            isDisabled={
              mutations.updateGroup.isPending || mutations.createGroup.isPending
            }
          >
            {t("save")}
          </Button>
          {group && (
            <Button
              appearance="quietDanger"
              onPress={() => void deleteGroup()}
              isDisabled={mutations.deleteGroup.isPending}
            >
              {t("deleteTransportGroup")}
            </Button>
          )}
        </footer>
      </Form>
    </Card>
  );
}

function toDraft(group?: TransportGroup): GroupDraft {
  if (!group) return emptyGroup;
  return {
    name: group.name,
    sourceCity: group.sourceCity,
    outboundMeetingAt: group.outboundMeetingAt,
    outboundMeetingPlace: group.outboundMeetingPlace,
    returnMeetingAt: group.returnMeetingAt,
    returnMeetingPlace: group.returnMeetingPlace,
    segments: group.segments.map(({ position: _position, ...segment }) => ({
      ...segment,
      draftKey: segment.id ?? crypto.randomUUID(),
    })),
  };
}

function blankSegment(direction: TransportSegment["direction"]): DraftSegment {
  return {
    draftKey: crypto.randomUUID(),
    direction,
    mode: "train",
    origin: "",
    destination: "",
    departureAt: null,
    arrivalAt: null,
    serviceReference: null,
  };
}
