// Security: This page enforces the server-side authorization policy before rendering.
//
// A video is authorized if:
//   (a) it is an explicitly approved video in the DB (revokedAt IS NULL), OR
//   (b) the ?from=<playlistId> param points to an approved playlist AND
//       the video is currently a member of that playlist on YouTube.
//
// If neither condition is met, notFound() is called — no player is rendered,
// no YouTube ID is exposed in the response, and no embed URL is produced.

import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isVideoInPlaylist } from "@/lib/youtube";
import Link from "next/link";

interface PageProps {
  params: Promise<{ videoId: string }>;
  searchParams: Promise<{ from?: string }>;
}

export default async function WatchPage({ params, searchParams }: PageProps) {
  const { videoId } = await params;
  const { from: fromPlaylistId } = await searchParams;

  // --- Authorization check ---
  let title = "";
  let channelTitle = "";
  let description: string | null = null;
  let authorized = false;

  // Path A: explicitly approved video
  const video = await prisma.approvedVideo.findUnique({
    where: { youtubeVideoId: videoId },
  });

  if (video && video.revokedAt === null) {
    authorized = true;
    title = video.title;
    channelTitle = video.channelTitle;
    description = video.description;
  }

  // Path B: video belongs to an approved playlist
  if (!authorized && fromPlaylistId) {
    const playlist = await prisma.approvedPlaylist.findUnique({
      where: { youtubePlaylistId: fromPlaylistId },
    });

    if (playlist && playlist.revokedAt === null) {
      // Live YouTube membership check — prevents playing videos removed from the playlist.
      const isMember = await isVideoInPlaylist(fromPlaylistId, videoId);
      if (isMember) {
        authorized = true;
        // Title/description come from playlist item metadata fetched on the playlist page;
        // we don't have it here but can show a generic label.
        title = "Video from approved playlist";
        channelTitle = playlist.title;
      }
    }
  }

  if (!authorized) {
    notFound();
  }

  // Player configuration: restrict the embed as tightly as YouTube allows.
  // - youtube-nocookie.com: enhanced privacy mode
  // - rel=0: don't show related videos from other channels after playback
  // - modestbranding=1: reduce YouTube logo
  // - iv_load_policy=3: hide video annotations
  // - playsinline=1: play inline on iOS instead of fullscreen
  const embedUrl =
    `https://www.youtube-nocookie.com/embed/${videoId}` +
    `?rel=0&modestbranding=1&iv_load_policy=3&playsinline=1`;

  const backHref = fromPlaylistId ? `/playlist/${fromPlaylistId}` : "/";

  return (
    <div className="min-h-screen bg-gray-950">
      <header className="bg-gray-900 px-4 py-3 flex items-center gap-3">
        <Link
          href={backHref}
          className="text-white flex items-center gap-2 hover:text-purple-300 transition-colors"
        >
          <span className="text-xl">←</span>
          <span className="text-2xl">🎬</span>
          <span className="font-bold text-purple-300">MyTimePass</span>
        </Link>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-2xl">
          <iframe
            src={embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 w-full h-full"
          />
        </div>

        <div className="mt-6 text-white">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-gray-400 mt-1">{channelTitle}</p>
          {description && (
            <p className="text-gray-400 mt-3 text-sm leading-relaxed line-clamp-3">
              {description}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
