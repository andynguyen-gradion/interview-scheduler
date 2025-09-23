import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const due = await prisma.reminder.findMany({
    where: { status: "pending", sendAt: { lte: now } },
    include: { interview: true },
    take: 50,
  });
  let sent = 0;
  for (const r of due) {
    try {
      const i = r.interview;
      const organizer = await prisma.user.findUnique({ where: { id: i.organizerUserId } });
      const rescheduleUrl = `${process.env.APP_URL}/r/${i.rescheduleToken}`;
      await sendEmail({
        to: [i.candidateEmail, ...(organizer?.email ? [organizer.email] : [])],
        subject: `Reminder: Interview at ${new Date(i.startAt).toLocaleString()}`,
        html: `<p>Your interview is coming up at ${new Date(i.startAt).toLocaleString()}.</p><p>Need to reschedule? <a href="${rescheduleUrl}">Click here</a>.</p>`,
      });
      await prisma.reminder.update({ where: { id: r.id }, data: { status: "sent", sentAt: new Date() } });
      sent++;
    } catch (e) {
      // keep pending; will retry next run
    }
  }
  return NextResponse.json({ processed: due.length, sent });
}


