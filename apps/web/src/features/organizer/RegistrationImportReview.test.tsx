import { render, screen, within } from "@testing-library/react";
import "@traveler/i18n";
import { expect, it } from "vitest";
import { RegistrationImportReview } from "./RegistrationImportReview";

it("shows payment changes and keeps visible conflicting variations classified as unchanged", () => {
  const booking = {
    row: 2,
    reference: "book-1",
    firstName: "Alex",
    lastName: "Example",
  };
  render(
    <RegistrationImportReview
      source="validated_roster"
      rows={[
        {
          ...booking,
          action: "updated",
          values: [
            { field: "paymentStatus", before: "partially_paid", after: "paid" },
          ],
        },
        {
          ...booking,
          row: 3,
          reference: "book-2",
          action: "unchanged",
          preservedActivityProfile: { current: "ski", file: "spa" },
          values: [],
        },
        {
          ...booking,
          row: 4,
          reference: "book-3",
          action: "unchanged",
          values: [],
        },
      ]}
    />,
  );
  const rows = screen.getAllByRole("listitem");
  expect(rows).toHaveLength(2);
  const [payment, preserved] = rows;
  if (!payment || !preserved) throw new Error("Missing import review rows");
  expect(within(payment).getByText("Avant Partiellement payé")).toBeVisible();
  expect(within(payment).getByText("Après Payé")).toBeVisible();
  expect(
    within(preserved).getByText(
      "Déclinaison conservée : Ski. Le fichier indique Spa.",
    ),
  ).toBeVisible();
});
