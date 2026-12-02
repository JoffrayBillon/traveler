import type { TripInstruction } from "@traveler/api/trips/instructions";
import { TripInstructionBody } from "@traveler/components/TripInstructionBody";
import { Button, Card } from "@traveler/components/ui";
import { ArrowDown, ArrowUp, GripVertical, Trash2 } from "lucide-react";
import {
  DropIndicator,
  GridList,
  GridListItem,
  useDragAndDrop,
} from "react-aria-components";
import { useTranslation } from "react-i18next";

export function TripInstructionList({
  instructions,
  onMove,
  onRemove,
  isSaving,
}: {
  instructions: TripInstruction[];
  onMove: (index: number, destination: number) => void;
  onRemove: (id: string) => void;
  isSaving: boolean;
}) {
  const { t } = useTranslation();
  const canDrag = instructions.length > 1 && !isSaving;
  const { dragAndDropHooks } = useDragAndDrop({
    isDisabled: !canDrag,
    getItems: (keys) =>
      [...keys].map((key) => ({
        "application/x-traveler-instruction": String(key),
      })),
    getAllowedDropOperations: () => ["move"],
    onReorder({ keys, target }) {
      if (!canDrag || keys.size !== 1 || target.dropPosition === "on") return;
      const source = instructions.findIndex(({ id }) => keys.has(id));
      const targetIndex = instructions.findIndex(({ id }) => id === target.key);
      if (source < 0 || targetIndex < 0) return;
      const insert = targetIndex + (target.dropPosition === "after" ? 1 : 0);
      onMove(source, insert - (source < insert ? 1 : 0));
    },
    renderDropIndicator: (target) => (
      <DropIndicator
        target={target}
        className="relative -my-1 hidden h-0.5 rounded-full bg-accent data-[drop-target]:block"
      />
    ),
  });
  if (!instructions.length)
    return (
      <p className="text-sm text-content-muted">{t("tripInstructionsEmpty")}</p>
    );

  return (
    <GridList
      aria-label={t("tripInstructions")}
      className="grid min-w-0 gap-2"
      dragAndDropHooks={dragAndDropHooks}
      keyboardNavigationBehavior="tab"
    >
      {instructions.map(({ id, message, important, format }, index) => (
        <GridListItem
          id={id}
          key={id}
          textValue={message}
          className="min-w-0 rounded-card outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&[draggable=true]]:cursor-grab data-[dragging]:cursor-grabbing data-[dragging]:opacity-60"
        >
          <Card
            spacing="compact"
            arrangement="none"
            className="flex flex-wrap items-start justify-between gap-2"
          >
            <div className="flex min-w-0 flex-1 items-start gap-2">
              <Button
                slot="drag"
                appearance="quiet"
                size="sm"
                aria-label={t("tripInstructionDrag", { position: index + 1 })}
                className="min-h-11 shrink-0 px-2.5"
                isDisabled={!canDrag}
              >
                <GripVertical size={18} aria-hidden="true" />
              </Button>
              <div className="grid min-w-0 gap-1 self-center">
                {important && (
                  <strong className="text-sm">
                    {t("tripInstructionImportant")}
                  </strong>
                )}
                <div className="min-w-0 text-sm">
                  <TripInstructionBody message={message} format={format} />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              <Button
                appearance="quiet"
                size="sm"
                aria-label={t("tripInstructionMoveUp", { position: index + 1 })}
                isDisabled={isSaving || index === 0}
                onPress={() => onMove(index, index - 1)}
              >
                <ArrowUp size={17} aria-hidden="true" />
              </Button>
              <Button
                appearance="quiet"
                size="sm"
                aria-label={t("tripInstructionMoveDown", {
                  position: index + 1,
                })}
                isDisabled={isSaving || index === instructions.length - 1}
                onPress={() => onMove(index, index + 1)}
              >
                <ArrowDown size={17} aria-hidden="true" />
              </Button>
              <Button
                appearance="quiet"
                size="sm"
                aria-label={t("tripInstructionRemove", { position: index + 1 })}
                isDisabled={isSaving}
                onPress={() => onRemove(id)}
              >
                <Trash2 size={17} aria-hidden="true" />
              </Button>
            </div>
          </Card>
        </GridListItem>
      ))}
    </GridList>
  );
}
