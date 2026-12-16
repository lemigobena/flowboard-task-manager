import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Public sign-up is disabled. Please sign in with your assigned team credentials.",
    },
    { status: 403 }
  );
}
