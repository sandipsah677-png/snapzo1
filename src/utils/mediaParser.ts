export type PlatformId =
  | 'youtube'
  | 'facebook'
  | 'instagram'
  | 'whatsapp'
  | 'tiktok'
  | 'x'
  | 'pinterest';

export type QuickToolId =
  | 'video'
  | 'wa-status'
  | 'wa-dp'
  | 'fb-dp'
  | 'fb-story'
  | 'ig-dp'
  | 'ig-story';

export type AudioMode = 'with-audio' | 'only-audio';
export type QualityMode = 'hd' | 'sd';

export interface DownloadState {
  status: 'downloading' | 'completed' | 'opened' | 'error';
  filename: string;
  format: string;
  loadedBytes: number;
  totalBytes: number;
  percent: number | null;
  blobUrl?: string;
  directUrl?: string;
  mimeType?: string;
  errorMessage?: string;
}

export interface MediaOption {
  id: string;
  label: string;
  format: string;
  quality: string;
  sizeEstimate: string;
  downloadUrl?: string;
  filename?: string;
  /** True when the remote host sends CORS headers allowing fetch()->Blob download */
  supportsBlobDownload?: boolean;
  /** True when the URL responds with Content-Disposition: attachment */
  isAttachmentEndpoint?: boolean;
}

export interface ParsedMediaResult {
  originalUrl: string;
  platform: PlatformId | 'direct';
  platformName: string;
  title: string;
  author: string;
  thumbnailUrl?: string;
  previewVideoUrl?: string;
  isDirectFile: boolean;
  options: MediaOption[];
  note?: string;
}

export interface QuickToolConfig {
  id: QuickToolId;
  title: string;
  subtitle: string;
  headerTitle: string;
  headerSubtitle: string;
  placeholder: string;
  platform: PlatformId;
  sampleUrl: string;
}

export const QUICK_TOOLS: QuickToolConfig[] = [
  {
    id: 'wa-status',
    title: 'WhatsApp Status Download',
    subtitle: 'Photos & Videos',
    headerTitle: 'WhatsApp Status Downloader',
    headerSubtitle: 'Select or paste status media link to save photos & videos',
    placeholder: 'Paste WhatsApp status or media link...',
    platform: 'whatsapp',
    sampleUrl: 'https://whatsapp.com/channel/0029VaStatusSample',
  },
  {
    id: 'wa-dp',
    title: 'WhatsApp DP Download',
    subtitle: 'Profile Picture',
    headerTitle: 'WhatsApp DP Downloader',
    headerSubtitle: 'Enter profile link or phone handle to preview & save DP',
    placeholder: 'Paste WhatsApp profile link or number...',
    platform: 'whatsapp',
    sampleUrl: 'https://wa.me/15550199283',
  },
  {
    id: 'fb-dp',
    title: 'Facebook DP Download',
    subtitle: 'Profile Picture',
    headerTitle: 'Facebook DP Downloader',
    headerSubtitle: 'Paste Facebook profile URL to fetch HD profile picture',
    placeholder: 'Paste Facebook profile link here...',
    platform: 'facebook',
    sampleUrl: 'https://www.facebook.com/meta',
  },
  {
    id: 'fb-story',
    title: 'Facebook Story Download',
    subtitle: 'Stories',
    headerTitle: 'Facebook Story Downloader',
    headerSubtitle: 'Paste Facebook story link and download in HD',
    placeholder: 'Paste Facebook story link here...',
    platform: 'facebook',
    sampleUrl: 'https://www.facebook.com/stories/sample-story',
  },
  {
    id: 'ig-dp',
    title: 'Instagram DP Download',
    subtitle: 'Profile Picture',
    headerTitle: 'Instagram DP Downloader',
    headerSubtitle: 'Paste Instagram @username or profile URL to save full-size DP',
    placeholder: 'Paste Instagram profile URL or @username...',
    platform: 'instagram',
    sampleUrl: 'https://www.instagram.com/instagram/',
  },
  {
    id: 'ig-story',
    title: 'Instagram Story Download',
    subtitle: 'Stories',
    headerTitle: 'Instagram Story Downloader',
    headerSubtitle: 'Paste Instagram story or reel link and download',
    placeholder: 'Paste Instagram story link here...',
    platform: 'instagram',
    sampleUrl: 'https://www.instagram.com/stories/instagram/',
  },
];

