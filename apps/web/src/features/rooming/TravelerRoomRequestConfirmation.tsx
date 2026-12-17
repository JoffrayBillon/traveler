import { Button, messageStyles } from "@traveler/components/ui";
import { modalFormStyles } from "@traveler/components/ui/modal-form.styles";
import type { TranslationKey } from "@traveler/i18n/resources";
import { useId } from "react";
import { Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { useTranslation } from "react-i18next";

export function TravelerRoomRequestConfirmation({
  room,
  exchangeWith,
  isPending,
  errorLabel,
  onCancel,
  onConfirm,
}: {
  room: string;
  exchangeWith: string | undefined;
  isPending: boolean;
  errorLabel: TranslationKey | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  const descriptionId = useId();
  const modal = modalFormStyles();

  return (
    <ModalOverlay
      isOpen
      onOpenChange={(open) => {
        if (!open && !isPending) onCancel();
      }}
      isKeyboardDismissDisabled={isPending}
      className={modal.overlay()}
    >
      <Modal className={modal.modal({ class: "max-w-md" })}>
        <Dialog
          role="alertdialog"
          aria-describedby={descriptionId}
          className={modal.dialog({ class: "h-auto max-sm:h-auto" })}
        >
          <div className="grid gap-4 p-5">
            <Heading slot="title" className="text-lg font-bold">
              {t("confirmTravelerRoomRequest")}
            </Heading>
            <p id={descriptionId} className={modal.description()}>
              {exchangeWith
                ? t("confirmTravelerRoomExchangeDescription", {
                    room,
                    name: exchangeWith,
                  })
                : t("confirmTravelerRoomPlaceDescription", { room })}
            </p>
            {errorLabel && (
              <p role="alert" className={messageStyles({ tone: "danger" })}>
                {t(errorLabel)}
              </p>
            )}
            <div className={modal.actions()}>
              <Button autoFocus isDisabled={isPending} onPress={onCancel}>
                {t("cancel")}
              </Button>
              <Button
                appearance="primary"
                isPending={isPending}
                onPress={onConfirm}
              >
                {t(
                  exchangeWith
                    ? "confirmTravelerRoomExchange"
                    : "confirmTravelerRoomPlace",
                )}
              </Button>
            </div>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
