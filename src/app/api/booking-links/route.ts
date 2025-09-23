import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { prisma } from "@/lib/prisma";

function randomSlug(base?: string) {
  const rand = Math.random().toString(36).slice(2, 8);
  if (!base) return rand;
  return `${base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${rand}`;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id?: string }).id as string;
  const links = await prisma.bookingLink.findMany({
    where: { organizerUserId: userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, slug: true, title: true, durationMin: true, timeZone: true, createdAt: true },
  });
  return NextResponse.json({ links });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id?: string }).id as string;
  const body = (await req.json().catch(() => ({}))) as {
    title?: string;
    durationMin?: number;
    timeZone?: string;
    workingHours?: { days?: number[]; start?: string; end?: string };
    bufferMin?: number;
    minLeadMin?: number;
    days?: number;
  };
  const durationMin = body.durationMin ?? 30;
  const timeZone = body.timeZone ?? (process.env.TIMEZONE || "UTC");
  const slug = randomSlug(body.title || "meet");
  const link = await prisma.bookingLink.create({
    data: {
      organizerUserId: userId,
      slug,
      title: body.title,
      durationMin,
      timeZone,
      workingHours: body.workingHours as { days?: number[]; start?: string; end?: string } | undefined,
      bufferMin: body.bufferMin ?? 15,
      minLeadMin: body.minLeadMin ?? 60,
      days: body.days ?? 10,
    },
  });
  return NextResponse.json({ link });
}


