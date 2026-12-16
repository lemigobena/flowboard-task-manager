import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Forbidden: only the workspace Admin can delete ratings." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const existing = await prisma.userRating.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Rating not found." }, { status: 404 });
  }

  await prisma.userRating.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
