import { NextResponse } from "next/server";

import { getAdminSession, clearSession } from "@/lib/adminSession";

export async function GET() {
  try {
    return NextResponse.json({ authenticated: await getAdminSession() });
  } catch (error) {
    console.error("Session check error:", error);
    return NextResponse.json({ authenticated: false });
  }
}

export async function DELETE() {
  try {
    await clearSession();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
