import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RoomPlanPreview } from "./RoomPlanPreview";

it("shows the final occupancy and counts the places in completely empty rooms", () => {
  render(
    <RoomPlanPreview
      plan={{
        snapshot: "snapshot",
        roomsToCreate: [],
        assignments: [
          {
            userId: "alice",
            firstName: "Alice",
            lastName: "Alpine",
            gender: "F",
            roomId: "one",
            roomName: "01",
          },
        ],
        roomOccupancy: [
          { roomId: "one", capacity: 2, occupied: 2 },
          { roomId: "two", capacity: 4, occupied: 0 },
          { roomId: "three", capacity: 3, occupied: 1 },
        ],
        unassignedEligible: 0,
        missingGender: 0,
      }}
      isApplying={false}
      onApply={vi.fn()}
      onCancel={vi.fn()}
    />,
  );
  const room = within(screen.getByRole("listitem"));
  expect(room.getByText("Alice Alpine")).toBeVisible();
  expect(room.getByText("Complète · 2/2")).toBeVisible();
  expect(screen.getByText(/Chambres entièrement vides : 1/)).toHaveTextContent(
    "Places dans ces chambres : 4",
  );
  expect(screen.getByText("Places libres au total : 6")).toBeVisible();
});

import "@traveler/i18n";
