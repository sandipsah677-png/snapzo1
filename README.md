# Snapzo1 — Social Media Downloader

A modern, responsive **Social Media Downloader** web application built with React, TypeScript, Vite, and an optional Python (`FastAPI` + `yt-dlp`) backend for full multi-platform downloads.

## Features

- **Platform Selector**: Switch between YouTube, Facebook, Instagram, WhatsApp, TikTok, X (Twitter), and Pinterest.
- **Video Downloader Card**:
  - Clipboard Paste, Clear, Get Link, Audio selection (`With Audio` / `Only Audio`), Quality selection (`HD (1080p)` / `Normal (SD)`), and one-click `Download Now`.
- **Quick Download Tools**: Shortcuts for WhatsApp Status, WhatsApp DP, Facebook DP, Facebook Story, Instagram DP, and Instagram Story downloads.
- **Browser-Direct + Backend Support**:
  - Works out of the box on GitHub Pages for **YouTube**, **TikTok**, **X (Twitter)**, and direct media URLs.
  - Connect the included [`backend/`](./backend) (`FastAPI` + `yt-dlp` + `ffmpeg`) to enable **all platforms** including **Instagram**, **Facebook**, **Pinterest**, and merged 1080p YouTube MP4/MP3 streams.

## Local Development

### Frontend
```bash
npm install
npm run dev
```

### Full Multi-Platform Backend (Instagram, Facebook, YouTube HD, TikTok, X, etc.)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```
*(Ensure `ffmpeg` is installed on PATH so HD video + audio streams merge cleanly.)*

## Deploying Backend Free (Render) for GitHub Pages
1. On [Render](https://render.com), create a new **Blueprint** (or **Web Service** using `backend/Dockerfile`) from this repository (`render.yaml` is included).
2. Copy your deployed Render service URL (e.g. `https://snapzo1-api.onrender.com`).
3. In your GitHub repository go to **Settings → Secrets and variables → Actions → Variables** and add `VITE_BACKEND_URL` with that URL.
4. Re-run the `Deploy Snapzo1 to GitHub Pages` GitHub Action — all platforms will now download directly on GitHub Pages.
