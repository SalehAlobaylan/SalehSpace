import { NextResponse } from "next/server";
import {
  clearClippingsAdminSession,
  issueClippingsAdminSession,
  verifyAdminPasscode,
} from "@/lib/adminAuth";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      passcode?: string;
      secret?: string;
    };
    const provided = body.passcode ?? body.secret;

    if (!verifyAdminPasscode(provided)) {
      return NextResponse.json({ error: "Invalid passcode" }, { status: 401 });
    }

    await issueClippingsAdminSession();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/admin/clippings/auth failed:", err);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}

export async function DELETE() {
  await clearClippingsAdminSession();
  return NextResponse.json({ ok: true });
}
