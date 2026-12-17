import type ExcelJS from "exceljs";
import {
  type AgencyRoomSlot,
  agencyRoomSummaryHeading,
} from "./agency-rooming-sheet";

export const skier = "skieur (forfait)";
export const nonSkier = "non skieur (pas de forfait)";
export const thirdSkiDay = "3e jour de ski";
export const noTransport = "Sans transport";
export const commentSeparator = " · ";

type TransportRow = { row: number; label: string };

export function readAgencyTransportSummary(
  sheet: ExcelJS.Worksheet,
  lastBedRow: number,
  nameColumn: number,
) {
  const entries = new Map<string, TransportRow>();
  sheet.eachRow((row, number) => {
    if (number <= lastBedRow) return;
    const heading = row.getCell(nameColumn).text.trim();
    const city = heading.match(/^d[ée]part\s+(.+)$/iu)?.[1];
    if (city || normalizeTransportLabel(heading) === "sans transport") {
      entries.set(normalizeTransportLabel(city ?? noTransport), {
        row: number,
        label: city ? capitalizeCity(city) : noTransport,
      });
    }
  });
  return entries;
}

function normalizeTransportLabel(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("fr")
    .trim()
    .replace(/\s+/gu, " ");
}

export function agencyTransportLabel(
  city: string,
  entries: Map<string, TransportRow>,
) {
  const normalized = normalizeTransportLabel(city);
  if (normalized === "sans" || normalized === "sans transport")
    return noTransport;
  const options = [...entries.keys()].filter(
    (key) => normalized === key || normalized.startsWith(`${key} `),
  );
  const best = options.sort((left, right) => right.length - left.length)[0];
  return (best && entries.get(best)?.label) || capitalizeCity(city.trim());
}

function capitalizeCity(city: string) {
  return city.slice(0, 1).toLocaleUpperCase("fr") + city.slice(1);
}

export function isThirdSkiDayComment(text: string) {
  return text.trim().toLocaleLowerCase("fr") === thirdSkiDay;
}

export function writeAgencyRoomingSummary(
  sheet: ExcelJS.Worksheet,
  inventory: AgencyRoomSlot[],
  activeSlots: AgencyRoomSlot[],
  transports: Map<string, TransportRow>,
  columns: {
    activity: number;
    transport: number;
    comments: number;
    room: number;
    roomNumber: number;
    lastName: number;
    firstName: number;
  },
) {
  const beds = inventory.flatMap((slot) => slot.rows);
  const first = beds[0];
  const last = beds.at(-1);
  if (first === undefined || last === undefined) return;

  const range = (column: number) =>
    `${sheet.getRow(first).getCell(column).address}:${sheet.getRow(last).getCell(column).address}`;
  const transportCounts = new Map<string, { label: string; count: number }>();
  let skiCount = 0;
  let spaCount = 0;
  let thirdDayCount = 0;
  for (const number of beds) {
    const row = sheet.getRow(number);
    const activity = row.getCell(columns.activity).text;
    const label = row.getCell(columns.transport).text;
    if (label) {
      const key = normalizeTransportLabel(label);
      const count = transportCounts.get(key);
      if (count) {
        row.getCell(columns.transport).value = count.label;
        count.count++;
      } else {
        transportCounts.set(key, { label, count: 1 });
      }
    }
    if (activity === skier) {
      skiCount++;
      const comments = row
        .getCell(columns.comments)
        .text.split(commentSeparator);
      if (comments.some(isThirdSkiDayComment)) thirdDayCount++;
    }
    if (activity === nonSkier) spaCount++;
  }

  const totalsRow = last + 1;
  let nextTransportRow = Math.max(sheet.rowCount + 1, totalsRow);
  for (const [key, { label }] of transportCounts) {
    if (!transports.has(key)) {
      const row = nextTransportRow++;
      sheet.getRow(row).getCell(columns.lastName).value =
        label === noTransport ? noTransport : `Départ ${label}`;
      transports.set(key, { row, label });
    }
  }
  for (const [key, { row, label }] of transports) {
    sheet.getRow(row).getCell(columns.firstName).value = {
      formula: `COUNTIF(${range(columns.transport)},${excelCriterion(label)})`,
      result: transportCounts.get(key)?.count ?? 0,
    };
  }

  const roomCounts = new Map(inventory.map((slot) => [slot.type, 0]));
  for (const slot of activeSlots)
    roomCounts.set(slot.type, (roomCounts.get(slot.type) ?? 0) + 1);
  sheet.getRow(totalsRow).getCell(columns.room).value =
    agencyRoomSummaryHeading;
  sheet.getRow(totalsRow).getCell(columns.roomNumber).value = "Nombre";
  let roomRow = totalsRow + 1;
  for (const [type, count] of roomCounts) {
    const row = sheet.getRow(roomRow++);
    row.getCell(columns.room).value = type;
    row.getCell(columns.roomNumber).value = count;
  }

  const activityRange = range(columns.activity);
  const activitySummary = [
    ["Skieurs", `COUNTIF(${activityRange},"${skier}")`, skiCount],
    ["Non-skieurs", `COUNTIF(${activityRange},"${nonSkier}")`, spaCount],
    [
      "Options 3e jour de ski",
      `SUMPRODUCT(--(${activityRange}="${skier}"),--ISNUMBER(SEARCH("${commentSeparator}${thirdSkiDay}${commentSeparator}","${commentSeparator}"&${range(columns.comments)}&"${commentSeparator}")))`,
      thirdDayCount,
    ],
  ] as const;
  for (const [index, [label, formula, result]] of activitySummary.entries()) {
    const row = sheet.getRow(totalsRow + index);
    row.getCell("O").value = label;
    row.getCell("P").value = { formula, result };
  }
}

function excelCriterion(value: string) {
  return `"=${value.replace(/[~*?]/gu, "~$&").replace(/"/gu, '""')}"`;
}
