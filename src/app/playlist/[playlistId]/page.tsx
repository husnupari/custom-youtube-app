"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

interface PlaylistVideo {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  channelTitle: string;
}

interface PlaylistInfo {
  youtubePlaylistId: string;
  title: string;
  channelTitle: string;
  description?: string;
}

export default function PlaylistPage() {
  const { playlistId } = useParams<{ playlistId: string }>();
  const [info, setInfo] = useState<PlaylistInfo | null>(null);
  const [videos, setVideos] = useState<PlaylistVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        // Both requests go through server-side allowlist checks.
        const [infoRes, itemsRes] = await Promise.all([
          fetch(`/api/child/playlists/${playlistId}`),
          fetch(`/api/child/playlists/${playlistId}/items`),
        ]);

        if (infoRes.status === 404 || itemsRes.status === 404) {
          setError("This playlist is not available.");
          return;
        }
        if (!infoRes.ok || !itemsRes.ok) throw new Error("Load failed");

        setInfo(await infoRes.json());
        const data = await itemsRes.json();
        setVideos(data.items ?? []);
      } catch {
        setError("Could not load playlist. Please try again.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [playlistId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-purple-50 flex justify-center items-center">
        <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-purple-50 flex flex-col items-center justify-center gap-4">
        <span className="text-5xl">🔒</span>
        <p className="text-xl text-gray-600">{error}</p>
        <Link href="/" className="text-purple-600 hover:underline">
          ← Back to catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-purple-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 hover:text-purple-700 transition-colors">
            <span>←</span>
            <span className="text-2xl">🎬</span>
            <span className="font-bold text-purple-700">MyTimePass</span>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {info && (
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">{info.title}</h1>
            <p className="text-gray-500 mt-1">{info.channelTitle}</p>
          </div>
        )}

        {videos.length === 0 ? (
          <div className="text-center py-16">
            <span className="text-5xl">📭</span>
            <p className="mt-4 text-lg text-gray-500">No videos in this playlist.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {videos.map((v) => (
              // Videos in approved playlists are authorized by the server (playlist membership check).
              // The watch page only allows explicitly approved videos — for playlist videos
              // we route through a playlist-scoped player to enforce playlist authorization.
              <Link
                key={v.videoId}
                href={`/watch/${v.videoId}?from=${playlistId}`}
                className="group bg-white rounded-2xl overflow-hidden shadow hover:shadow-lg transition-all hover:-translate-y-1"
              >
                <div className="relative aspect-video bg-gray-100">
                  {v.thumbnailUrl && (
                    <Image
                      src={v.thumbnailUrl}
                      alt={v.title}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    />
                  )}
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-white text-4xl">▶</span>
                  </div>
                </div>
                <div className="p-3">
                  <p className="font-semibold text-sm text-gray-900 line-clamp-2 leading-tight">
                    {v.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-1 truncate">{v.channelTitle}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
