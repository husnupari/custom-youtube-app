import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Security: the server looks up the videoId in the allowlist before returning anything.
// If the video is not approved (or has been revoked), we return 404.
// The client never supplies the YouTube ID directly to the player — it gets it from this response.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ videoId: string }> }
) {
  const { videoId } = await params;

  const video = await prisma.approvedVideo.findUnique({
    where: { youtubeVideoId: videoId },
    select: {
      youtubeVideoId: true,
      title: true,
      description: true,
      thumbnailUrl: true,
      channelTitle: true,
      duration: true,
      revokedAt: true,
    },
  });

  if (!video || video.revokedAt !== null) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(video);
}
