import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPlaylistItems } from "@/lib/youtube";

// Security policy for playlist videos:
// A video is authorized to play if:
//   (a) it is an explicitly approved video in the DB, OR
//   (b) the parent playlist is currently approved AND the video is currently
//       a member of that playlist according to YouTube's live data.
//
// We fetch live playlist membership from YouTube so that videos removed from
// a playlist by the channel owner are not playable, even if the playlist is
// still approved. This requires a YouTube API call per playlist view.
//
// The client never constructs the playable video list — it always comes from
// this server endpoint which enforces the authorization rules.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ playlistId: string }> }
) {
  const { playlistId } = await params;

  // 1. Verify the playlist itself is approved and not revoked.
  const playlist = await prisma.approvedPlaylist.findUnique({
    where: { youtubePlaylistId: playlistId },
  });

  if (!playlist || playlist.revokedAt !== null) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // 2. Fetch current members from YouTube (live — so membership changes are reflected).
  try {
    const items = await getPlaylistItems(playlistId);
    return NextResponse.json({ playlistId, items });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load playlist";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