const PLATFORM_NAMES: Record<PlatformId | 'direct', string> = {
  youtube: 'YouTube',
  facebook: 'Facebook',
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  tiktok: 'TikTok',
  x: 'X (Twitter)',
  pinterest: 'Pinterest',
  direct: 'Direct Media',
};

export const PLATFORM_SAMPLES: Record<PlatformId, string> = {
  youtube: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
  facebook: 'https://www.facebook.com/watch/?v=10153231379946729',
  instagram: 'https://www.instagram.com/reel/C8sampleReel/',
  whatsapp: 'https://wa.me/15550199283',
  tiktok: 'https://www.tiktok.com/@tiktok/video/7106594312292453675',
  x: 'https://x.com/jack/status/20',
  pinterest: 'https://www.pinterest.com/pin/1234567890/',
};

const DEFAULT_INVIDIOUS_INSTANCES = ['https://yt.chocolatemoo53.com'];

function getConfiguredBackendBase(): string | null {
  const envUrl = (import.meta.env.VITE_BACKEND_URL as string | undefined)?.trim();
  if (envUrl) return envUrl.replace(/\/$/, '');

  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return 'http://127.0.0.1:8000';
  }
  return null;
}

export function warmUpBackend(): void {
  const backendBase = getConfiguredBackendBase();
  if (!backendBase) return;
  fetch(`${backendBase}/health`, { method: 'GET', keepalive: true }).catch(() => {
    // Silent background warmup
  });
}

export function getDirectBackendDownloadOption(
  normalizedUrl: string,
  platform: PlatformId | 'direct',
  audioMode: AudioMode,
  qualityMode: QualityMode
): MediaOption | null {
  const backendBase = getConfiguredBackendBase();
  if (!backendBase || platform === 'direct' || platform === 'youtube') return null;

  const isAudio = audioMode === 'only-audio';
  const ext = isAudio ? 'mp3' : 'mp4';
  return {
    id: 'direct-backend-download',
    label: isAudio ? 'Audio (MP3)' : 'Video (MP4)',
    format: ext.toUpperCase(),
    quality: qualityMode === 'hd' ? 'HD' : 'SD',
    sizeEstimate: 'Direct',
    downloadUrl: `${backendBase}/api/download?url=${encodeURIComponent(normalizedUrl)}&audioMode=${audioMode}&qualityMode=${qualityMode}`,
    filename: `snapzo-${platform}.${ext}`,
    supportsBlobDownload: false,
    isAttachmentEndpoint: true,
  };
}

async function resolveViaBackend(params: {
  normalizedUrl: string;
  platform: PlatformId | 'direct';
  platformName: string;
  audioMode: AudioMode;
  qualityMode: QualityMode;
}): Promise<ParsedMediaResult | null> {
  const backendBase = getConfiguredBackendBase();
  if (!backendBase) return null;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 45000);
    const res = await fetch(`${backendBase}/api/extract`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: params.normalizedUrl,
        audioMode: params.audioMode,
        qualityMode: params.qualityMode,
      }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!res.ok) return null;
    const data = (await res.json()) as {
      originalUrl?: string;
      platformName?: string;
      title?: string;
      author?: string;
      thumbnailUrl?: string;
      previewVideoUrl?: string;
      options?: MediaOption[];
    };

    const options = (data.options || []).map((opt) => ({
      ...opt,
      downloadUrl: opt.downloadUrl?.startsWith('/')
        ? `${backendBase}${opt.downloadUrl}`
        : opt.downloadUrl,
    }));

    const resolvedPreview = data.previewVideoUrl?.startsWith('/')
      ? `${backendBase}${data.previewVideoUrl}`
      : data.previewVideoUrl;

    if (options.length === 0) return null;

    return {
      originalUrl: data.originalUrl || params.normalizedUrl,
      platform: params.platform,
      platformName: data.platformName || params.platformName,
      title: data.title || `${params.platformName} Media`,
      author: data.author || params.platformName,
      thumbnailUrl: data.thumbnailUrl,
      previewVideoUrl: resolvedPreview,
      isDirectFile: false,
      options,
    };
  } catch {
    return null;
  }
}

