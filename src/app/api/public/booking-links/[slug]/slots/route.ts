import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthorizedCalendarClient } from "@/lib/google";
import { suggestSlotsFromBusy } from "@/lib/slots";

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
  const slots = suggestSlotsFromBusy(busy as Array<{ start: string; end: string }>, {
    durationMin: link.durationMin,
    timeZone: link.timeZone,
    days: link.days,
    workingHours: (link.workingHours ?? undefined) as { days?: number[]; start?: string; end?: string } | undefined,
    bufferMin: link.bufferMin,
    minLeadMin: link.minLeadMin,
    maxSlots: 30,
    stepMin: 15,
  });
  return NextResponse.json({ slots, meta: { timeMin, timeMax } });
}


