import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthorizedCalendarClient } from "@/lib/google";
import { buildICS } from "@/lib/ics";
import { sendEmail } from "@/lib/mailer";
import { writeAudit, writeError } from "@/lib/audit";

type Params = { params: Promise<{ slug: string }> };

export async function POST(req: Request, ctx: Params) {
  const { slug } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as {
    candidateName?: string;
    candidateEmail?: string;
    start?: string; // ISO
    end?: string;   // ISO
  };
  if (!body.candidateName || !body.candidateEmail || !body.start || !body.end) {
    return NextResponse.json({ error: "candidateName, candidateEmail, start, end required" }, { status: 400 });
  }

  const link = await prisma.bookingLink.findUnique({ where: { slug } });
  if (!link) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const startAt = new Date(body.start);
  const endAt = new Date(body.end);

  // Create Google Calendar event using organizer's connection
  const cal = await getAuthorizedCalendarClient(link.organizerUserId);
  // Live conflict check: ensure no busy blocks overlap requested time
  const fb = await cal.freebusy.query({
    requestBody: {
      timeMin: startAt.toISOString(),
      timeMax: endAt.toISOString(),
      items: [{ id: "primary" }],
    },
  });
  const conflicts = (fb.data.calendars?.["primary"]?.busy ?? []) as Array<{ start: string; end: string }>;
  if (conflicts.length > 0) {
    return NextResponse.json({ error: "slot_conflict", message: "Slot no longer available. Please pick another." }, { status: 409 });
  }
  let event;
  try {
    event = await cal.events.insert({
    calendarId: "primary",
    requestBody: {
      summary: link.title || "Interview",
      description: `Interview with ${body.candidateName}`,
      start: { dateTime: startAt.toISOString() },
      end: { dateTime: endAt.toISOString() },
      attendees: [
        { email: body.candidateEmail, displayName: body.candidateName },
      ],
      conferenceData: {
        createRequest: { requestId: `req-${Date.now()}` },
      },
    },
    conferenceDataVersion: 1,
    sendUpdates: "all",
    });
  } catch (e: unknown) {
    const err = e as Error;
    await writeError({ message: "google_event_insert_failed", stack: err.stack, context: { slug, start: body.start, end: body.end } });
    return NextResponse.json({ error: "provider_error" }, { status: 502 });
  }

  const providerEventId = event.data.id || undefined;
  const meetLink = event.data.hangoutLink || (event.data.conferenceData?.entryPoints?.[0]?.uri as string | undefined);

  // Persist Interview
  const interview = await prisma.interview.create({
    data: {
      organizerUserId: link.organizerUserId,
      bookingLinkId: link.id,
      candidateName: body.candidateName,
      candidateEmail: body.candidateEmail,
      startAt,
      endAt,
      provider: "google",
      providerEventId,
      rescheduleToken: `${Math.random().toString(36).slice(2)}-${Date.now()}`,
    },
  });
  await writeAudit({ action: "interview.booked", entityType: "Interview", entityId: interview.id, metadata: { slug, candidateEmail: body.candidateEmail } });

  // Build ICS and send email to both candidate and organizer (fallback for non-Google)
  const ics = buildICS({
    uid: interview.id,
    title: link.title || "Interview",
    description: meetLink ? `Join: ${meetLink}` : undefined,
    start: startAt,
    end: endAt,
    organizerEmail: (await prisma.user.findUnique({ where: { id: link.organizerUserId } }))?.email || "",
    attendeeEmails: [body.candidateEmail],
    location: meetLink,
    url: meetLink,
  });

  const organizerEmail = (await prisma.user.findUnique({ where: { id: link.organizerUserId } }))?.email;
  const recipients = [body.candidateEmail, ...(organizerEmail ? [organizerEmail] : [])];
  const rescheduleUrl = `${process.env.APP_URL}/r/${interview.rescheduleToken}`;
  await sendEmail({
    to: recipients,
    subject: link.title ? `${link.title} – Confirmed` : "Interview Confirmed",
    html: `<p>Confirmed: ${new Date(startAt).toLocaleString()} – ${new Date(endAt).toLocaleString()}</p>${meetLink ? `<p>Meet link: <a href="${meetLink}">${meetLink}</a></p>` : ""}<p>Need to reschedule? <a href="${rescheduleUrl}">Click here</a>.</p>`,
    ics: { filename: "invite.ics", content: ics },
  });

  // Create reminders T-24h and T-1h
  const t24 = new Date(startAt.getTime() - 24 * 60 * 60 * 1000);
  const t1 = new Date(startAt.getTime() - 60 * 60 * 1000);
  await prisma.reminder.createMany({
    data: [
      { interviewId: interview.id, type: "email", sendAt: t24 },
      { interviewId: interview.id, type: "email", sendAt: t1 },
    ],
  });

  return NextResponse.json({ interviewId: interview.id, providerEventId, meetLink });
}


