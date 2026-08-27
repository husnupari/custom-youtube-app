"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

interface SearchVideo {
  videoId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  channelTitle: string;
  duration?: string;
}

interface SearchPlaylist {
  playlistId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  channelTitle: string;
}

interface ApprovedVideo {
  id: string;
  youtubeVideoId: string;
  title: string;
  thumbnailUrl: string;
  channelTitle: string;
  revokedAt: string | null;
  approvedAt: string;
}

interface ApprovedPlaylist {
  id: string;
  youtubePlaylistId: string;
  title: string;
  thumbnailUrl: string;
  channelTitle: string;
  revokedAt: string | null;
  approvedAt: string;
}

type Tab = "search" | "approved";

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("approved");

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchVideos, setSearchVideos] = useState<SearchVideo[]>([]);
  const [searchPlaylists, setSearchPlaylists] = useState<SearchPlaylist[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  // Approved state
  const [approvedVideos, setApprovedVideos] = useState<ApprovedVideo[]>([]);
  const [approvedPlaylists, setApprovedPlaylists] = useState<ApprovedPlaylist[]>([]);
  const [loadingApproved, setLoadingApproved] = useState(true);

  // Track which IDs are approved for quick lookup in search results
  const [approvedVideoIds, setApprovedVideoIds] = useState<Set<string>>(new Set());
  const [approvedPlaylistIds, setApprovedPlaylistIds] = useState<Set<string>>(new Set());

  // Preview modal
  const [previewVideo, setPreviewVideo] = useState<SearchVideo | null>(null);

  const loadApproved = useCallback(async () => {
    setLoadingApproved(true);
    try {
      const [vRes, pRes] = await Promise.all([
        fetch("/api/admin/videos"),
        fetch("/api/admin/playlists"),
      ]);
      if (!vRes.ok || !pRes.ok) throw new Error("Load failed");
      const videos: ApprovedVideo[] = await vRes.json();
      const playlists: ApprovedPlaylist[] = await pRes.json();
      setApprovedVideos(videos);
      setApprovedPlaylists(playlists);
      setApprovedVideoIds(
        new Set(videos.filter((v) => !v.revokedAt).map((v) => v.youtubeVideoId))
      );
      setApprovedPlaylistIds(
        new Set(playlists.filter((p) => !p.revokedAt).map((p) => p.youtubePlaylistId))
      );
    } finally {
      setLoadingApproved(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadApproved();
  }, [loadApproved]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchError("");
    setSearchVideos([]);
    setSearchPlaylists([]);
    try {
      const res = await fetch(`/api/admin/search?q=${encodeURIComponent(searchQuery)}`);
      if (res.status === 401) { router.push("/admin/login"); return; }
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Search failed");
      }
      const data = await res.json();
      setSearchVideos(data.videos ?? []);
      setSearchPlaylists(data.playlists ?? []);
    } catch (err: unknown) {
      setSearchError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  };

  const approveVideo = async (v: SearchVideo) => {
    const res = await fetch("/api/admin/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        youtubeVideoId: v.videoId,
        title: v.title,
        description: v.description,
        thumbnailUrl: v.thumbnailUrl,
        channelTitle: v.channelTitle,
        duration: v.duration,
      }),
    });
    if (res.ok) await loadApproved();
  };

  const approvePlaylist = async (p: SearchPlaylist) => {
    const res = await fetch("/api/admin/playlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        youtubePlaylistId: p.playlistId,
        title: p.title,
        description: p.description,
        thumbnailUrl: p.thumbnailUrl,
        channelTitle: p.channelTitle,
      }),
    });
    if (res.ok) await loadApproved();
  };

  const revokeVideo = async (youtubeVideoId: string) => {
    await fetch("/api/admin/videos/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ youtubeVideoId }),
    });
    await loadApproved();
  };

  const revokePlaylist = async (youtubePlaylistId: string) => {
    await fetch("/api/admin/playlists/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ youtubePlaylistId }),
    });
    await loadApproved();
  };

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  };

  const activeVideos = approvedVideos.filter((v) => !v.revokedAt);
  const revokedVideos = approvedVideos.filter((v) => v.revokedAt);
  const activePlaylists = approvedPlaylists.filter((p) => !p.revokedAt);
  const revokedPlaylists = approvedPlaylists.filter((p) => p.revokedAt);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔐</span>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Parent Control Panel</h1>
              <p className="text-xs text-gray-500">MyTimePass Admin</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <a href="/" target="_blank" className="text-sm text-purple-600 hover:underline">
              View Child Catalog ↗
            </a>
            <button
              onClick={logout}
              className="text-sm text-gray-500 hover:text-red-600 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-4 flex gap-1 pb-0">
          <button
            onClick={() => setTab("search")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === "search"
                ? "border-purple-600 text-purple-700"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Search YouTube
          </button>
          <button
            onClick={() => setTab("approved")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === "approved"
                ? "border-purple-600 text-purple-700"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Approved Content
            {(activeVideos.length + activePlaylists.length) > 0 && (
              <span className="ml-2 bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full">
                {activeVideos.length + activePlaylists.length}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* SEARCH TAB */}
        {tab === "search" && (
          <div>
            <form onSubmit={handleSearch} className="flex gap-3 mb-6">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search YouTube for videos or playlists to approve..."
                className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                type="submit"
                disabled={searching || !searchQuery.trim()}
                className="bg-purple-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-purple-700 transition-colors disabled:opacity-50"
              >
                {searching ? "Searching..." : "Search"}
              </button>
            </form>

            {searchError && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                {searchError}
              </div>
            )}

            {searching && (
              <div className="flex justify-center py-16">
                <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
              </div>
            )}

            {!searching && searchPlaylists.length > 0 && (
              <section className="mb-8">
                <h2 className="text-lg font-semibold text-gray-800 mb-3">Playlists</h2>
                <div className="space-y-3">
                  {searchPlaylists.map((pl) => {
                    const isApproved = approvedPlaylistIds.has(pl.playlistId);
                    return (
                      <div
                        key={pl.playlistId}
                        className="flex gap-4 items-center bg-white rounded-xl border border-gray-200 p-4"
                      >
                        <div className="relative w-28 aspect-video flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                          {pl.thumbnailUrl && (
                            <Image src={pl.thumbnailUrl} alt={pl.title} fill className="object-cover" sizes="112px" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{pl.title}</p>
                          <p className="text-sm text-gray-500">{pl.channelTitle}</p>
                          <p className="text-xs text-gray-400 mt-1 line-clamp-1">{pl.description}</p>
                        </div>
                        <button
                          onClick={() => approvePlaylist(pl)}
                          disabled={isApproved}
                          className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                            isApproved
                              ? "bg-green-100 text-green-700 cursor-default"
                              : "bg-purple-600 text-white hover:bg-purple-700"
                          }`}
                        >
                          {isApproved ? "✓ Approved" : "Approve"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {!searching && searchVideos.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-gray-800 mb-3">Videos</h2>
                <div className="space-y-3">
                  {searchVideos.map((v) => {
                    const isApproved = approvedVideoIds.has(v.videoId);
                    return (
                      <div
                        key={v.videoId}
                        className="flex gap-4 items-center bg-white rounded-xl border border-gray-200 p-4"
                      >
                        {/* Clickable thumbnail opens preview */}
                        <button
                          onClick={() => setPreviewVideo(v)}
                          className="relative w-28 aspect-video flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 group"
                        >
                          {v.thumbnailUrl && (
                            <Image src={v.thumbnailUrl} alt={v.title} fill className="object-cover" sizes="112px" />
                          )}
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="text-white text-2xl">▶</span>
                          </div>
                          {v.duration && (
                            <div className="absolute bottom-1 right-1 bg-black/70 text-white text-xs px-1 rounded font-mono">
                              {v.duration}
                            </div>
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{v.title}</p>
                          <p className="text-sm text-gray-500">{v.channelTitle}</p>
                          <p className="text-xs text-gray-400 mt-1 line-clamp-1">{v.description}</p>
                        </div>
                        <div className="flex-shrink-0 flex gap-2">
                          <button
                            onClick={() => setPreviewVideo(v)}
                            className="px-3 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                          >
                            Preview
                          </button>
                          <button
                            onClick={() => approveVideo(v)}
                            disabled={isApproved}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                              isApproved
                                ? "bg-green-100 text-green-700 cursor-default"
                                : "bg-purple-600 text-white hover:bg-purple-700"
                            }`}
                          >
                            {isApproved ? "✓ Approved" : "Approve"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {!searching && searchQuery && searchVideos.length === 0 && searchPlaylists.length === 0 && !searchError && (
              <div className="text-center py-16 text-gray-400">
                <span className="text-4xl">🔍</span>
                <p className="mt-2">No results found. Try a different search term.</p>
              </div>
            )}

            {!searching && !searchQuery && (
              <div className="text-center py-16 text-gray-400">
                <span className="text-4xl">🎬</span>
                <p className="mt-2 text-lg">Search YouTube to find content to approve.</p>
                <p className="text-sm mt-1">Only approved content will be visible to children.</p>
              </div>
            )}
          </div>
        )}

        {/* APPROVED TAB */}
        {tab === "approved" && (
          <div>
            {loadingApproved ? (
              <div className="flex justify-center py-16">
                <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
              </div>
            ) : (
              <>
                {activePlaylists.length === 0 && activeVideos.length === 0 && (
                  <div className="text-center py-16 text-gray-400">
                    <span className="text-4xl">📋</span>
                    <p className="mt-2 text-lg">No content approved yet.</p>
                    <button
                      onClick={() => setTab("search")}
                      className="mt-4 bg-purple-600 text-white px-6 py-2 rounded-full hover:bg-purple-700 text-sm"
                    >
                      Search YouTube to add content
                    </button>
                  </div>
                )}

                {activePlaylists.length > 0 && (
                  <section className="mb-8">
                    <h2 className="text-lg font-semibold text-gray-800 mb-3">
                      Active Playlists ({activePlaylists.length})
                    </h2>
                    <ApprovedList
                      items={activePlaylists.map((p) => ({
                        id: p.youtubePlaylistId,
                        title: p.title,
                        channelTitle: p.channelTitle,
                        thumbnailUrl: p.thumbnailUrl,
                        approvedAt: p.approvedAt,
                        badge: "Playlist",
                      }))}
                      onRevoke={(id) => revokePlaylist(id)}
                    />
                  </section>
                )}

                {activeVideos.length > 0 && (
                  <section className="mb-8">
                    <h2 className="text-lg font-semibold text-gray-800 mb-3">
                      Active Videos ({activeVideos.length})
                    </h2>
                    <ApprovedList
                      items={activeVideos.map((v) => ({
                        id: v.youtubeVideoId,
                        title: v.title,
                        channelTitle: v.channelTitle,
                        thumbnailUrl: v.thumbnailUrl,
                        approvedAt: v.approvedAt,
                      }))}
                      onRevoke={(id) => revokeVideo(id)}
                    />
                  </section>
                )}

                {(revokedVideos.length > 0 || revokedPlaylists.length > 0) && (
                  <details className="mt-6">
                    <summary className="cursor-pointer text-sm text-gray-400 hover:text-gray-600 font-medium select-none">
                      Revoked content ({revokedVideos.length + revokedPlaylists.length})
                    </summary>
                    <div className="mt-3 space-y-2 opacity-60">
                      {[...revokedPlaylists, ...revokedVideos].map((item) => {
                        const id = "youtubePlaylistId" in item ? item.youtubePlaylistId : item.youtubeVideoId;
                        return (
                          <div key={id} className="flex gap-3 items-center bg-white rounded-xl border border-gray-200 p-3">
                            <div className="relative w-20 aspect-video flex-shrink-0 rounded overflow-hidden bg-gray-100">
                              {item.thumbnailUrl && (
                                <Image src={item.thumbnailUrl} alt={item.title} fill className="object-cover grayscale" sizes="80px" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-700 truncate text-sm">{item.title}</p>
                              <p className="text-xs text-gray-400">{item.channelTitle} · Revoked</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </details>
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* Preview modal — admin only, not subject to the child allowlist */}
      {previewVideo && (
        <VideoPreviewModal
          video={previewVideo}
          isApproved={approvedVideoIds.has(previewVideo.videoId)}
          onApprove={() => { approveVideo(previewVideo); setPreviewVideo(null); }}
          onClose={() => setPreviewVideo(null)}
        />
      )}
    </div>
  );
}

function VideoPreviewModal({
  video,
  isApproved,
  onApprove,
  onClose,
}: {
  video: SearchVideo;
  isApproved: boolean;
  onApprove: () => void;
  onClose: () => void;
}) {
  const overlayRef = useRef<HTMLDivElement>(null);

  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="bg-gray-900 rounded-2xl overflow-hidden w-full max-w-3xl shadow-2xl">
        {/* Player */}
        <div className="relative w-full aspect-video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0&modestbranding=1`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 w-full h-full"
          />
        </div>

        {/* Info + actions */}
        <div className="p-4 flex items-start gap-4">
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-white truncate">{video.title}</p>
            <p className="text-sm text-gray-400">{video.channelTitle}</p>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-gray-700 text-gray-200 hover:bg-gray-600 transition-colors"
            >
              Close
            </button>
            <button
              onClick={onApprove}
              disabled={isApproved}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isApproved
                  ? "bg-green-700 text-green-200 cursor-default"
                  : "bg-purple-600 text-white hover:bg-purple-500"
              }`}
            >
              {isApproved ? "✓ Approved" : "Approve"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ApprovedList({
  items,
  onRevoke,
}: {
  items: {
    id: string;
    title: string;
    channelTitle: string;
    thumbnailUrl: string;
    approvedAt: string;
    badge?: string;
  }[];
  onRevoke: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex gap-4 items-center bg-white rounded-xl border border-gray-200 p-4"
        >
          <div className="relative w-28 aspect-video flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
            {item.thumbnailUrl && (
              <Image src={item.thumbnailUrl} alt={item.title} fill className="object-cover" sizes="112px" />
            )}
            {item.badge && (
              <div className="absolute top-1 right-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded-full">
                {item.badge}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 truncate">{item.title}</p>
            <p className="text-sm text-gray-500">{item.channelTitle}</p>
            <p className="text-xs text-gray-400 mt-1">
              Approved {new Date(item.approvedAt).toLocaleDateString()}
            </p>
          </div>
          <button
            onClick={() => onRevoke(item.id)}
            className="flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
          >
            Revoke
          </button>
        </div>
      ))}
    </div>
  );
}
