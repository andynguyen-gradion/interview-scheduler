import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth || auth !== `Bearer ${process.env.ATS_WEBHOOK_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const payload = await req.json().catch(() => ({}));
  await prisma.webhookEvent.create({ data: { source: "greenhouse", eventType: payload.action || null, payload } });
  return NextResponse.json({ ok: true });
}