function formatBytes(bytes?: string | number): string {
  const num = typeof bytes === 'string' ? Number(bytes) : bytes;
  if (!num || !Number.isFinite(num) || num <= 0) return 'Stream';
  const mb = num / (1024 * 1024);
  if (mb >= 1) return `~${mb.toFixed(1)} MB`;
  const kb = num / 1024;
  return `~${Math.round(kb)} KB`;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      return url.pathname.slice(1).split('/')[0] || null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const vParam = url.searchParams.get('v');
      if (vParam) return vParam;

      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') {
        return parts[1] || null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function detectPlatformFromUrl(rawUrl: string, fallbackPlatform: PlatformId): PlatformId | 'direct' {
  const trimmed = rawUrl.trim();
  if (/\.(mp4|webm|mov|mp3|m4a|wav|jpg|jpeg|png|webp)(\?.*)?$/i.test(trimmed)) {
    return 'direct';
  }

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.toLowerCase();
    if (host.includes('youtube.com') || host.includes('youtu.be')) return 'youtube';
    if (host.includes('facebook.com') || host.includes('fb.watch') || host.includes('fb.com')) return 'facebook';
    if (host.includes('instagram.com') || host.includes('instagr.am')) return 'instagram';
    if (host.includes('whatsapp.com') || host.includes('wa.me')) return 'whatsapp';
    if (host.includes('tiktok.com')) return 'tiktok';
    if (host.includes('twitter.com') || host.includes('x.com')) return 'x';
    if (host.includes('pinterest.com') || host.includes('pin.it')) return 'pinterest';
  } catch {
    if (trimmed.startsWith('@')) return 'instagram';
  }

  return fallbackPlatform;
}

export function normalizeInputUrl(rawInput: string, activePlatform: PlatformId): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('@') && activePlatform === 'instagram') {
    return `https://www.instagram.com/${trimmed.slice(1)}/`;
  }
  if (/^[+\d][\d\s-]{6,}$/.test(trimmed) && activePlatform === 'whatsapp') {
    const digits = trimmed.replace(/\D/g, '');
    return `https://wa.me/${digits}`;
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const id = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(id);
  }
}

interface InvidiousFormat {
  itag?: string;
  url?: string;
  type?: string;
  container?: string;
  qualityLabel?: string;
  audioQuality?: string;
  clen?: string;
  size?: string;
}

interface InvidiousVideoResponse {
  title?: string;
  author?: string;
  videoThumbnails?: Array<{ url?: string; quality?: string }>;
  formatStreams?: InvidiousFormat[];
  adaptiveFormats?: InvidiousFormat[];
}

async function getCorsInvidiousInstances(): Promise<string[]> {
  const list = [...DEFAULT_INVIDIOUS_INSTANCES];
  try {
    const res = await fetchWithTimeout('https://api.invidious.io/instances.json?sort_by=health', 3500);
    if (res.ok) {
      const entries = (await res.json()) as Array<[string, { api?: boolean; cors?: boolean; uri?: string }]>;
      for (const [, info] of entries) {
        if (info?.api && info?.cors && info?.uri && !list.includes(info.uri)) {
          list.push(info.uri.replace(/\/$/, ''));
        }
      }
    }
  } catch {
    // Keep default list
  }
  return list.slice(0, 4);
}

