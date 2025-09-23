import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id?: string }).id as string;

  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const last7 = await prisma.interview.findMany({
    where: { organizerUserId: userId, createdAt: { gte: since7d } },
    select: { createdAt: true, startAt: true, rescheduleCount: true },
  });

  const times: number[] = last7.map((i) => (i.startAt.getTime() - i.createdAt.getTime()) / (1000 * 60 * 60)).filter((n) => n >= 0);
  times.sort((a, b) => a - b);
  const median = times.length ? times[Math.floor(times.length / 2)] : 0;
  const reschedules = last7.reduce((acc, i) => acc + (i.rescheduleCount || 0), 0);
  const count7d = last7.length;
  const rescheduleRatePct = count7d ? Math.round((reschedules / count7d) * 100) : 0;

  return NextResponse.json({
    stats: {
      medianTimeToScheduleHrs: Math.round(median * 10) / 10,
      rescheduleRatePct,
      count7d,
    },
  });
}


