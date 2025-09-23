import {
  addDays,
  addMinutes,
  isBefore,
  max as maxDate,
  min as minDate,
  parseISO,
} from "date-fns";
import { fromZonedTime as zonedTimeToUtc, toZonedTime as utcToZonedTime } from "date-fns-tz";

export type Interval = { start: Date; end: Date };

export type WorkingHoursConfig = {
  days: number[]; // 1=Mon ... 7=Sun
  start: string; // "HH:mm"
  end: string;   // "HH:mm"
};

export type SlotSuggestParams = {
  durationMin: number;
  timeZone: string;
  from?: Date; // defaults: now + minLeadMin
  to?: Date;   // defaults: from + days
  days?: number; // if "to" not provided
  workingHours?: Partial<WorkingHoursConfig>;
  bufferMin?: number; // buffer around busy blocks and before/after meeting
  minLeadMin?: number;
  maxSlots?: number;
  stepMin?: number; // granularity of slot starts
};

export type BusyBlock = { start: string; end: string };

const DEFAULT_WORKING_HOURS: WorkingHoursConfig = {
  days: [1, 2, 3, 4, 5],
  start: "09:00",
  end: "17:00",
};

function parseHmToDate(baseLocal: Date, hm: string, timeZone: string): Date {
  const [h, m] = hm.split(":").map((s) => Number(s));
  const local = new Date(baseLocal);
  local.setHours(h, m, 0, 0);
  return zonedTimeToUtc(local, timeZone);
}

export function buildWorkingWindows(
  params: Required<Pick<SlotSuggestParams, "timeZone">> &
    Pick<SlotSuggestParams, "from" | "to" | "days" | "workingHours">
): Interval[] {
  const tz = params.timeZone;
  const wh: WorkingHoursConfig = {
    ...DEFAULT_WORKING_HOURS,
    ...(params.workingHours ?? {}),
  } as WorkingHoursConfig;

  const from = params.from ?? new Date();
  const to = params.to ?? addDays(from, params.days ?? 10);

  const windows: Interval[] = [];
  for (let d = new Date(from); d < to; d = addDays(d, 1)) {
    const local = utcToZonedTime(d, tz);
    // get day of week: 0=Sun..6=Sat, convert to 1..7
    const dow = ((local.getDay() + 6) % 7) + 1;
    if (!wh.days.includes(dow)) continue;

    const dayStartUtc = parseHmToDate(local, wh.start, tz);
    const dayEndUtc = parseHmToDate(local, wh.end, tz);
    // skip if ends before starts
    if (isBefore(dayEndUtc, dayStartUtc)) continue;

    // clamp to [from, to]
    const start = maxDate([dayStartUtc, from]);
    const end = minDate([dayEndUtc, to]);
    if (isBefore(end, start)) continue;
    windows.push({ start, end });
  }
  return windows;
}

export function mergeIntervals(intervals: Interval[]): Interval[] {
  if (intervals.length === 0) return [];
  const sorted = intervals
    .slice()
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const result: Interval[] = [];
  let current = { ...sorted[0] };
  for (let i = 1; i < sorted.length; i++) {
    const next = sorted[i];
    if (current.end >= next.start) {
      current.end = new Date(Math.max(current.end.getTime(), next.end.getTime()));
    } else {
      result.push(current);
      current = { ...next };
    }
  }
  result.push(current);
  return result;
}

export function subtractIntervals(source: Interval[], blocks: Interval[]): Interval[] {
  if (source.length === 0) return [];
  if (blocks.length === 0) return source;
  const result: Interval[] = [];
  const mergedBlocks = mergeIntervals(blocks);
  for (const s of source) {
    let cursor = new Date(s.start);
    for (const b of mergedBlocks) {
      if (b.end <= cursor) continue;
      if (b.start >= s.end) break;
      if (b.start > cursor) {
        result.push({ start: new Date(cursor), end: new Date(Math.min(b.start.getTime(), s.end.getTime())) });
      }
      cursor = new Date(Math.max(cursor.getTime(), b.end.getTime()));
      if (cursor >= s.end) break;
    }
    if (cursor < s.end) result.push({ start: cursor, end: new Date(s.end) });
  }
  return result;
}

export function expandBusyWithBuffer(busy: BusyBlock[], bufferMin: number): Interval[] {
  const bufferMs = bufferMin * 60 * 1000;
  return busy
    .filter((b) => b.start && b.end)
    .map((b) => ({ start: new Date(parseISO(b.start)), end: new Date(parseISO(b.end)) }))
    .map((it) => ({ start: new Date(it.start.getTime() - bufferMs), end: new Date(it.end.getTime() + bufferMs) }));
}

export function generateSlots(
  freeWindows: Interval[],
  params: Required<Pick<SlotSuggestParams, "durationMin" | "maxSlots" | "stepMin" | "bufferMin">>,
  notBefore?: Date
): Interval[] {
  const durationMs = params.durationMin * 60 * 1000;
  const stepMs = params.stepMin * 60 * 1000;
  const bufferMs = params.bufferMin * 60 * 1000;
  const slots: Interval[] = [];
  for (const w of freeWindows) {
    let start = new Date(Math.max(w.start.getTime() + bufferMs, notBefore ? notBefore.getTime() : w.start.getTime()));
    const latestStart = new Date(w.end.getTime() - bufferMs - durationMs);
    while (start <= latestStart) {
      const end = new Date(start.getTime() + durationMs);
      slots.push({ start, end });
      if (slots.length >= params.maxSlots) return slots;
      start = new Date(start.getTime() + stepMs);
    }
  }
  return slots;
}

export function toZonedIso(slot: Interval, timeZone: string) {
  const startZ = utcToZonedTime(slot.start, timeZone);
  const endZ = utcToZonedTime(slot.end, timeZone);
  return { start: startZ.toISOString(), end: endZ.toISOString() };
}

export function suggestSlotsFromBusy(
  busy: BusyBlock[],
  params: SlotSuggestParams
) {
  const bufferMin = params.bufferMin ?? 15;
  const minLeadMin = params.minLeadMin ?? 60;
  const days = params.days ?? 10;
  const maxSlots = params.maxSlots ?? 20;
  const stepMin = params.stepMin ?? 15;
  const timeZone = params.timeZone;

  const now = new Date();
  const notBefore = addMinutes(now, minLeadMin);
  const from = params.from ? maxDate([params.from, notBefore]) : notBefore;
  const to = params.to ?? addDays(from, days);

  const workingWindows = buildWorkingWindows({ timeZone, from, to, days, workingHours: params.workingHours });
  const busyIntervals = expandBusyWithBuffer(busy, bufferMin);
  const freeWindows = subtractIntervals(workingWindows, busyIntervals);

  const slotIntervals = generateSlots(
    freeWindows,
    { durationMin: params.durationMin, maxSlots, stepMin, bufferMin },
    from
  );
  return slotIntervals.map((s) => ({
    start: s.start.toISOString(),
    end: s.end.toISOString(),
    local: toZonedIso(s, timeZone),
  }));
}


