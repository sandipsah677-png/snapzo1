import html
import os
import re
import shutil
import tempfile
from urllib.parse import quote, urlparse
from urllib.request import Request, urlopen

import yt_dlp
from fastapi import BackgroundTasks, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel

app = FastAPI(title="Snapzo1 Media Downloader API", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ExtractRequest(BaseModel):
    url: str
    audioMode: str = "with-audio"
    qualityMode: str = "hd"


def _validate_http_url(raw_url: str) -> str:
    trimmed = raw_url.strip()
    parsed = urlparse(trimmed)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise HTTPException(status_code=400, detail="Invalid HTTP/HTTPS URL.")
    return trimmed


_ALLOWED_PROXY_HOST_SUFFIXES = (
    ".cdninstagram.com",
    ".fbcdn.net",
    ".instagram.com",
    ".twimg.com",
)


def _validate_proxy_media_url(raw_url: str) -> str:
    clean = _validate_http_url(raw_url)
    host = (urlparse(clean).hostname or "").lower()
    if not any(host.endswith(suffix) for suffix in _ALLOWED_PROXY_HOST_SUFFIXES):
        raise HTTPException(status_code=403, detail="Disallowed media host.")
    return clean


def _sanitize_filename(name: str) -> str:
    cleaned = re.sub(r'[\\/:*?"<>|\r\n]+', "_", name).strip()
    return (cleaned[:80] or "snapzo1-media").strip()


def _format_size(size_bytes: int | float | None) -> str:
    if not size_bytes or size_bytes <= 0:
        return "Ready"
    mb = size_bytes / (1024 * 1024)
    if mb >= 1:
        return f"~{mb:.1f} MB"
    return f"~{max(1, round(size_bytes / 1024))} KB"


def _base_ydl_opts() -> dict:
    return {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "extractor_args": {
            "youtube": {
                "player_client": ["android_vr", "ios", "web"],
            }
        },
        "http_headers": {
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            )
        },
    }


def _try_instagram_embed_fallback(target_url: str) -> dict | None:
    parsed = urlparse(target_url)
    if "instagram.com" not in parsed.netloc.lower():
        return None
    match = re.search(r"/(p|reel|reels|tv)/([A-Za-z0-9_-]+)", parsed.path)
    if not match:
        return None

    kind = "reel" if match.group(1) in ("reel", "reels") else "p"
    shortcode = match.group(2)
    embed_url = f"https://www.instagram.com/{kind}/{shortcode}/embed/captioned/"

    req = Request(
        embed_url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            ),
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    try:
        with urlopen(req, timeout=10) as resp:
            page = resp.read().decode("utf-8", errors="ignore")
    except Exception:
        return None

    video_match = re.search(r'"video_url"\s*:\s*"([^"]+)"', page)
    image_match = re.search(r'"display_url"\s*:\s*"([^"]+)"', page) or re.search(
        r'<img[^>]+class="[^"]*EmbeddedMediaImage[^"]*"[^>]+src="([^"]+)"', page
    )

    def _unescape_media(raw: str) -> str:
        cleaned = raw.encode("utf-8").decode("unicode_escape")
        return html.unescape(cleaned).replace("\\/", "/")

    video_url = _unescape_media(video_match.group(1)) if video_match else None
    image_url = _unescape_media(image_match.group(1)) if image_match else None

    if not video_url and not image_url:
        return None

    return {
        "title": f"Instagram {kind.upper()} ({shortcode})",
        "author": "Instagram",
        "thumbnail": image_url,
        "video_url": video_url,
        "image_url": image_url,
        "shortcode": shortcode,
    }


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/extract")
def extract_media(payload: ExtractRequest) -> dict:
    target_url = _validate_http_url(payload.url)
    ydl_opts = {
        **_base_ydl_opts(),
        "skip_download": True,
    }

    info = None
    ydl_error: Exception | None = None
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(target_url, download=False)
    except Exception as exc:
        ydl_error = exc

    if not info:
        ig_fallback = _try_instagram_embed_fallback(target_url)
        if ig_fallback:
            options: list[dict] = []
            if ig_fallback.get("video_url"):
                enc_direct = quote(ig_fallback["video_url"], safe="")
                options.append(
                    {
                        "id": "ig-embed-video",
                        "label": "Instagram Video (MP4)",
                        "format": "MP4",
                        "quality": "HD",
                        "sizeEstimate": "Ready",
                        "downloadUrl": f"/api/proxy-file?url={enc_direct}&filename=snapzo1-ig-{ig_fallback['shortcode']}.mp4",
                        "filename": f"snapzo1-ig-{ig_fallback['shortcode']}.mp4",
                        "supportsBlobDownload": False,
                        "isAttachmentEndpoint": True,
                    }
                )
            if ig_fallback.get("image_url"):
                enc_img = quote(ig_fallback["image_url"], safe="")
                options.append(
                    {
                        "id": "ig-embed-image",
                        "label": "Instagram Photo / Cover (JPG)",
                        "format": "JPG",
                        "quality": "Original",
                        "sizeEstimate": "Image",
                        "downloadUrl": f"/api/proxy-file?url={enc_img}&filename=snapzo1-ig-{ig_fallback['shortcode']}.jpg",
                        "filename": f"snapzo1-ig-{ig_fallback['shortcode']}.jpg",
                        "supportsBlobDownload": False,
                        "isAttachmentEndpoint": True,
                    }
                )
            return {
                "originalUrl": target_url,
                "platformName": "Instagram",
                "title": ig_fallback["title"],
                "author": ig_fallback["author"],
                "thumbnailUrl": ig_fallback.get("thumbnail"),
                "options": options,
            }

        detail = f"Extraction failed: {ydl_error}" if ydl_error else "No media found at this URL."
        raise HTTPException(status_code=422, detail=detail)

    if "entries" in info and info["entries"]:
        info = info["entries"][0]

    title = info.get("title") or "Social Media Download"
    author = info.get("uploader") or info.get("channel") or info.get("extractor_key") or "Creator"
    thumbnail = info.get("thumbnail")
    platform_name = info.get("extractor_key") or "Media"
    encoded_url = quote(target_url, safe="")

    options: list[dict] = []
    if payload.audioMode == "only-audio":
        options.append(
            {
                "id": "backend-audio-mp3",
                "label": "MP3 Audio (High Quality)",
                "format": "MP3",
                "quality": "320 kbps" if payload.qualityMode == "hd" else "128 kbps",
                "sizeEstimate": "Audio",
                "downloadUrl": f"/api/download?url={encoded_url}&audioMode=only-audio&qualityMode={payload.qualityMode}",
                "filename": f"{_sanitize_filename(title)}.mp3",
                "supportsBlobDownload": False,
                "isAttachmentEndpoint": True,
            }
        )
    else:
        max_h = "1080p HD" if payload.qualityMode == "hd" else "480p SD"
        options.append(
            {
                "id": "backend-video-primary",
                "label": f"MP4 Video + Audio ({max_h})",
                "format": "MP4",
                "quality": max_h,
                "sizeEstimate": _format_size(info.get("filesize") or info.get("filesize_approx")),
                "downloadUrl": f"/api/download?url={encoded_url}&audioMode=with-audio&qualityMode={payload.qualityMode}",
                "filename": f"{_sanitize_filename(title)}.mp4",
                "supportsBlobDownload": False,
                "isAttachmentEndpoint": True,
            }
        )
        options.append(
            {
                "id": "backend-audio-extra",
                "label": "Audio Only (MP3)",
                "format": "MP3",
                "quality": "Audio",
                "sizeEstimate": "MP3",
                "downloadUrl": f"/api/download?url={encoded_url}&audioMode=only-audio&qualityMode=hd",
                "filename": f"{_sanitize_filename(title)}.mp3",
                "supportsBlobDownload": False,
                "isAttachmentEndpoint": True,
            }
        )

    if thumbnail:
        options.append(
            {
                "id": "backend-thumb",
                "label": "Cover Thumbnail (JPG)",
                "format": "JPG",
                "quality": "HD",
                "sizeEstimate": "Image",
                "downloadUrl": thumbnail,
                "filename": f"{_sanitize_filename(title)}.jpg",
                "supportsBlobDownload": False,
                "isAttachmentEndpoint": False,
            }
        )

    return {
        "originalUrl": target_url,
        "platformName": platform_name,
        "title": title,
        "author": author,
        "thumbnailUrl": thumbnail,
        "options": options,
    }


