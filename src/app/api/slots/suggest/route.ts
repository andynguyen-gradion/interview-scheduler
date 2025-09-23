import { NextResponse } from "next/server";
import { authOptions } from "@/lib/authOptions";
import { getServerSession } from "next-auth";
import { getAuthorizedCalendarClient } from "@/lib/google";
import { suggestSlotsFromBusy } from "@/lib/slots";
import { rerankSlotsLLM } from "@/lib/ai";

type ReqBody = {
  durationMin: number;
  timeZone: string;
  days?: number;
  workingHours?: { days?: number[]; start?: string; end?: string };
  bufferMin?: number;
  minLeadMin?: number;
  maxSlots?: number;
  stepMin?: number;
  calendarId?: string;
  timeMin?: string;
  timeMax?: string;
};

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body: ReqBody = await req.json();
  const { durationMin, timeZone } = body;
  if (!durationMin || !timeZone) {
    return NextResponse.json({ error: "durationMin and timeZone are required" }, { status: 400 });
  }

  const cal = await getAuthorizedCalendarClient((session.user as { id?: string }).id as string);
  const timeMin = body.timeMin ?? new Date().toISOString();
  const timeMax = body.timeMax ?? new Date(Date.now() + 1000 * 60 * 60 * 24 * (body.days ?? 10)).toISOString();
  const fb = await cal.freebusy.query({
    requestBody: {
      timeMin,
      timeMax,
      items: [{ id: body.calendarId ?? "primary" }],
    },
  });
  const busy = fb.data.calendars?.[(body.calendarId ?? "primary")]?.busy ?? [];

  let slots = suggestSlotsFromBusy(busy as { start: string; end: string }[], {
    durationMin,
    timeZone,
    days: body.days,
    workingHours: body.workingHours,
    bufferMin: body.bufferMin,
    minLeadMin: body.minLeadMin,
    maxSlots: body.maxSlots,
    stepMin: body.stepMin,
  });
  // AI rerank while preserving full slot objects (which include local field)
  const minimal = slots.map((s) => ({ start: s.start, end: s.end }));
  const ranked = await rerankSlotsLLM(minimal, { timeZone, durationMin });
  const used = new Set<number>();
  const reorder: typeof slots = [];
  for (const r of ranked) {
    const idx = minimal.findIndex((m, i) => !used.has(i) && m.start === r.start && m.end === r.end);
    if (idx >= 0) {
      used.add(idx);
      reorder.push(slots[idx]);
    }
  }
  for (let i = 0; i < slots.length; i++) if (!used.has(i)) reorder.push(slots[i]);
  slots = reorder;
  return NextResponse.json({ slots, meta: { source: "google-freebusy", timeMin, timeMax, reranked: true } });
}


