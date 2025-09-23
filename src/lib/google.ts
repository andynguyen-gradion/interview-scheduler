import { google } from "googleapis";
import { prisma } from "./prisma";
import { OAuth2Client } from "google-auth-library";

const CALENDAR_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.readonly",
];

export function getOAuthClient(redirectUri?: string): OAuth2Client {
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID ?? process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET ?? process.env.GOOGLE_CLIENT_SECRET;
  const redirect = redirectUri ?? process.env.GOOGLE_CALENDAR_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirect) {
    throw new Error("Google OAuth environment variables are not set");
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirect);
}

export function generateAuthUrl(state: string) {
  const oauth2Client = getOAuthClient();
  const url = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: CALENDAR_SCOPES,
    state,
  });
  return url;
}

export async function storeTokensForUser(userId: string, tokens: { refresh_token?: string; access_token?: string; expiry_date?: number; scope?: string }, accountEmail: string) {
  const refreshToken = tokens.refresh_token;
  const accessToken = tokens.access_token;
  const expiry = tokens.expiry_date ? new Date(tokens.expiry_date) : null;

  if (!refreshToken) {
    // If Google does not return a refresh token (already granted), keep existing one
    const existing = await prisma.calendarConnection.findFirst({
      where: { userId, provider: "google", accountEmail },
    });
    await prisma.calendarConnection.upsert({
      where: existing ? { id: existing.id } : { id: "__new__" },
      update: {
        accessToken: accessToken ?? existing?.accessToken ?? null,
        accessTokenExpiresAt: expiry ?? existing?.accessTokenExpiresAt ?? null,
        scope: tokens.scope ?? existing?.scope ?? null,
      },
      create: {
        userId,
        provider: "google",
        accountEmail,
        refreshToken: existing?.refreshToken ?? "",
        accessToken: accessToken ?? null,
        accessTokenExpiresAt: expiry ?? null,
        scope: tokens.scope ?? null,
      },
    });
    return;
  }

  await prisma.calendarConnection.upsert({
    where: {
      // composite uniqueness enforced by @@unique; emulate with findFirst then upsert by id
      id: (
        await prisma.calendarConnection.findFirst({ where: { userId, provider: "google", accountEmail } })
      )?.id ?? "__new__",
    },
    update: {
      refreshToken,
      accessToken: accessToken ?? null,
      accessTokenExpiresAt: expiry ?? null,
      scope: tokens.scope ?? null,
    },
    create: {
      userId,
      provider: "google",
      accountEmail,
      refreshToken,
      accessToken: accessToken ?? null,
      accessTokenExpiresAt: expiry ?? null,
      scope: tokens.scope ?? null,
    },
  });
}

export async function getAuthorizedCalendarClient(userId: string) {
  const conn = await prisma.calendarConnection.findFirst({ where: { userId, provider: "google" } });
  if (!conn) throw new Error("No Google Calendar connection found");

  const oauth = getOAuthClient();
  oauth.setCredentials({ refresh_token: conn.refreshToken });
  return google.calendar({ version: "v3", auth: oauth });
}


