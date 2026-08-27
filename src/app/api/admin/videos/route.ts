import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET — list all approved videos (including revoked, for admin view)
export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const videos = await prisma.approvedVideo.findMany({
    orderBy: { approvedAt: "desc" },
  });
  return NextResponse.json(videos);
}

// POST — approve a video
export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { youtubeVideoId, title, description, thumbnailUrl, channelTitle, duration } = body;

  if (!youtubeVideoId || !title || !thumbnailUrl || !channelTitle) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  try {
    const video = await prisma.approvedVideo.upsert({
      where: { youtubeVideoId },
      update: {
        title,
        description,
        thumbnailUrl,
        channelTitle,
        duration,
        revokedAt: null, // Re-approve if previously revoked
        approvedAt: new Date(),
      },
      create: {
        youtubeVideoId,
        title,
        description,
        thumbnailUrl,
        channelTitle,
        duration,
      },
    });
    return NextResponse.json(video, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to approve video";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
