import type { Editor } from "@tiptap/react";
import { Button, ModalForm, textFieldStyles } from "@traveler/components/ui";
import { normalizeInstructionLink } from "@traveler/lib/instruction-link";
import { Link2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Input, Label, TextField } from "react-aria-components";
import { useTranslation } from "react-i18next";

export function TripInstructionLinkDialog({
  editor,
  isDisabled,
}: {
  editor: Editor;
  isDisabled: boolean;
}) {
  const { t } = useTranslation();
  const [isOpen, setOpen] = useState(false);
  const [href, setHref] = useState("");
  const [title, setTitle] = useState("");
  const [invalid, setInvalid] = useState<"address" | "text" | null>(null);
  const [usesSelection, setUsesSelection] = useState(false);
  const [isEditing, setEditing] = useState(false);

  function open() {
    const editing = editor.isActive("link");
    setEditing(editing);
    setUsesSelection(editing || !editor.state.selection.empty);
    setHref(editing ? (editor.getAttributes("link").href ?? "") : "");
    setTitle("");
    setInvalid(null);
    setOpen(true);
  }

  function insert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    const url = normalizeInstructionLink(href);
    if (!url) {
      setInvalid("address");
      return;
    }
    if (usesSelection) {
      editor.chain().extendMarkRange("link").setLink({ href: url }).run();
    } else {
      const text = title.trim();
      if (!text) {
        setInvalid("text");
        return;
      }
      editor.commands.insertContent({
        type: "text",
        text,
        marks: [{ type: "link", attrs: { href: url } }],
      });
    }
    setOpen(false);
  }

  return (
    <>
      <Button
        appearance="quiet"
        size="sm"
        isDisabled={isDisabled}
        aria-label={t("tripInstructionLink")}
        onPress={open}
      >
        <Link2 aria-hidden="true" size={17} />
      </Button>
      <ModalForm
        isOpen={isOpen}
        isSubmitting={false}
        title={t("tripInstructionLink")}
        description={t("tripInstructionLinkHint")}
        closeLabel={t("close")}
        cancelLabel={t("cancel")}
        submitLabel={t("tripInstructionLinkInsert")}
        submittingLabel={t("saving")}
        message={
          invalid === "address"
            ? t("tripInstructionLinkInvalid")
            : invalid === "text"
              ? t("tripInstructionLinkTextRequired")
              : ""
        }
        onOpenChange={setOpen}
        onSubmit={insert}
      >
        <div className="grid gap-3">
          {!usesSelection && (
            <TextField
              className="grid gap-2"
              value={title}
              onChange={(value) => {
                setTitle(value);
                setInvalid(null);
              }}
              isRequired
              isInvalid={invalid === "text"}
            >
              <Label className={textFieldStyles().label()}>
                {t("tripInstructionLinkText")}
              </Label>
              <Input className={textFieldStyles().input()} autoFocus />
            </TextField>
          )}
          <TextField
            className="grid gap-2"
            value={href}
            onChange={(value) => {
              setHref(value);
              setInvalid(null);
            }}
            isRequired
            isInvalid={invalid === "address"}
          >
            <Label className={textFieldStyles().label()}>
              {t("tripInstructionLinkAddress")}
            </Label>
            <Input
              className={textFieldStyles().input()}
              inputMode="url"
              autoFocus={usesSelection}
            />
          </TextField>
          {isEditing && (
            <Button
              appearance="quiet"
              className="justify-self-start"
              onPress={() => {
                editor.chain().extendMarkRange("link").unsetLink().run();
                setOpen(false);
              }}
            >
              {t("tripInstructionLinkRemove")}
            </Button>
          )}
        </div>
      </ModalForm>
    </>
  );
}
