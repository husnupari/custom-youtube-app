import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const playlists = await prisma.approvedPlaylist.findMany({
    orderBy: { approvedAt: "desc" },
  });
  return NextResponse.json(playlists);
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { youtubePlaylistId, title, description, thumbnailUrl, channelTitle } = body;

  if (!youtubePlaylistId || !title || !thumbnailUrl || !channelTitle) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  try {
    const playlist = await prisma.approvedPlaylist.upsert({
      where: { youtubePlaylistId },
      update: {
        title,
        description,
        thumbnailUrl,
        channelTitle,
        revokedAt: null,
        approvedAt: new Date(),
      },
      create: {
        youtubePlaylistId,
        title,
        description,
        thumbnailUrl,
        channelTitle,
      },
    });
    return NextResponse.json(playlist, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to approve playlist";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
