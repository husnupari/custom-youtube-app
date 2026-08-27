import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Security: verify the playlist is approved before returning any data.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ playlistId: string }> }
) {
  const { playlistId } = await params;

  const playlist = await prisma.approvedPlaylist.findUnique({
    where: { youtubePlaylistId: playlistId },
    select: {
      youtubePlaylistId: true,
      title: true,
      description: true,
      thumbnailUrl: true,
      channelTitle: true,
      revokedAt: true,
    },
  });

  if (!playlist || playlist.revokedAt !== null) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(playlist);
}
