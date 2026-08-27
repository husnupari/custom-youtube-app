"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";

interface Video {
  youtubeVideoId: string;
  title: string;
  thumbnailUrl: string;
  channelTitle: string;
  duration?: string;
}

interface Playlist {
  youtubePlaylistId: string;
  title: string;
  thumbnailUrl: string;
  channelTitle: string;
}

export default function CatalogPage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (q: string) => {
    setLoading(true);
    setError("");
    try {
      const qs = q ? `?q=${encodeURIComponent(q)}` : "";
      const [vRes, pRes] = await Promise.all([
        fetch(`/api/child/videos${qs}`),
        fetch(`/api/child/playlists${qs}`),
      ]);
      if (!vRes.ok || !pRes.ok) throw new Error("Failed to load catalog");
      setVideos(await vRes.json());
      setPlaylists(await pRes.json());
    } catch {
      setError("Could not load videos. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load("");
  }, [load]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load(query);
  };

  const isEmpty = !loading && videos.length === 0 && playlists.length === 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-purple-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-3xl">🎬</span>
            <h1 className="text-2xl font-bold text-purple-700">MyTimePass</h1>
          </div>
          <form onSubmit={handleSearch} className="flex-1 flex gap-2 max-w-lg">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search approved videos..."
              className="flex-1 rounded-full border-2 border-purple-200 px-4 py-2 text-sm focus:outline-none focus:border-purple-500"
            />
            <button
              type="submit"
              className="bg-purple-600 text-white rounded-full px-5 py-2 text-sm font-medium hover:bg-purple-700 transition-colors"
            >
              Search
            </button>
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(""); load(""); }}
                className="text-gray-500 hover:text-gray-700 text-sm px-2"
              >
                Clear
              </button>
            )}
          </form>
          <Link href="/admin" className="text-xs text-gray-400 hover:text-gray-600 ml-auto flex-shrink-0">
            Parent Login
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {loading && (
          <div className="flex justify-center items-center py-24">
            <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
          </div>
        )}

        {error && (
          <div className="text-center py-16">
            <p className="text-red-500 text-lg">{error}</p>
            <button
              onClick={() => load(query)}
              className="mt-4 bg-purple-600 text-white px-6 py-2 rounded-full hover:bg-purple-700"
            >
              Try again
            </button>
          </div>
        )}

        {isEmpty && !error && (
          <div className="text-center py-24">
            <span className="text-6xl">🎈</span>
            <p className="mt-4 text-xl text-gray-500">
              {query ? "No approved videos match your search." : "No videos approved yet. Ask a parent!"}
            </p>
          </div>
        )}

        {playlists.length > 0 && (
          <section className="mb-10">
            <h2 className="text-xl font-bold text-gray-800 mb-4">📚 Playlists</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {playlists.map((pl) => (
                <Link
                  key={pl.youtubePlaylistId}
                  href={`/playlist/${pl.youtubePlaylistId}`}
                  className="group bg-white rounded-2xl overflow-hidden shadow hover:shadow-lg transition-all hover:-translate-y-1"
                >
                  <div className="relative aspect-video bg-gray-100">
                    {pl.thumbnailUrl && (
                      <Image
                        src={pl.thumbnailUrl}
                        alt={pl.title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white text-3xl">▶</span>
                    </div>
                    <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
                      Playlist
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="font-semibold text-sm text-gray-900 line-clamp-2 leading-tight">
                      {pl.title}
                    </p>
                    <p className="text-xs text-gray-500 mt-1 truncate">{pl.channelTitle}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {videos.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-gray-800 mb-4">🎥 Videos</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {videos.map((v) => (
                <Link
                  key={v.youtubeVideoId}
                  href={`/watch/${v.youtubeVideoId}`}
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
                    {v.duration && (
                      <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-1.5 py-0.5 rounded font-mono">
                        {v.duration}
                      </div>
                    )}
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
          </section>
        )}
      </main>
    </div>
  );
}
