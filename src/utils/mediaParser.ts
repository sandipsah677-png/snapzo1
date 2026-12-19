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

export interface MediaOption {
  id: string;
  label: string;
  format: string;
  quality: string;
  sizeEstimate: string;
  downloadUrl?: string;
  filename?: string;
}

export interface ParsedMediaResult {
  originalUrl: string;
  platform: PlatformId | 'direct';
  platformName: string;
  title: string;
  author: string;
  thumbnailUrl?: string;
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
  x: 'https://x.com/SpaceX/status/1732450298574635008',
  pinterest: 'https://www.pinterest.com/pin/1234567890/',
};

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
    // Handle Instagram @username shortcut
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

function buildOptionsForSelection(
  audioMode: AudioMode,
  qualityMode: QualityMode,
  thumbnailUrl?: string,
  directUrl?: string
): MediaOption[] {
  const options: MediaOption[] = [];

  if (audioMode === 'only-audio') {
    options.push({
      id: 'audio-mp3',
      label: qualityMode === 'hd' ? 'MP3 Audio • 320 kbps' : 'MP3 Audio • 128 kbps',
      format: 'MP3',
      quality: qualityMode === 'hd' ? '320 kbps' : '128 kbps',
      sizeEstimate: qualityMode === 'hd' ? '~6.4 MB' : '~2.8 MB',
      downloadUrl: directUrl,
      filename: 'snapzo1-audio.mp3',
    });
  } else {
    options.push({
      id: 'video-primary',
      label: qualityMode === 'hd' ? 'MP4 Video • HD (1080p) + Audio' : 'MP4 Video • Normal (480p) + Audio',
      format: 'MP4',
      quality: qualityMode === 'hd' ? '1080p HD' : '480p SD',
      sizeEstimate: qualityMode === 'hd' ? '~28.5 MB' : '~11.2 MB',
      downloadUrl: directUrl,
      filename: qualityMode === 'hd' ? 'snapzo1-video-1080p.mp4' : 'snapzo1-video-480p.mp4',
    });
    options.push({
      id: 'video-alt',
      label: qualityMode === 'hd' ? 'MP4 Video • 720p HD + Audio' : 'MP4 Video • 360p Compact',
      format: 'MP4',
      quality: qualityMode === 'hd' ? '720p HD' : '360p SD',
      sizeEstimate: qualityMode === 'hd' ? '~18.1 MB' : '~7.4 MB',
      downloadUrl: directUrl,
      filename: 'snapzo1-video-alt.mp4',
    });
  }

  if (thumbnailUrl) {
    options.push({
      id: 'thumb-jpg',
      label: 'HD Cover Thumbnail (JPG)',
      format: 'JPG',
      quality: 'MaxRes',
      sizeEstimate: '~240 KB',
      downloadUrl: thumbnailUrl,
      filename: 'snapzo1-thumbnail.jpg',
    });
  }

  return options;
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
  const ytId = platform === 'youtube' ? extractYouTubeVideoId(normalizedUrl) : null;

  if (platform === 'direct') {
    const ext = normalizedUrl.split('?')[0].split('.').pop()?.toUpperCase() || 'FILE';
    const isImage = /^(JPG|JPEG|PNG|WEBP)$/i.test(ext);
    return {
      originalUrl: normalizedUrl,
      platform,
      platformName,
      title: `Direct ${ext} Media File`,
      author: 'Direct Download Link',
      thumbnailUrl: isImage ? normalizedUrl : undefined,
      isDirectFile: true,
      options: [
        {
          id: 'direct-file',
          label: `Original ${ext} File`,
          format: ext,
          quality: 'Original',
          sizeEstimate: 'Direct Stream',
          downloadUrl: normalizedUrl,
          filename: `snapzo1-media.${ext.toLowerCase()}`,
        },
      ],
    };
  }

  if (ytId) {
    const fallbackThumb = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
    let title = `YouTube Video (${ytId})`;
    let author = 'YouTube Creator';
    let thumbnailUrl = fallbackThumb;

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://noembed.com/embed?url=${encodeURIComponent(normalizedUrl)}`,
        { signal: controller.signal }
      );
      window.clearTimeout(timeoutId);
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
      // Gracefully keep YouTube fallback metadata
    }

    return {
      originalUrl: normalizedUrl,
      platform: 'youtube',
      platformName: 'YouTube',
      title,
      author,
      thumbnailUrl,
      isDirectFile: false,
      options: buildOptionsForSelection(params.audioMode, params.qualityMode, thumbnailUrl),
      note: 'Thumbnail can be saved directly. For full MP4/MP3 stream extraction, connect your Cobalt / yt-dlp API endpoint in API Settings below.',
    };
  }

  const toolInfo = QUICK_TOOLS.find((t) => t.id === params.activeTool);
  const titleLabel = toolInfo
    ? `${toolInfo.title} Ready`
    : `${platformName} Media Ready`;

  return {
    originalUrl: normalizedUrl,
    platform,
    platformName,
    title: titleLabel,
    author: new URL(normalizedUrl).hostname.replace(/^www\./, ''),
    isDirectFile: false,
    options: buildOptionsForSelection(params.audioMode, params.qualityMode),
    note: `Link verified for ${platformName}. Connect a backend media-extractor API endpoint (e.g. Cobalt / yt-dlp server) to fetch protected stream files directly.`,
  };
}

export async function triggerBrowserDownload(url: string, filename: string): Promise<boolean> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Fetch failed');
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
    return true;
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
    return false;
  }
}
