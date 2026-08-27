import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { youtubePlaylistId } = await req.json();
  if (!youtubePlaylistId) {
    return NextResponse.json({ error: "Missing youtubePlaylistId" }, { status: 400 });
  }

  const playlist = await prisma.approvedPlaylist.findUnique({
    where: { youtubePlaylistId },
  });
  if (!playlist) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.approvedPlaylist.update({
    where: { youtubePlaylistId },
    data: { revokedAt: new Date() },
  });
  return NextResponse.json(updated);
}
