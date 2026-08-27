import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// List all currently approved (not revoked) videos.
// Also supports ?q= for catalog search — searches only the approved catalog.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();

  const videos = await prisma.approvedVideo.findMany({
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
      youtubeVideoId: true,
      title: true,
      thumbnailUrl: true,
      channelTitle: true,
      duration: true,
      approvedAt: true,
    },
  });

  return NextResponse.json(videos);
}
