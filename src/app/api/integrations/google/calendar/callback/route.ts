import { NextResponse } from "next/server";
import { verifyState } from "@/lib/state";
import { getOAuthClient, storeTokensForUser } from "@/lib/google";
import { google } from "googleapis";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const origin = new URL(req.url).origin;
  if (!code || !state) return NextResponse.redirect(`${origin}/settings/integrations?error=missing_params`);

  const parsed = verifyState(state);
  if (!parsed || typeof parsed.userId !== "string") {
    return NextResponse.redirect(`${origin}/settings/integrations?error=invalid_state`);
  }
  const userId = parsed.userId as string;

  const oauth2Client = getOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  // Determine the connected account email via Calendar API (requires only calendar scopes)
  const calendar = google.calendar({ version: "v3", auth: oauth2Client });
  let accountEmail = "unknown@unknown";
  try {
    const primary = await calendar.calendarList.get({ calendarId: "primary" });
    accountEmail = (primary.data.id as string) || accountEmail;
  } catch {}

  const safeTokens = {
    refresh_token: tokens.refresh_token || undefined,
    access_token: tokens.access_token || undefined,
    expiry_date: typeof tokens.expiry_date === "number" ? tokens.expiry_date : undefined,
    scope: tokens.scope,
  };
  await storeTokensForUser(userId, safeTokens, accountEmail);

  return NextResponse.redirect(`${origin}/settings/integrations?connected=google`);
}


