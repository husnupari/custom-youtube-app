import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { youtubeVideoId } = await req.json();
  if (!youtubeVideoId) {
    return NextResponse.json({ error: "Missing youtubeVideoId" }, { status: 400 });
  }

  const video = await prisma.approvedVideo.findUnique({ where: { youtubeVideoId } });
  if (!video) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.approvedVideo.update({
    where: { youtubeVideoId },
    data: { revokedAt: new Date() },
  });
  return NextResponse.json(updated);
}