async function resolveYouTubeMedia(
  ytId: string,
  normalizedUrl: string,
  audioMode: AudioMode,
  qualityMode: QualityMode
): Promise<ParsedMediaResult> {
  const fallbackThumb = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
  let title = `YouTube Video (${ytId})`;
  let author = 'YouTube';
  let thumbnailUrl = fallbackThumb;
  const options: MediaOption[] = [];

  // Try primary Invidious instance immediately (avoid 3.5s directory lookup delay)
  const tryInstance = async (base: string): Promise<boolean> => {
    try {
      const res = await fetchWithTimeout(`${base}/api/v1/videos/${ytId}`, 5000);
      if (!res.ok) return false;
      const data = (await res.json()) as InvidiousVideoResponse;
      if (data.title) title = data.title;
      if (data.author) author = data.author;
      const bestThumb = data.videoThumbnails?.find((t) => t.quality === 'maxresdefault' || t.quality === 'sddefault')
        || data.videoThumbnails?.[0];
      if (bestThumb?.url) thumbnailUrl = bestThumb.url;

      const muxed = (data.formatStreams || []).filter((f) => f.url);
      const adaptive = (data.adaptiveFormats || []).filter((f) => f.url);

      if (audioMode === 'only-audio') {
        const audioStreams = adaptive.filter(
          (f) => f.type?.startsWith('audio/') && (f.container === 'm4a' || f.container === 'webm')
        );
        const preferredAudio =
          audioStreams.find((f) => f.itag === '140') ||
          audioStreams.find((f) => f.container === 'm4a') ||
          audioStreams[0];
        if (preferredAudio?.url) {
          const ext = preferredAudio.container || 'm4a';
          options.push({
            id: `yt-audio-${preferredAudio.itag || 'main'}`,
            label: `Audio Track (${ext.toUpperCase()})`,
            format: ext.toUpperCase(),
            quality: preferredAudio.audioQuality?.replace('AUDIO_QUALITY_', '') || 'HIGH',
            sizeEstimate: formatBytes(preferredAudio.clen),
            downloadUrl: preferredAudio.url,
            filename: `snapzo-${ytId}.${ext}`,
            supportsBlobDownload: false,
          });
        }
      } else {
        // Add muxed MP4 streams (Video + Audio combined) if available
        const sortedMuxed = [...muxed].sort((a, b) => {
          const qa = parseInt(a.qualityLabel || '0', 10);
          const qb = parseInt(b.qualityLabel || '0', 10);
          return qualityMode === 'hd' ? qb - qa : qa - qb;
        });

        for (const stream of sortedMuxed.slice(0, 2)) {
          const qLabel = stream.qualityLabel || 'HD';
          const ext = stream.container || 'mp4';
          options.push({
            id: `yt-muxed-${stream.itag || qLabel}`,
            label: `Video + Audio (${qLabel})`,
            format: ext.toUpperCase(),
            quality: qLabel,
            sizeEstimate: formatBytes(stream.clen || stream.size),
            downloadUrl: stream.url,
            filename: `snapzo-${ytId}-${qLabel}.${ext}`,
            supportsBlobDownload: false,
          });
        }

        // Prefer H.264 MP4 streams paired with M4A audio so merged MP4 always has sound
        const mp4Videos = adaptive.filter((f) => f.type?.startsWith('video/mp4') && f.qualityLabel);
        const dedupByQuality = new Map<string, InvidiousFormat>();
        for (const v of mp4Videos) {
          if (!v.qualityLabel) continue;
          const existing = dedupByQuality.get(v.qualityLabel);
          const isH264 = v.type?.includes('avc1') ?? false;
          if (!existing || (isH264 && !(existing.type?.includes('avc1') ?? false))) {
            dedupByQuality.set(v.qualityLabel, v);
          }
        }
        const uniqueVideos = Array.from(dedupByQuality.values()).sort((a, b) => {
          const qa = parseInt(a.qualityLabel || '0', 10);
          const qb = parseInt(b.qualityLabel || '0', 10);
          return qualityMode === 'hd' ? qb - qa : qa - qb;
        });

        const pickedVideos =
          qualityMode === 'hd'
            ? uniqueVideos.filter((v) => parseInt(v.qualityLabel || '0', 10) >= 720).slice(0, 2)
            : uniqueVideos.filter((v) => parseInt(v.qualityLabel || '0', 10) <= 480).slice(0, 2);

        const audioFallback =
          adaptive.find((f) => f.itag === '140') ||
          adaptive.find((f) => f.container === 'm4a' && f.type?.startsWith('audio/')) ||
          adaptive.find((f) => f.type?.startsWith('audio/'));

        const backendBase = getConfiguredBackendBase();
        const fallbackVideos = pickedVideos.length > 0 ? pickedVideos : uniqueVideos.slice(0, 2);
        for (const vid of fallbackVideos) {
          const qLabel = vid.qualityLabel || 'MP4';
          const canMergeWithAudio = Boolean(backendBase && vid.url && audioFallback?.url);
          const filename = `snapzo-${ytId}-${qLabel}.mp4`;
          const mergedUrl = canMergeWithAudio
            ? `${backendBase}/api/merge-youtube?video_url=${encodeURIComponent(vid.url!)}&audio_url=${encodeURIComponent(audioFallback!.url!)}&filename=${encodeURIComponent(filename)}`
            : vid.url;

          options.push({
            id: `yt-video-${vid.itag || qLabel}`,
            label: canMergeWithAudio ? `MP4 Video + Sound (${qLabel})` : `MP4 Video (${qLabel})`,
            format: 'MP4',
            quality: qLabel,
            sizeEstimate: formatBytes(vid.clen),
            downloadUrl: mergedUrl,
            filename,
            supportsBlobDownload: false,
            isAttachmentEndpoint: canMergeWithAudio,
          });
        }

        if (audioFallback?.url) {
          const ext = audioFallback.container || 'm4a';
          options.push({
            id: `yt-audio-extra-${audioFallback.itag || 'm4a'}`,
            label: `Audio Only (${ext.toUpperCase()})`,
            format: ext.toUpperCase(),
            quality: 'Audio',
            sizeEstimate: formatBytes(audioFallback.clen),
            downloadUrl: audioFallback.url,
            filename: `snapzo-${ytId}.${ext}`,
            supportsBlobDownload: false,
          });
        }
      }

      return options.length > 0;
    } catch {
      return false;
    }
  };

  let resolved = await tryInstance(DEFAULT_INVIDIOUS_INSTANCES[0]);
  if (!resolved) {
    const instances = await getCorsInvidiousInstances();
    for (const base of instances) {
      if (base === DEFAULT_INVIDIOUS_INSTANCES[0]) continue;
      resolved = await tryInstance(base);
      if (resolved) break;
    }
  }

  // Enrich metadata from noembed if title wasn't fetched
  if (title === `YouTube Video (${ytId})`) {
    try {
      const res = await fetchWithTimeout(
        `https://noembed.com/embed?url=${encodeURIComponent(normalizedUrl)}`,
        3500
      );
      if (res.ok) {
        const data = (await res.json()) as {
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
        };
        if (data.title) title = data.title;
        if (data.author_name) author = data.author_name;
        if (data.thumbnail_url) thumbnailUrl = data.thumbnail_url;
      }
    } catch {
      // Keep fallback
    }
  }

  options.push({
    id: 'yt-thumb',
    label: 'HD Cover Thumbnail (JPG)',
    format: 'JPG',
    quality: 'HD',
    sizeEstimate: '~200 KB',
    downloadUrl: thumbnailUrl,
    filename: `snapzo-${ytId}-thumbnail.jpg`,
    supportsBlobDownload: true,
  });

  return {
    originalUrl: normalizedUrl,
    platform: 'youtube',
    platformName: 'YouTube',
    title,
    author,
    thumbnailUrl,
    isDirectFile: false,
    options,
    note:
      options.length > 1
        ? 'Video preview ready! Niche Download button par click karein.'
        : 'Video preview ready hai!',
  };
}

