import { type Editor, useEditorState } from "@tiptap/react";
import { buttonStyles } from "@traveler/components/ui";
import { Bold, Italic, List, ListOrdered } from "lucide-react";
import { Group, ToggleButton } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { TripInstructionLinkDialog } from "./TripInstructionLinkDialog";

export function TripInstructionToolbar({
  editor,
  isDisabled,
}: {
  editor: Editor;
  isDisabled: boolean;
}) {
  const { t } = useTranslation();
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
    }),
  });
  const actions = [
    {
      key: "bold",
      label: t("tripInstructionBold"),
      Icon: Bold,
      toggle: () => editor.chain().focus().toggleBold().run(),
    },
    {
      key: "italic",
      label: t("tripInstructionItalic"),
      Icon: Italic,
      toggle: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      key: "bulletList",
      label: t("tripInstructionBulletList"),
      Icon: List,
      toggle: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      key: "orderedList",
      label: t("tripInstructionOrderedList"),
      Icon: ListOrdered,
      toggle: () => editor.chain().focus().toggleOrderedList().run(),
    },
  ] as const;

  return (
    <Group
      aria-label={t("tripInstructionFormatting")}
      className="flex flex-wrap gap-1 border-b border-border bg-surface-muted p-1.5"
    >
      {actions.map(({ key, label, Icon, toggle }) => (
        <ToggleButton
          key={key}
          aria-label={label}
          isSelected={active[key]}
          onChange={toggle}
          isDisabled={isDisabled}
          className={buttonStyles({
            appearance: "quiet",
            size: "sm",
            class: "data-[selected]:bg-accent/15 data-[selected]:text-accent",
          })}
        >
          <Icon aria-hidden="true" size={17} />
        </ToggleButton>
      ))}
      <TripInstructionLinkDialog editor={editor} isDisabled={isDisabled} />
    </Group>
  );
}
