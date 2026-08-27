// All YouTube API calls are server-side only — the API key is never sent to the browser.

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

function apiKey(): string {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key || key === "your_youtube_api_key_here") {
    throw new Error("YOUTUBE_API_KEY is not configured");
  }
  return key;
}

export interface YouTubeVideoSnippet {
  videoId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  channelTitle: string;
  duration?: string;
}

export interface YouTubePlaylistSnippet {
  playlistId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  channelTitle: string;
  itemCount?: number;
}

export async function searchYouTube(
  query: string,
  type: "video" | "playlist" | "all" = "all"
): Promise<{ videos: YouTubeVideoSnippet[]; playlists: YouTubePlaylistSnippet[] }> {
  const searchType = type === "all" ? "video,playlist" : type;
  const url = new URL(`${YOUTUBE_API_BASE}/search`);
  url.searchParams.set("part", "snippet");
  url.searchParams.set("q", query);
  url.searchParams.set("type", searchType);
  url.searchParams.set("maxResults", "20");
  url.searchParams.set("safeSearch", "strict");
  url.searchParams.set("key", apiKey());

  const res = await fetch(url.toString(), { next: { revalidate: 0 } });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`YouTube search failed: ${res.status} ${body}`);
  }
  const data = await res.json();

  const videos: YouTubeVideoSnippet[] = [];
  const playlists: YouTubePlaylistSnippet[] = [];

  for (const item of data.items ?? []) {
    const kind = item.id?.kind;
    const snippet = item.snippet;
    if (kind === "youtube#video") {
      videos.push({
        videoId: item.id.videoId,
        title: snippet.title,
        description: snippet.description,
        thumbnailUrl:
          snippet.thumbnails?.medium?.url ??
          snippet.thumbnails?.default?.url ??
          "",
        channelTitle: snippet.channelTitle,
      });
    } else if (kind === "youtube#playlist") {
      playlists.push({
        playlistId: item.id.playlistId,
        title: snippet.title,
        description: snippet.description,
        thumbnailUrl:
          snippet.thumbnails?.medium?.url ??
          snippet.thumbnails?.default?.url ??
          "",
        channelTitle: snippet.channelTitle,
      });
    }
  }

  // Enrich videos with duration
  if (videos.length > 0) {
    try {
      const enriched = await getVideoDetails(videos.map((v) => v.videoId));
      for (const v of videos) {
        const detail = enriched[v.videoId];
        if (detail) v.duration = detail.duration;
      }
    } catch {
      // Duration enrichment is best-effort
    }
  }

  return { videos, playlists };
}

async function getVideoDetails(
  videoIds: string[]
): Promise<Record<string, { duration: string }>> {
  const url = new URL(`${YOUTUBE_API_BASE}/videos`);
  url.searchParams.set("part", "contentDetails");
  url.searchParams.set("id", videoIds.join(","));
  url.searchParams.set("key", apiKey());

  const res = await fetch(url.toString(), { next: { revalidate: 0 } });
  if (!res.ok) return {};
  const data = await res.json();

  const result: Record<string, { duration: string }> = {};
  for (const item of data.items ?? []) {
    result[item.id] = {
      duration: formatDuration(item.contentDetails?.duration ?? ""),
    };
  }
  return result;
}

// Verifies that videoId is a member of playlistId right now on YouTube.
export async function isVideoInPlaylist(
  playlistId: string,
  videoId: string
): Promise<boolean> {
  let pageToken: string | undefined;
  do {
    const url = new URL(`${YOUTUBE_API_BASE}/playlistItems`);
    url.searchParams.set("part", "contentDetails");
    url.searchParams.set("playlistId", playlistId);
    url.searchParams.set("maxResults", "50");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    url.searchParams.set("key", apiKey());

    const res = await fetch(url.toString(), { next: { revalidate: 0 } });
    if (!res.ok) return false;
    const data = await res.json();

    for (const item of data.items ?? []) {
      if (item.contentDetails?.videoId === videoId) return true;
    }
    pageToken = data.nextPageToken;
  } while (pageToken);

  return false;
}

// Returns current playlist members from YouTube.
export async function getPlaylistItems(
  playlistId: string
): Promise<YouTubeVideoSnippet[]> {
  const items: YouTubeVideoSnippet[] = [];
  let pageToken: string | undefined;

  do {
    const url = new URL(`${YOUTUBE_API_BASE}/playlistItems`);
    url.searchParams.set("part", "snippet,contentDetails");
    url.searchParams.set("playlistId", playlistId);
    url.searchParams.set("maxResults", "50");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    url.searchParams.set("key", apiKey());

    const res = await fetch(url.toString(), { next: { revalidate: 0 } });
    if (!res.ok) break;
    const data = await res.json();

    for (const item of data.items ?? []) {
      const snippet = item.snippet;
      const videoId = item.contentDetails?.videoId ?? snippet?.resourceId?.videoId;
      if (!videoId) continue;
      // Skip deleted/private videos
      if (snippet?.title === "Deleted video" || snippet?.title === "Private video") continue;
      items.push({
        videoId,
        title: snippet?.title ?? "",
        description: snippet?.description ?? "",
        thumbnailUrl:
          snippet?.thumbnails?.medium?.url ??
          snippet?.thumbnails?.default?.url ??
          "",
        channelTitle: snippet?.videoOwnerChannelTitle ?? "",
      });
    }

    pageToken = data.nextPageToken;
  } while (pageToken);

  return items;
}

// ISO 8601 duration → human-readable string
function formatDuration(iso: string): string {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return "";
  const h = parseInt(match[1] ?? "0");
  const m = parseInt(match[2] ?? "0");
  const s = parseInt(match[3] ?? "0");
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}
