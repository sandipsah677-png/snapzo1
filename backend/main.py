import os
import re
import shutil
import tempfile
from urllib.parse import quote, urlparse

import yt_dlp
from fastapi import BackgroundTasks, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

app = FastAPI(title="Snapzo1 Media Downloader API", version="1.0.0")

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


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/extract")
def extract_media(payload: ExtractRequest) -> dict:
    target_url = _validate_http_url(payload.url)
    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "noplaylist": True,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(target_url, download=False)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Extraction failed: {exc}") from exc

    if not info:
        raise HTTPException(status_code=404, detail="No media found at this URL.")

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
            "quiet": True,
            "no_warnings": True,
            "noplaylist": True,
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
            "quiet": True,
            "no_warnings": True,
            "noplaylist": True,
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