interface TikWmResponse {
  code?: number;
  data?: {
    id?: string;
    title?: string;
    cover?: string;
    play?: string;
    hdplay?: string;
    wmplay?: string;
    music?: string;
    size?: number;
    hd_size?: number;
    author?: { nickname?: string; unique_id?: string };
  };
}

async function resolveTikTokMedia(
  normalizedUrl: string,
  audioMode: AudioMode,
  qualityMode: QualityMode
): Promise<ParsedMediaResult | null> {
  try {
    const res = await fetchWithTimeout(
      `https://www.tikwm.com/api/?url=${encodeURIComponent(normalizedUrl)}&hd=1`,
      7000
    );
    if (!res.ok) return null;
    const json = (await res.json()) as TikWmResponse;
    if (json.code !== 0 || !json.data) return null;

    const d = json.data;
    const options: MediaOption[] = [];

    if (audioMode === 'only-audio') {
      if (d.music) {
        options.push({
          id: 'tt-audio',
          label: 'Original Sound (MP3)',
          format: 'MP3',
          quality: 'Audio',
          sizeEstimate: 'MP3',
          downloadUrl: d.music,
          filename: `snapzo-tiktok-${d.id || 'audio'}.mp3`,
          supportsBlobDownload: true,
        });
      }
    } else {
      if (qualityMode === 'hd' && d.hdplay) {
        options.push({
          id: 'tt-hd',
          label: 'HD Video (No Watermark)',
          format: 'MP4',
          quality: 'HD',
          sizeEstimate: formatBytes(d.hd_size),
          downloadUrl: d.hdplay,
          filename: `snapzo-tiktok-${d.id || 'video'}-hd.mp4`,
          supportsBlobDownload: true,
        });
      }
      if (d.play) {
        options.push({
          id: 'tt-sd',
          label: 'MP4 Video (No Watermark)',
          format: 'MP4',
          quality: 'Standard',
          sizeEstimate: formatBytes(d.size),
          downloadUrl: d.play,
          filename: `snapzo-tiktok-${d.id || 'video'}.mp4`,
          supportsBlobDownload: true,
        });
      }
      if (d.music) {
        options.push({
          id: 'tt-music',
          label: 'Audio Track (MP3)',
          format: 'MP3',
          quality: 'Audio',
          sizeEstimate: 'MP3',
          downloadUrl: d.music,
          filename: `snapzo-tiktok-${d.id || 'audio'}.mp3`,
          supportsBlobDownload: true,
        });
      }
    }

    if (d.cover) {
      options.push({
        id: 'tt-cover',
        label: 'Video Cover Image (JPG)',
        format: 'JPG',
        quality: 'Cover',
        sizeEstimate: 'Image',
        downloadUrl: d.cover,
        filename: `snapzo-tiktok-${d.id || 'cover'}.jpg`,
        supportsBlobDownload: true,
      });
    }

    return {
      originalUrl: normalizedUrl,
      platform: 'tiktok',
      platformName: 'TikTok',
      title: d.title || 'TikTok Video',
      author: d.author?.nickname || d.author?.unique_id || 'TikTok Creator',
      thumbnailUrl: d.cover,
      previewVideoUrl: d.play || d.hdplay,
      isDirectFile: false,
      options,
    };
  } catch {
    return null;
  }
}

