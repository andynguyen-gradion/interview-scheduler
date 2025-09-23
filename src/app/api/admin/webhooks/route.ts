import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id?: string }).id as string;
  const me = await prisma.user.findUnique({ where: { id: userId } });
  if (!me || me.role !== "recruiter") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const events = await prisma.webhookEvent.findMany({ orderBy: { receivedAt: "desc" }, take: 50 });
  return NextResponse.json({ events });
}


