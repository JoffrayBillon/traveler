import type { StaffTraveler } from "@traveler/api/participants/participant.types";
import type { TransportView } from "@traveler/api/transport/transport.types";

export function summarizeOrganizerDashboard(
  participants: readonly Pick<
    StaffTraveler,
    "userId" | "activityProfile" | "skiDayThree"
  >[],
  transports: readonly Pick<
    TransportView["participants"][number],
    "userId" | "groupId" | "transportChoice"
  >[],
) {
  const transportByUser = new Map(
    transports.map((person) => [person.userId, person]),
  );
  const groupCounts = new Map<string, number>();
  let ski = 0;
  let spa = 0;
  let skiDayThree = 0;
  let noTransport = 0;
  let unassignedTransport = 0;

  for (const person of participants) {
    if (person.activityProfile === "ski") {
      ski += 1;
      if (person.skiDayThree) skiDayThree += 1;
    } else if (person.activityProfile === "spa") {
      spa += 1;
    }

    const transport = transportByUser.get(person.userId);
    if (transport?.groupId) {
      groupCounts.set(
        transport.groupId,
        (groupCounts.get(transport.groupId) ?? 0) + 1,
      );
    } else if (transport?.transportChoice === "none") {
      noTransport += 1;
    } else {
      unassignedTransport += 1;
    }
  }

  return {
    total: participants.length,
    ski,
    spa,
    packageUnknown: participants.length - ski - spa,
    skiDayThree,
    withoutSkiDayThree: ski - skiDayThree,
    groupCounts,
    noTransport,
    unassignedTransport,
  };
}
