import { describe, expect, it } from "vitest";
import { summarizeOrganizerDashboard } from "./organizer-dashboard";

describe("organizer dashboard", () => {
  it("counts confirmed options and keeps unassigned transport separate", () => {
    const participants = [
      { userId: "a", activityProfile: "ski", skiDayThree: true },
      { userId: "b", activityProfile: "ski", skiDayThree: false },
      { userId: "c", activityProfile: "spa", skiDayThree: false },
      { userId: "d", activityProfile: null, skiDayThree: null },
    ] as const;
    expect(
      summarizeOrganizerDashboard(participants, [
        { userId: "a", groupId: "paris", transportChoice: "group" },
        { userId: "b", groupId: "paris", transportChoice: "group" },
        { userId: "c", groupId: null, transportChoice: "none" },
      ]),
    ).toEqual({
      total: 4,
      ski: 2,
      spa: 1,
      packageUnknown: 1,
      skiDayThree: 1,
      withoutSkiDayThree: 1,
      groupCounts: new Map([["paris", 2]]),
      noTransport: 1,
      unassignedTransport: 1,
    });
  });
});
