import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import {
  tripInstructionMaximumCount,
  tripInstructionMaximumLength,
} from "@traveler/api/trips/instructions";
import {
  Button,
  Card,
  checkboxStyles,
  textFieldStyles,
} from "@traveler/components/ui";
import { normalizeInstructionLink } from "@traveler/lib/instruction-link";
import { useEffect, useId, useState } from "react";
import { Checkbox } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { TripInstructionToolbar } from "./TripInstructionToolbar";

const extensions = [
  StarterKit.configure({
    blockquote: false,
    code: false,
    codeBlock: false,
    heading: false,
    horizontalRule: false,
    strike: false,
    underline: false,
    link: {
      openOnClick: false,
      isAllowedUri: (uri) => Boolean(normalizeInstructionLink(uri)),
    },
  }),
  Markdown,
];

export function TripInstructionComposer({
  atLimit,
  isPublishing,
  onPublish,
}: {
  atLimit: boolean;
  isPublishing: boolean;
  onPublish: (message: string, important: boolean) => Promise<void>;
}) {
  const { t } = useTranslation();
  const labelId = useId();
  const [message, setMessage] = useState("");
  const [important, setImportant] = useState(false);
  const editor = useEditor({
    extensions,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-labelledby": labelId,
        "aria-multiline": "true",
        "aria-required": "true",
        class:
          "grid min-h-32 min-w-0 content-start gap-2 wrap-anywhere px-3 py-2 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus [&_a]:text-accent [&_a]:underline [&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:ps-5",
      },
    },
    onUpdate: ({ editor }) =>
      setMessage(editor.getText().trim() ? editor.getMarkdown().trim() : ""),
  });
  const tooLong = message.length > tripInstructionMaximumLength;
  const canPublish = Boolean(message) && !tooLong && !atLimit && !isPublishing;

  useEffect(() => {
    editor?.setEditable(!isPublishing, false);
  }, [editor, isPublishing]);

  async function submit() {
    if (!canPublish || !editor) return;
    try {
      await onPublish(message, important);
      editor.commands.clearContent();
      setMessage("");
      setImportant(false);
    } catch {
      // The settings panel displays the mutation error and the editor keeps the draft.
    }
  }

  return (
    <Card spacing="compact" arrangement="stack">
      <div className="grid min-w-0 gap-2">
        <span id={labelId} className={textFieldStyles().label()}>
          {t("tripInstructionMessage")}
        </span>
        <div className="min-w-0 overflow-hidden rounded-control border border-border bg-surface">
          {editor && (
            <TripInstructionToolbar editor={editor} isDisabled={isPublishing} />
          )}
          <EditorContent editor={editor} />
        </div>
        {tooLong && (
          <p role="status" className="text-sm text-danger">
            {t("tripInstructionTooLong", {
              limit: tripInstructionMaximumLength,
            })}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Checkbox
          className={checkboxStyles()}
          isSelected={important}
          onChange={setImportant}
          isDisabled={isPublishing}
        >
          {t("tripInstructionImportant")}
        </Checkbox>
        <Button onPress={submit} isDisabled={!canPublish}>
          {t("tripInstructionPublish")}
        </Button>
      </div>
      {atLimit && (
        <p className="text-sm text-content-muted">
          {t("tripInstructionsLimit", { limit: tripInstructionMaximumCount })}
        </p>
      )}
    </Card>
  );
}
