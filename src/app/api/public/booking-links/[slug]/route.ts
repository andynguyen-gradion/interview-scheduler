import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, ctx: Params) {
  const { slug } = await ctx.params;
  const link = await prisma.bookingLink.findUnique({
    where: { slug },
    select: {
      slug: true,
      title: true,
      durationMin: true,
      timeZone: true,
      workingHours: true,
      bufferMin: true,
      minLeadMin: true,
      days: true,
    },
  });
  if (!link) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ link });
}


