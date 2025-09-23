import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthorizedCalendarClient } from "@/lib/google";

type Params = { params: Promise<{ token: string }> };

export async function GET(_req: Request, ctx: Params) {
  const { token } = await ctx.params;
  const interview = await prisma.interview.findFirst({ where: { rescheduleToken: token }, include: { bookingLink: true } });
  if (!interview) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ interview: { id: interview.id, startAt: interview.startAt, slug: interview.bookingLink?.slug } });
}

export async function POST(_req: Request, ctx: Params) {
  const { token } = await ctx.params;
  const interview = await prisma.interview.findFirst({ where: { rescheduleToken: token }, include: { bookingLink: true } });
  if (!interview) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Cancel existing provider event
  if (interview.provider === "google" && interview.providerEventId) {
    const cal = await getAuthorizedCalendarClient(interview.organizerUserId);
    try {
      await cal.events.delete({ calendarId: "primary", eventId: interview.providerEventId, sendUpdates: "all" });
    } catch {}
  }

  await prisma.interview.update({ where: { id: interview.id }, data: { status: "cancelled", rescheduleCount: { increment: 1 } } });
  return NextResponse.json({ ok: true, slug: interview.bookingLink?.slug });
}


