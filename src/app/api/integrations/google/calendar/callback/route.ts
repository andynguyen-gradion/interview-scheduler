import { NextResponse } from "next/server";
import { verifyState } from "@/lib/state";
import { getOAuthClient, storeTokensForUser } from "@/lib/google";
import { google } from "googleapis";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  if (!code || !state) return NextResponse.redirect("/settings/integrations?error=missing_params");

  const parsed = verifyState(state);
  if (!parsed || typeof parsed.userId !== "string") {
    return NextResponse.redirect("/settings/integrations?error=invalid_state");
  }
  const userId = parsed.userId as string;

  const oauth2Client = getOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);

  // Determine the connected account email via tokeninfo or people API
  const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
  oauth2Client.setCredentials(tokens);
  const me = await oauth2.userinfo.get();
  const accountEmail = me.data.email || "unknown@unknown";

  await storeTokensForUser(userId, tokens, accountEmail);

  return NextResponse.redirect("/settings/integrations?connected=google");
}


