import { NextResponse } from "next/server";
import { authOptions } from "@/lib/authOptions";
import { getServerSession } from "next-auth";
import { generateAuthUrl } from "@/lib/google";
import { signState } from "@/lib/state";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const state = signState({ userId: (session.user as { id?: string }).id, ts: Date.now() });
  const url = generateAuthUrl(state);
  return NextResponse.redirect(url);
}


