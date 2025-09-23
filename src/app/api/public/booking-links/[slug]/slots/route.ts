import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthorizedCalendarClient } from "@/lib/google";
import { suggestSlotsFromBusy } from "@/lib/slots";
import { rerankSlotsLLM } from "@/lib/ai";

type Params = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, ctx: Params) {
  const { slug } = await ctx.params;
  const link = await prisma.bookingLink.findUnique({ where: { slug } });
  if (!link) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const cal = await getAuthorizedCalendarClient(link.organizerUserId);
  const now = new Date();
  const timeMin = now.toISOString();
  const timeMax = new Date(now.getTime() + 1000 * 60 * 60 * 24 * link.days).toISOString();
  const fb = await cal.freebusy.query({
    requestBody: {
      timeMin,
      timeMax,
      items: [{ id: "primary" }],
    },
  });
  const busy = fb.data.calendars?.["primary"]?.busy ?? [];
  let slots = suggestSlotsFromBusy(busy as Array<{ start: string; end: string }>, {
    durationMin: link.durationMin,
    timeZone: link.timeZone,
    days: link.days,
    workingHours: (link.workingHours ?? undefined) as { days?: number[]; start?: string; end?: string } | undefined,
    bufferMin: link.bufferMin,
    minLeadMin: link.minLeadMin,
    maxSlots: 30,
    stepMin: 15,
  });
  // AI rerank with LLM (graceful fallback inside function)
  const minimal = slots.map((s) => ({ start: s.start, end: s.end }));
  const ranked = await rerankSlotsLLM(minimal, { timeZone: link.timeZone, durationMin: link.durationMin });
  // Reorder full slot objects to match ranked order
  const used = new Set<number>();
  const reorder: typeof slots = [];
  for (const r of ranked) {
    const idx = minimal.findIndex((m, i) => !used.has(i) && m.start === r.start && m.end === r.end);
    if (idx >= 0) {
      used.add(idx);
      reorder.push(slots[idx]);
    }
  }
  // Append any remaining
  for (let i = 0; i < slots.length; i++) if (!used.has(i)) reorder.push(slots[i]);
  slots = reorder;
  return NextResponse.json({ slots, meta: { timeMin, timeMax, reranked: true } });
}