interface FxTwitterResponse {
  code?: number;
  tweet?: {
    text?: string;
    author?: { name?: string; screen_name?: string; avatar_url?: string };
    media?: {
      photos?: Array<{ url?: string; width?: number; height?: number }>;
      videos?: Array<{ url?: string; thumbnail_url?: string; width?: number; height?: number }>;
    };
  };
}

async function resolveXTwitterMedia(normalizedUrl: string): Promise<ParsedMediaResult | null> {
  try {
    const parsed = new URL(normalizedUrl);
    const match = parsed.pathname.match(/\/([^/]+)\/status\/(\d+)/i);
    if (!match) return null;
    const [, user, statusId] = match;

    const res = await fetchWithTimeout(`https://api.fxtwitter.com/${user}/status/${statusId}`, 6000);
    if (!res.ok) return null;
    const json = (await res.json()) as FxTwitterResponse;
    if (json.code !== 200 || !json.tweet) return null;

    const tweet = json.tweet;
    const options: MediaOption[] = [];

    tweet.media?.videos?.forEach((vid, index) => {
      if (!vid.url) return;
      const resLabel = vid.height ? `${vid.height}p` : 'MP4';
      options.push({
        id: `x-video-${index}`,
        label: `Video ${index + 1} (${resLabel})`,
        format: 'MP4',
        quality: resLabel,
        sizeEstimate: 'MP4',
        downloadUrl: vid.url,
        filename: `snapzo-x-${statusId}-${index + 1}.mp4`,
        supportsBlobDownload: true,
      });
    });

    tweet.media?.photos?.forEach((photo, index) => {
      if (!photo.url) return;
      options.push({
        id: `x-photo-${index}`,
        label: `Photo ${index + 1} (Original)`,
        format: 'JPG',
        quality: photo.width ? `${photo.width}px` : 'HD',
        sizeEstimate: 'Image',
        downloadUrl: photo.url,
        filename: `snapzo-x-${statusId}-${index + 1}.jpg`,
        supportsBlobDownload: true,
      });
    });

    const thumb =
      tweet.media?.videos?.[0]?.thumbnail_url ||
      tweet.media?.photos?.[0]?.url ||
      tweet.author?.avatar_url;

    return {
      originalUrl: normalizedUrl,
      platform: 'x',
      platformName: 'X (Twitter)',
      title: tweet.text || `Post by @${tweet.author?.screen_name || user}`,
      author: tweet.author?.name ? `${tweet.author.name} (@${tweet.author.screen_name})` : `@${user}`,
      thumbnailUrl: thumb,
      previewVideoUrl: tweet.media?.videos?.[0]?.url,
      isDirectFile: false,
      options,
      note:
        options.length === 0
          ? 'Is X/Twitter post me koi downloadable video ya photo nahi mila.'
          : undefined,
    };
  } catch {
    return null;
  }
}

