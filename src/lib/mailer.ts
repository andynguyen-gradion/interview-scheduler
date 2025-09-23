import { Resend } from "resend";

export const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendEmail(params: {
  to: string[];
  subject: string;
  html: string;
  ics?: { filename: string; content: string };
}) {
  const from = process.env.RESEND_FROM || "no-reply@example.com";
  const attachments = params.ics
    ? [
        {
          filename: params.ics.filename,
          content: params.ics.content,
          contentType: "text/calendar; charset=UTF-8; method=REQUEST",
        },
      ]
    : undefined;

  return resend.emails.send({
    from,
    to: params.to,
    subject: params.subject,
    html: params.html,
    attachments,
  });
}


