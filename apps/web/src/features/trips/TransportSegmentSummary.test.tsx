import { render, screen } from "@testing-library/react";
import "@traveler/i18n";
import { expect, it } from "vitest";
import { TransportSegmentSummary } from "./TransportSegmentSummary";

it("shows local times and distinguishes a late-night arrival from a same-day arrival", () => {
  const segment = {
    direction: "outbound",
    mode: "flight",
    origin: "Paris",
    destination: "Athènes",
    departureAt: "2027-03-27T23:10:00+01:00",
    arrivalAt: "2027-03-29T02:05:00+03:00",
    serviceReference: "AF 123",
    instructions: "Terminal 2",
  } as const;
  const { rerender } = render(
    <ol>
      <TransportSegmentSummary segment={segment} />
    </ol>,
  );

  expect(screen.getByText("27 mars 2027")).toBeVisible();
  expect(screen.getByText("23:10")).toBeVisible();
  expect(screen.getByText("02:05")).toBeVisible();
  expect(screen.getByText("J+2")).toBeVisible();
  expect(screen.getByText("AF 123")).toBeVisible();
  expect(screen.getByText("Terminal 2")).toBeVisible();

  rerender(
    <ol>
      <TransportSegmentSummary
        segment={{ ...segment, arrivalAt: "2027-03-27T23:55" }}
      />
    </ol>,
  );
  expect(screen.queryByText(/^J\+/)).not.toBeInTheDocument();

  rerender(
    <ol>
      <TransportSegmentSummary segment={{ ...segment, departureAt: null }} />
    </ol>,
  );
  expect(screen.getByText("29 mars 2027")).toBeVisible();
  expect(screen.getByText("À confirmer")).toBeVisible();
});