export async function analyzeMediaLink(params: {
  rawInput: string;
  activePlatform: PlatformId;
  activeTool: QuickToolId;
  audioMode: AudioMode;
  qualityMode: QualityMode;
}): Promise<ParsedMediaResult> {
  const normalizedUrl = normalizeInputUrl(params.rawInput, params.activePlatform);
  const platform = detectPlatformFromUrl(normalizedUrl, params.activePlatform);
  const platformName = PLATFORM_NAMES[platform];

  if (platform === 'direct') {
    const ext = normalizedUrl.split('?')[0].split('.').pop()?.toUpperCase() || 'FILE';
    const isImage = /^(JPG|JPEG|PNG|WEBP)$/i.test(ext);
    const isVideo = /^(MP4|WEBM|MOV)$/i.test(ext);
    return {
      originalUrl: normalizedUrl,
      platform,
      platformName,
      title: `Direct ${ext} Media File`,
      author: 'Direct Download Link',
      thumbnailUrl: isImage ? normalizedUrl : undefined,
      previewVideoUrl: isVideo ? normalizedUrl : undefined,
      isDirectFile: true,
      options: [
        {
          id: 'direct-file',
          label: `Download ${ext} File`,
          format: ext,
          quality: 'Original',
          sizeEstimate: 'Direct File',
          downloadUrl: normalizedUrl,
          filename: `snapzo-media.${ext.toLowerCase()}`,
          supportsBlobDownload: true,
        },
      ],
    };
  }

  // Run fast browser-direct extractors first (< 1s) for TikTok, X, and YouTube
  if (platform === 'tiktok') {
    const ttResult = await resolveTikTokMedia(normalizedUrl, params.audioMode, params.qualityMode);
    if (ttResult) return ttResult;
  }

  if (platform === 'x') {
    const xResult = await resolveXTwitterMedia(normalizedUrl);
    if (xResult) return xResult;
  }

  if (platform === 'youtube') {
    const ytId = extractYouTubeVideoId(normalizedUrl);
    if (ytId) {
      return resolveYouTubeMedia(ytId, normalizedUrl, params.audioMode, params.qualityMode);
    }
  }

  const backendResult = await resolveViaBackend({
    normalizedUrl,
    platform,
    platformName,
    audioMode: params.audioMode,
    qualityMode: params.qualityMode,
  });
  if (backendResult) return backendResult;

  // Fallback for Instagram / Facebook / WhatsApp / Pinterest
  const toolInfo = QUICK_TOOLS.find((t) => t.id === params.activeTool);
  const titleLabel = toolInfo ? toolInfo.title : `${platformName} Media`;
  let hostLabel = platformName;
  try {
    hostLabel = new URL(normalizedUrl).hostname.replace(/^www\./, '');
  } catch {
    // keep platformName
  }

  const hasBackend = Boolean(getConfiguredBackendBase());

  return {
    originalUrl: normalizedUrl,
    platform,
    platformName,
    title: titleLabel,
    author: hostLabel,
    isDirectFile: false,
    options: [],
    note: hasBackend
      ? `Is ${platformName} link se direct preview/stream extract nahi ho paya (ho sakta hai post private ya login-required ho).`
      : `${platformName} media extract karne ke liye public post/video link check karein.`,
  };
}

