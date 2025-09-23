import { NextResponse } from "next/server";
import { authOptions } from "@/lib/authOptions";
import { getServerSession } from "next-auth";
import { getAuthorizedCalendarClient } from "@/lib/google";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const {
    timeMin,
    timeMax,
    calendarId = "primary",
    timeZone,
  }: { timeMin?: string; timeMax?: string; calendarId?: string; timeZone?: string } = body;

  if (!timeMin || !timeMax) {
    return NextResponse.json({ error: "timeMin and timeMax are required ISO strings" }, { status: 400 });
  }

  const calendar = await getAuthorizedCalendarClient((session.user as { id?: string }).id as string);
  const fb = await calendar.freebusy.query({
    requestBody: {
      timeMin,
      timeMax,
      timeZone,
      items: [{ id: calendarId }],
    },
  });
  return NextResponse.json(fb.data);
}


