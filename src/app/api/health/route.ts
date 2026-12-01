import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "german-with-sana",
    thirdPartyApiKeysRequired: 0,
    runtime: "vercel-nextjs-first-party",
    timestamp: new Date().toISOString(),
  });
}
