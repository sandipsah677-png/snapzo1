import html
import os
import re
import shutil
import subprocess
import tempfile
from urllib.parse import quote, urlparse
from urllib.request import Request, urlopen

import yt_dlp
from fastapi import BackgroundTasks, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel

app = FastAPI(title="Snapzo Media Downloader API", version="1.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition", "Content-Length", "Content-Type"],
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


def _validate_googlevideo_url(raw_url: str) -> str:
    clean = _validate_http_url(raw_url)
    host = (urlparse(clean).hostname or "").lower()
    if not (host == "googlevideo.com" or host.endswith(".googlevideo.com")):
        raise HTTPException(status_code=403, detail="Disallowed stream host.")
    return clean


def _sanitize_ascii_stem(name: str, fallback: str = "snapzo-media") -> str:
    ascii_only = name.encode("ascii", "ignore").decode("ascii")
    cleaned = re.sub(r"[^A-Za-z0-9 _-]+", " ", ascii_only)
    collapsed = re.sub(r"\s+", "-", cleaned).strip("-_ ")
    return (collapsed[:55] or fallback).strip("-_ ")


def _sanitize_filename_with_ext(name: str, default_ext: str = "mp4") -> str:
    stem, ext = os.path.splitext(name)
    clean_ext = re.sub(r"[^A-Za-z0-9]", "", ext).lower() or default_ext.lstrip(".").lower()
    clean_stem = _sanitize_ascii_stem(stem, fallback="snapzo-media")
    return f"{clean_stem}.{clean_ext}"


def _mime_for_filename(filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower()
    if ext == ".mp4":
        return "video/mp4"
    if ext == ".webm":
        return "video/webm"
    if ext == ".mp3":
        return "audio/mpeg"
    if ext == ".m4a":
        return "audio/mp4"
    if ext in (".jpg", ".jpeg"):
        return "image/jpeg"
    if ext == ".png":
        return "image/png"
    if ext == ".webp":
        return "image/webp"
    return "video/mp4"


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
                fname = f"snapzo-ig-{ig_fallback['shortcode']}.mp4"
                options.append(
                    {
                        "id": "ig-embed-video",
                        "label": "Instagram Video (MP4)",
                        "format": "MP4",
                        "quality": "HD",
                        "sizeEstimate": "Ready",
                        "downloadUrl": f"/api/proxy-file?url={enc_direct}&filename={fname}",
                        "filename": fname,
                        "supportsBlobDownload": False,
                        "isAttachmentEndpoint": True,
                    }
                )
            if ig_fallback.get("image_url"):
                enc_img = quote(ig_fallback["image_url"], safe="")
                img_name = f"snapzo-ig-{ig_fallback['shortcode']}.jpg"
                options.append(
                    {
                        "id": "ig-embed-image",
                        "label": "Instagram Photo / Cover (JPG)",
                        "format": "JPG",
                        "quality": "Original",
                        "sizeEstimate": "Image",
                        "downloadUrl": f"/api/proxy-file?url={enc_img}&filename={img_name}",
                        "filename": img_name,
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
                "previewVideoUrl": options[0]["downloadUrl"] if ig_fallback.get("video_url") else None,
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
    safe_stem = _sanitize_ascii_stem(title, fallback="snapzo-video")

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
                "filename": f"{safe_stem}.mp3",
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
                "filename": f"{safe_stem}.mp4",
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
                "filename": f"{safe_stem}.mp3",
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
                "filename": f"{safe_stem}.jpg",
                "supportsBlobDownload": False,
            }
        )

    preview_video_url = None
    for fmt in info.get("formats") or []:
        if (
            fmt.get("ext") == "mp4"
            and fmt.get("url")
            and fmt.get("vcodec") not in (None, "none")
            and fmt.get("acodec") not in (None, "none")
        ):
            preview_video_url = fmt["url"]
            if (fmt.get("height") or 0) <= 720:
                break
    if not preview_video_url and info.get("ext") == "mp4" and info.get("url"):
        preview_video_url = info.get("url")

    return {
        "originalUrl": target_url,
        "platformName": platform_name,
        "title": title,
        "author": author,
        "thumbnailUrl": thumbnail,
        "previewVideoUrl": preview_video_url,
        "options": options,
    }


def _stream_upstream_media(target_url: str, safe_name: str) -> StreamingResponse:
    mime_type = _mime_for_filename(safe_name)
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

    headers = {"Content-Disposition": f'attachment; filename="{safe_name}"'}
    content_length = upstream.headers.get("Content-Length")
    if content_length:
        headers["Content-Length"] = content_length

    return StreamingResponse(
        _iter_chunks(),
        media_type=mime_type,
        headers=headers,
    )


@app.get("/api/proxy-file")
def proxy_file(url: str = Query(...), filename: str = Query("snapzo-media.mp4")):
    target_url = _validate_proxy_media_url(url)
    safe_name = _sanitize_filename_with_ext(filename, default_ext="mp4")
    return _stream_upstream_media(target_url, safe_name)


def _download_url_to_file(target_url: str, dest_path: str) -> None:
    req = Request(
        target_url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            ),
            "Accept": "*/*",
        },
    )
    with urlopen(req, timeout=30) as resp, open(dest_path, "wb") as out:
        shutil.copyfileobj(resp, out, length=65536)


