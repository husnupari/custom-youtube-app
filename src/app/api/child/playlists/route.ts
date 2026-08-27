import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();

  const playlists = await prisma.approvedPlaylist.findMany({
    where: {
      revokedAt: null,
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { channelTitle: { contains: q } },
              { description: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { approvedAt: "desc" },
    select: {
      youtubePlaylistId: true,
      title: true,
      thumbnailUrl: true,
      channelTitle: true,
      approvedAt: true,
    },
  });

  return NextResponse.json(playlists);
}