function getMimeTypeForFormat(format: string, headerMime?: string | null): string {
  const cleanHeader = headerMime?.split(';')[0]?.trim().toLowerCase();
  if (cleanHeader && cleanHeader !== 'application/octet-stream') {
    return cleanHeader;
  }
  switch (format.toUpperCase()) {
    case 'MP4':
      return 'video/mp4';
    case 'WEBM':
      return 'video/webm';
    case 'MP3':
      return 'audio/mpeg';
    case 'M4A':
      return 'audio/mp4';
    case 'JPG':
    case 'JPEG':
      return 'image/jpeg';
    case 'PNG':
      return 'image/png';
    case 'WEBP':
      return 'image/webp';
    default:
      return 'video/mp4';
  }
}

function extractFilenameFromHeader(
  headerValue: string | null,
  fallback: string
): string {
  if (!headerValue) return fallback;
  const asciiMatch = headerValue.match(/filename="([^"]+)"/i);
  if (asciiMatch?.[1]) return asciiMatch[1];
  const utf8Match = headerValue.match(/filename\*=utf-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export function formatReadableBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function saveBlobUrlToDevice(blobUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function triggerBrowserDownload(
  option: MediaOption,
  onProgress?: (state: DownloadState) => void
): Promise<DownloadState> {
  const defaultFilename =
    option.filename || `snapzo-${option.id}.${option.format.toLowerCase()}`;

  if (!option.downloadUrl) {
    const errState: DownloadState = {
      status: 'error',
      filename: defaultFilename,
      format: option.format,
      loadedBytes: 0,
      totalBytes: 0,
      percent: null,
      errorMessage: 'Download URL unavailable.',
    };
    onProgress?.(errState);
    return errState;
  }

  if (option.supportsBlobDownload) {
    try {
      onProgress?.({
        status: 'downloading',
        filename: defaultFilename,
        format: option.format,
        loadedBytes: 0,
        totalBytes: 0,
        percent: 0,
      });

      const response = await fetch(option.downloadUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const totalBytes = Number(response.headers.get('Content-Length') || 0);
      const serverFilename = extractFilenameFromHeader(
        response.headers.get('Content-Disposition'),
        defaultFilename
      );
      const mimeType = getMimeTypeForFormat(
        option.format,
        response.headers.get('Content-Type')
      );

      let blob: Blob;
      if (response.body) {
        const reader = response.body.getReader();
        const chunks: BlobPart[] = [];
        let loadedBytes = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            loadedBytes += value.byteLength;
            onProgress?.({
              status: 'downloading',
              filename: serverFilename,
              format: option.format,
              loadedBytes,
              totalBytes,
              percent:
                totalBytes > 0
                  ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100))
                  : null,
            });
          }
        }
        blob = new Blob(chunks, { type: mimeType });
      } else {
        const rawBlob = await response.blob();
        blob = new Blob([rawBlob], { type: mimeType });
      }

      const objectUrl = URL.createObjectURL(blob);
      saveBlobUrlToDevice(objectUrl, serverFilename);

      const doneState: DownloadState = {
        status: 'completed',
        filename: serverFilename,
        format: option.format,
        loadedBytes: blob.size,
        totalBytes: blob.size,
        percent: 100,
        blobUrl: objectUrl,
        mimeType,
      };
      onProgress?.(doneState);
      return doneState;
    } catch {
      // Fall through to direct link open
    }
  }

  const anchor = document.createElement('a');
  anchor.href = option.downloadUrl;
  if (!option.isAttachmentEndpoint) {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  }
  anchor.download = defaultFilename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  const fallbackState: DownloadState = {
    status: 'opened',
    filename: defaultFilename,
    format: option.format,
    loadedBytes: 0,
    totalBytes: 0,
    percent: 100,
    directUrl: option.downloadUrl,
  };
  onProgress?.(fallbackState);
  return fallbackState;
}