@app.get("/api/merge-youtube")
def merge_youtube(
    background_tasks: BackgroundTasks,
    video_url: str = Query(...),
    audio_url: str = Query(...),
    filename: str = Query("snapzo-youtube.mp4"),
):
    clean_video = _validate_googlevideo_url(video_url)
    clean_audio = _validate_googlevideo_url(audio_url)
    safe_name = _sanitize_filename_with_ext(filename, default_ext="mp4")
    temp_dir = tempfile.mkdtemp(prefix="snapzo_yt_")
    raw_video = os.path.join(temp_dir, "video.mp4")
    raw_audio = os.path.join(temp_dir, "audio.m4a")
    output_path = os.path.join(temp_dir, safe_name)

    try:
        _download_url_to_file(clean_video, raw_video)
        _download_url_to_file(clean_audio, raw_audio)

        cmd = [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            raw_video,
            "-i",
            raw_audio,
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-shortest",
            "-movflags",
            "+faststart",
            output_path,
        ]
        proc = subprocess.run(cmd, timeout=90, capture_output=True, text=True, check=False)
        if proc.returncode != 0 or not os.path.isfile(output_path) or os.path.getsize(output_path) == 0:
            raise HTTPException(
                status_code=422,
                detail=f"YouTube audio/video merge failed: {proc.stderr or 'unknown error'}",
            )
        background_tasks.add_task(shutil.rmtree, temp_dir, True)
        return FileResponse(
            path=output_path,
            filename=safe_name,
            media_type="video/mp4",
        )
    except HTTPException:
        shutil.rmtree(temp_dir, ignore_errors=True)
        raise
    except Exception as exc:
        shutil.rmtree(temp_dir, ignore_errors=True)
        raise HTTPException(status_code=422, detail=f"YouTube merge error: {exc}") from exc


@app.get("/api/download")
def download_media(
    background_tasks: BackgroundTasks,
    url: str = Query(...),
    audioMode: str = Query("with-audio"),
    qualityMode: str = Query("hd"),
):
    target_url = _validate_http_url(url)
    temp_dir = tempfile.mkdtemp(prefix="snapzo_")

    if audioMode == "only-audio":
        ydl_opts = {
            **_base_ydl_opts(),
            "format": "bestaudio/best",
            "outtmpl": os.path.join(temp_dir, "snapzo-audio-%(id)s.%(ext)s"),
            "postprocessors": [
                {
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "mp3",
                    "preferredquality": "320" if qualityMode == "hd" else "128",
                }
            ],
        }
        default_ext = "mp3"
    else:
        # Strictly prefer combined/merged video+audio with AAC sound so downloaded MP4s always have audio
        fmt = (
            "bestvideo[height<=1080][vcodec^=avc1]+bestaudio[acodec^=mp4a]/"
            "bestvideo[height<=1080][vcodec^=avc1]+bestaudio/"
            "best[height<=1080][vcodec^=avc1][acodec!=none][ext=mp4]/"
            "bestvideo[height<=1080]+bestaudio/"
            "best[height<=1080][acodec!=none][vcodec!=none]/"
            "best[acodec!=none][vcodec!=none]/best"
            if qualityMode == "hd"
            else "bestvideo[height<=480][vcodec^=avc1]+bestaudio[acodec^=mp4a]/"
            "bestvideo[height<=480][vcodec^=avc1]+bestaudio/"
            "best[height<=480][vcodec^=avc1][acodec!=none][ext=mp4]/"
            "bestvideo[height<=480]+bestaudio/"
            "best[height<=480][acodec!=none][vcodec!=none]/"
            "best[acodec!=none][vcodec!=none]/best"
        )
        ydl_opts = {
            **_base_ydl_opts(),
            "format": fmt,
            "merge_output_format": "mp4",
            "postprocessor_args": {"merger": ["-c:v", "copy", "-c:a", "aac"]},
            "outtmpl": os.path.join(temp_dir, "%(title).50s.%(ext)s"),
        }
        default_ext = "mp4"

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(target_url, download=True)

        files = [
            os.path.join(temp_dir, f)
            for f in os.listdir(temp_dir)
            if os.path.isfile(os.path.join(temp_dir, f))
        ]
        if not files:
            raise HTTPException(status_code=500, detail="Media download produced no file.")

        output_path = max(files, key=os.path.getsize)
        raw_title = (info.get("title") if isinstance(info, dict) else None) or os.path.splitext(
            os.path.basename(output_path)
        )[0]
        actual_ext = os.path.splitext(output_path)[1].lstrip(".") or default_ext
        download_name = _sanitize_filename_with_ext(f"{raw_title}.{actual_ext}", default_ext=default_ext)
        mime_type = _mime_for_filename(download_name)

        background_tasks.add_task(shutil.rmtree, temp_dir, True)
        return FileResponse(
            path=output_path,
            filename=download_name,
            media_type=mime_type,
        )
    except HTTPException:
        shutil.rmtree(temp_dir, ignore_errors=True)
        raise
    except Exception as exc:
        shutil.rmtree(temp_dir, ignore_errors=True)
        ig_fallback = _try_instagram_embed_fallback(target_url)
        if ig_fallback:
            media_url = ig_fallback.get("video_url") or ig_fallback.get("image_url")
            if media_url:
                ext = "mp4" if ig_fallback.get("video_url") else "jpg"
                safe_name = f"snapzo-ig-{ig_fallback['shortcode']}.{ext}"
                return _stream_upstream_media(media_url, safe_name)
        raise HTTPException(status_code=422, detail=f"Download failed: {exc}") from exc