@app.get("/api/proxy-file")
def proxy_file(url: str = Query(...), filename: str = Query("snapzo1-media.mp4")):
    target_url = _validate_proxy_media_url(url)
    safe_name = _sanitize_filename(filename)
    req = Request(
        target_url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            )
        },
    )
    try:
        upstream = urlopen(req, timeout=20)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Upstream media fetch failed: {exc}") from exc

    def _iter_chunks():
        try:
            while True:
                chunk = upstream.read(65536)
                if not chunk:
                    break
                yield chunk
        finally:
            upstream.close()

    return StreamingResponse(
        _iter_chunks(),
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}"'},
    )


@app.get("/api/download")
def download_media(
    background_tasks: BackgroundTasks,
    url: str = Query(...),
    audioMode: str = Query("with-audio"),
    qualityMode: str = Query("hd"),
):
    target_url = _validate_http_url(url)
    temp_dir = tempfile.mkdtemp(prefix="snapzo1_")

    if audioMode == "only-audio":
        ydl_opts = {
            **_base_ydl_opts(),
            "format": "bestaudio/best",
            "outtmpl": os.path.join(temp_dir, "%(title).70s.%(ext)s"),
            "postprocessors": [
                {
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "mp3",
                    "preferredquality": "320" if qualityMode == "hd" else "128",
                }
            ],
        }
    else:
        fmt = (
            "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]/best[ext=mp4]/best"
            if qualityMode == "hd"
            else "bestvideo[height<=480][ext=mp4]+bestaudio[ext=m4a]/best[height<=480][ext=mp4]/best[ext=mp4]/best"
        )
        ydl_opts = {
            **_base_ydl_opts(),
            "format": fmt,
            "merge_output_format": "mp4",
            "outtmpl": os.path.join(temp_dir, "%(title).70s.%(ext)s"),
        }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.extract_info(target_url, download=True)

        files = [
            os.path.join(temp_dir, f)
            for f in os.listdir(temp_dir)
            if os.path.isfile(os.path.join(temp_dir, f))
        ]
        if not files:
            raise HTTPException(status_code=500, detail="Media download produced no file.")

        output_path = max(files, key=os.path.getsize)
        download_name = _sanitize_filename(os.path.basename(output_path))
        background_tasks.add_task(shutil.rmtree, temp_dir, True)
        return FileResponse(
            path=output_path,
            filename=download_name,
            media_type="application/octet-stream",
        )
    except HTTPException:
        shutil.rmtree(temp_dir, ignore_errors=True)
        raise
    except Exception as exc:
        shutil.rmtree(temp_dir, ignore_errors=True)
        raise HTTPException(status_code=422, detail=f"Download failed: {exc}") from exc
