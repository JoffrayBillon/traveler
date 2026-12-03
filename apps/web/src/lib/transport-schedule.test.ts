import { expect, it } from "vitest";
import {
  getTransportDate,
  getTransportTiming,
  normalizeTransportDateTime,
} from "./transport-schedule";

it("normalizes pasted local times and preserves even older ISO offsets", () => {
  expect(normalizeTransportDateTime(" 7/2/2027\t9h05 ")).toBe(
    "2027-02-07T09:05",
  );
  expect(normalizeTransportDateTime("2027-02-07 09:05:30+01:00")).toBe(
    "2027-02-07T09:05:30+01:00",
  );
  expect(normalizeTransportDateTime(" ")).toBeNull();
  expect(normalizeTransportDateTime("31/02/2027 09:00")).toBeUndefined();
  expect(normalizeTransportDateTime("00/02/2027 09:05")).toBeUndefined();
  expect(normalizeTransportDateTime("01/02/2027 09:05")).toBe(
    "2027-02-01T09:05",
  );
  expect(getTransportTiming("2027-02-00T09:05", "fr-FR")).toBeNull();
  expect(normalizeTransportDateTime("2027-02-07T24:00")).toBeUndefined();
  expect(normalizeTransportDateTime("2027-02-07T09:60")).toBeUndefined();
  expect(normalizeTransportDateTime("2027-02-07")).toBeUndefined();
});

it("uses the departure date as the first valid day for arrival", () => {
  const departure = getTransportDate("7/2/2027");
  expect(departure?.toString()).toBe("2027-02-07");
  expect(
    normalizeTransportDateTime("2027-02-06T09:05", departure),
  ).toBeUndefined();
  expect(normalizeTransportDateTime("2027-02-07T09:05", departure)).toBe(
    "2027-02-07T09:05",
  );
});
