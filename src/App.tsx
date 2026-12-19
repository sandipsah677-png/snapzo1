import { useEffect, useRef, useState } from 'react';
import './App.css';
import {
  BoltIcon,
  ChevronRightIcon,
  ClapperboardIcon,
  CloudDownloadIcon,
  DiamondIcon,
  DownloadTrayIcon,
  FacebookIcon,
  HdBadgeIcon,
  HeadsetIcon,
  HeartIcon,
  InstagramIcon,
  LinkChainIcon,
  MoreDotsIcon,
  PinterestIcon,
  RocketBadgeIcon,
  ShieldCheckBadgeIcon,
  TikTokIcon,
  WhatsAppIcon,
  XTwitterIcon,
  YouTubeIcon,
} from './components/Icons';
import {
  QUICK_TOOLS,
  analyzeMediaLink,
  detectPlatformFromUrl,
  formatReadableBytes,
  getDirectBackendDownloadOption,
  normalizeInputUrl,
  saveBlobUrlToDevice,
  triggerBrowserDownload,
  warmUpBackend,
  type DownloadState,
  type MediaOption,
  type ParsedMediaResult,
  type PlatformId,
  type QualityMode,
  type QuickToolId,
} from './utils/mediaParser';

function renderPlatformIcon(platform: PlatformId, className: string) {
  switch (platform) {
    case 'youtube':
      return <YouTubeIcon className={className} />;
    case 'facebook':
      return <FacebookIcon className={className} />;
    case 'instagram':
      return <InstagramIcon className={className} />;
    case 'whatsapp':
      return <WhatsAppIcon className={className} />;
    case 'tiktok':
      return <TikTokIcon className={className} />;
    case 'x':
      return <XTwitterIcon className={className} />;
    case 'pinterest':
      return <PinterestIcon className={className} />;
  }
}

function looksLikeSupportedInput(raw: string): boolean {
  const t = raw.trim();
  if (!t || t.length < 5) return false;
  if (t.startsWith('@') && t.length > 2) return true;
  return /^https?:\/\/[^/\s]+\.[^/\s]+/i.test(t) || /^[a-z0-9-]+\.[a-z]{2,}\/\S+/i.test(t);
}

export function App() {
  const [activePlatform, setActivePlatform] = useState<PlatformId>('youtube');
  const [showMorePlatforms, setShowMorePlatforms] = useState(false);
  const [activeTool, setActiveTool] = useState<QuickToolId>('video');
  const [urlInput, setUrlInput] = useState('');
  const audioMode = 'with-audio' as const;
  const [qualityMode, setQualityMode] = useState<QualityMode>('hd');
  const [isLoading, setIsLoading] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ParsedMediaResult | null>(null);
  const [downloadState, setDownloadState] = useState<DownloadState | null>(null);

  const previewReqIdRef = useRef(0);
  const fetchedQueryRef = useRef('');
  const activePlatformRef = useRef<PlatformId>('youtube');
  const downloaderCardRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    activePlatformRef.current = activePlatform;
  }, [activePlatform]);

  useEffect(() => {
    warmUpBackend();
  }, []);

  useEffect(() => {
    const currentUrl = downloadState?.blobUrl;
    return () => {
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [downloadState?.blobUrl]);

  useEffect(() => {
    const trimmed = urlInput.trim();
    if (!looksLikeSupportedInput(trimmed)) {
      return;
    }

    const fallbackPlatform = activePlatformRef.current;
    const normalized = normalizeInputUrl(trimmed, fallbackPlatform);
    const detected = detectPlatformFromUrl(normalized, fallbackPlatform);
    const effectivePlatform = detected !== 'direct' ? detected : fallbackPlatform;
    const queryKey = `${normalized}|${audioMode}|${qualityMode}|${activeTool}`;
    if (fetchedQueryRef.current === queryKey) return;

    const timer = window.setTimeout(() => {
      const reqId = ++previewReqIdRef.current;
      setIsPreviewLoading(true);
      setErrorMsg(null);

      void analyzeMediaLink({
        rawInput: trimmed,
        activePlatform: effectivePlatform,
        activeTool,
        audioMode,
        qualityMode,
      })
        .then((parsed) => {
          if (reqId !== previewReqIdRef.current) return;
          fetchedQueryRef.current = queryKey;
          setResult(parsed);
          setInfoMsg(
            parsed.options.length > 0
              ? 'Video preview ready! Niche Download button par click karein.'
              : parsed.note || null
          );
        })
        .catch(() => {
          // Wait for manual Download Now click if auto-preview fails
        })
        .finally(() => {
          if (reqId === previewReqIdRef.current) {
            setIsPreviewLoading(false);
          }
        });
    }, 150);

    return () => window.clearTimeout(timer);
  }, [urlInput, qualityMode, activeTool]);

  const activeToolConfig = QUICK_TOOLS.find((t) => t.id === activeTool);

  const cardTitle = activeToolConfig ? activeToolConfig.headerTitle : 'Video Downloader';
  const cardSubtitle = activeToolConfig
    ? activeToolConfig.headerSubtitle
    : 'Paste the video link and download';
  const inputPlaceholder = activeToolConfig
    ? activeToolConfig.placeholder
    : 'Paste video link here...';

  function handleSelectPlatform(platform: PlatformId) {
    setActivePlatform(platform);
    setActiveTool('video');
    setErrorMsg(null);
    setInfoMsg(null);
  }

  function handleSelectQuickTool(toolId: QuickToolId) {
    const tool = QUICK_TOOLS.find((t) => t.id === toolId);
    if (!tool) return;
    setActiveTool(tool.id);
    setActivePlatform(tool.platform);
    setErrorMsg(null);
    setInfoMsg(null);
    downloaderCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => inputRef.current?.focus(), 320);
  }

  async function handlePasteClipboard() {
    setErrorMsg(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        const clean = text.trim();
        fetchedQueryRef.current = '';
        setUrlInput(clean);
        setResult(null);
        setDownloadState(null);
        const detected = detectPlatformFromUrl(clean, activePlatform);
        if (detected !== 'direct') {
          setActivePlatform(detected);
        }
        setInfoMsg('Opening video preview...');
      } else {
        setInfoMsg('Clipboard is empty. Please paste a link manually.');
      }
    } catch {
      setInfoMsg('Clipboard permission blocked — please paste using Ctrl+V.');
      inputRef.current?.focus();
    }
  }

  async function runLinkAnalysis(autoDownload: boolean) {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorMsg('Please paste a valid video, photo, DP, or story link first.');
      setInfoMsg(null);
      inputRef.current?.focus();
      return;
    }

    const normalized = normalizeInputUrl(trimmed, activePlatform);
    const detected = detectPlatformFromUrl(normalized, activePlatform);
    if (detected !== 'direct') {
      setActivePlatform(detected);
    }

    const queryKey = `${normalized}|${audioMode}|${qualityMode}|${activeTool}`;

    setIsLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);
    setDownloadState(null);

    // Synchronously start native device download before any await so Android/iOS
    // saves straight to Downloads & Phone Gallery without gesture expiry.
    if (autoDownload && detected !== 'youtube' && detected !== 'direct') {
      const syncOption = getDirectBackendDownloadOption(
        normalized,
        detected,
        audioMode,
        qualityMode
      );
      if (syncOption) {
        void triggerBrowserDownload(syncOption, (progress) => {
          setDownloadState(progress);
        });
        fetchedQueryRef.current = queryKey;
        setInfoMsg(
          'Download started! Check your Notification Bar / Downloads / Phone Gallery.'
        );
        setIsLoading(false);
        return;
      }
    }

    // If already analyzed with same parameters, download immediately
    if (autoDownload && result && fetchedQueryRef.current === queryKey && result.options[0]?.downloadUrl) {
      await startInPageDownload(result.options[0]);
      setIsLoading(false);
      return;
    }

    try {
      const parsed = await analyzeMediaLink({
        rawInput: trimmed,
        activePlatform,
        activeTool,
        audioMode,
        qualityMode,
      });

      setResult(parsed);
      fetchedQueryRef.current = queryKey;

      if (autoDownload) {
        const primary = parsed.options[0];
        if (primary?.downloadUrl) {
          await startInPageDownload(primary);
        } else {
          setInfoMsg(
            parsed.note || 'Link checked. Check available options below.'
          );
        }
      } else if (parsed.options.length > 0) {
        setInfoMsg(`Found ${parsed.options.length} downloadable option(s) below.`);
      }
    } catch {
      setErrorMsg('Could not process this link. Please check the URL and try again.');
    } finally {
      setIsLoading(false);
    }
  }

  async function startInPageDownload(option: MediaOption) {
    setErrorMsg(null);
    setInfoMsg(null);
    const finalState = await triggerBrowserDownload(option, (progress) => {
      setDownloadState(progress);
    });
    if (finalState.status === 'completed') {
      setInfoMsg(`Downloaded inside Snapzo: ${finalState.filename}`);
    } else if (finalState.status === 'opened') {
      setInfoMsg(`Opened stream for ${option.label}.`);
    }
  }

  async function handleOptionClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    option: MediaOption
  ) {
    if (!option.downloadUrl) {
      e.preventDefault();
      return;
    }
    if (option.supportsBlobDownload) {
      e.preventDefault();
      await startInPageDownload(option);
    }
  }

  return (
    <div className="page-shell">
      {/* Top Hero Header */}
      <header className="hero-header" id="top">
        <div className="hero-wave-overlay" />
        <div className="hero-inner">
          <div className="hero-brand">
            <div className="hero-logo-ring">
              <img
                src="./snapzo-logo.jpg"
                alt="Snapzo Logo"
                className="hero-logo-img"
              />
            </div>
            <div>
              <h1 className="hero-title">
                Snapzo
                <span className="hero-title-accent">
                  Social Media Downloader
                </span>
              </h1>
              <p className="hero-subtitle">
                Download Videos, Photos, DP &amp; Stories Easily
              </p>
            </div>
          </div>

          <div className="hero-badge" aria-label="Fast Free HD Quality">
            <BoltIcon className="hero-badge-icon" />
            <span>Fast • Free • HD Quality</span>
          </div>
        </div>

        <svg
          className="hero-bottom-curve"
          viewBox="0 0 1440 40"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,12 C320,42 1120,42 1440,12 L1440,40 L0,40 Z"
            fill="#f3f7ff"
          />
        </svg>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {/* Platform Selector Card */}
        <section className="platform-bar-card" aria-label="Select Platform">
          <div className="platform-grid">
            <button
              type="button"
              className={`platform-btn ${activePlatform === 'youtube' ? 'active' : ''}`}
              onClick={() => handleSelectPlatform('youtube')}
            >
              <YouTubeIcon className="platform-icon" />
              <span className="platform-label">YouTube</span>
            </button>

            <button
              type="button"
              className={`platform-btn ${activePlatform === 'facebook' ? 'active' : ''}`}
              onClick={() => handleSelectPlatform('facebook')}
            >
              <FacebookIcon className="platform-icon" />
              <span className="platform-label">Facebook</span>
            </button>

            <button
              type="button"
              className={`platform-btn ${activePlatform === 'instagram' ? 'active' : ''}`}
              onClick={() => handleSelectPlatform('instagram')}
            >
              <InstagramIcon className="platform-icon" />
              <span className="platform-label">Instagram</span>
            </button>

            <button
              type="button"
              className={`platform-btn ${activePlatform === 'whatsapp' ? 'active' : ''}`}
              onClick={() => handleSelectPlatform('whatsapp')}
            >
              <WhatsAppIcon className="platform-icon" />
              <span className="platform-label">WhatsApp</span>
            </button>

            <button
              type="button"
              className={`platform-btn ${showMorePlatforms ? 'active' : ''}`}
              onClick={() => setShowMorePlatforms((prev) => !prev)}
              aria-expanded={showMorePlatforms}
            >
              <MoreDotsIcon className="platform-icon" />
              <span className="platform-label">More</span>
            </button>
          </div>

          {showMorePlatforms && (
            <div className="extra-platforms-drawer">
              <button
                type="button"
                className={`extra-platform-chip ${activePlatform === 'tiktok' ? 'active' : ''}`}
                onClick={() => handleSelectPlatform('tiktok')}
              >
                <TikTokIcon />
                <span>TikTok</span>
              </button>
              <button
                type="button"
                className={`extra-platform-chip ${activePlatform === 'x' ? 'active' : ''}`}
                onClick={() => handleSelectPlatform('x')}
              >
                <XTwitterIcon />
                <span>X / Twitter</span>
              </button>
              <button
                type="button"
                className={`extra-platform-chip ${activePlatform === 'pinterest' ? 'active' : ''}`}
                onClick={() => handleSelectPlatform('pinterest')}
              >
                <PinterestIcon />
                <span>Pinterest</span>
              </button>
            </div>
          )}
        </section>

        {/* Main Video Downloader Card */}
        <section
          className="downloader-card"
          ref={downloaderCardRef}
          aria-label={cardTitle}
        >
          <div className="downloader-card-header">
            <div className="downloader-header-left">
              <ClapperboardIcon className="clapper-icon" />
              <div className="header-divider" />
              <div>
                <h2 className="downloader-title">{cardTitle}</h2>
                <p className="downloader-subtitle">{cardSubtitle}</p>
              </div>
            </div>

            {activeTool !== 'video' && (
              <button
                type="button"
                className="reset-tool-btn"
                onClick={() => setActiveTool('video')}
              >
                Back to Video
              </button>
            )}
          </div>

          <div className="downloader-body">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runLinkAnalysis(true);
              }}
            >
              <div className="url-input-group">
                <LinkChainIcon className="url-link-icon" />
                <input
                  ref={inputRef}
                  type="text"
                  className="url-input"
                  value={urlInput}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    fetchedQueryRef.current = '';
                    setUrlInput(nextVal);
                    setResult(null);
                    setDownloadState(null);
                    setErrorMsg(null);
                    setInfoMsg(null);
                    if (looksLikeSupportedInput(nextVal)) {
                      const detected = detectPlatformFromUrl(
                        normalizeInputUrl(nextVal, activePlatformRef.current),
                        activePlatformRef.current
                      );
                      if (detected !== 'direct') {
                        setActivePlatform(detected);
                      }
                    }
                  }}
                  placeholder={inputPlaceholder}
                  aria-label="Media URL"
                />

                {urlInput ? (
                  <button
                    type="button"
                    className="input-utility-btn"
                    onClick={() => {
                      previewReqIdRef.current++;
                      fetchedQueryRef.current = '';
                      setUrlInput('');
                      setResult(null);
                      setIsPreviewLoading(false);
                      setDownloadState(null);
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                  >
                    Clear
                  </button>
                ) : (
                  <button
                    type="button"
                    className="input-utility-btn"
                    onClick={() => void handlePasteClipboard()}
                  >
                    Paste
                  </button>
                )}

                <button
                  type="submit"
                  className="get-link-btn download-primary-btn"
                  disabled={isLoading}
                >
                  <DownloadTrayIcon className="btn-icon" />
                  <span>{isLoading ? 'Downloading...' : 'Download Now'}</span>
                </button>
              </div>

              {/* Quality Options */}
              <div className="options-panel">
                <div className="option-column option-column-single">
                  <div className="option-heading">
                    <HdBadgeIcon className="hd-badge-icon" />
                    <span>Select Quality</span>
                  </div>
                  <div className="radio-row">
                    <label className="radio-choice">
                      <input
                        type="radio"
                        name="qualityMode"
                        value="hd"
                        checked={qualityMode === 'hd'}
                        onChange={() => setQualityMode('hd')}
                      />
                      <span className="radio-circle" />
                      <span>HD (1080p)</span>
                    </label>

                    <label className="radio-choice">
                      <input
                        type="radio"
                        name="qualityMode"
                        value="sd"
                        checked={qualityMode === 'sd'}
                        onChange={() => setQualityMode('sd')}
                      />
                      <span className="radio-circle" />
                      <span>Normal (SD)</span>
                    </label>
                  </div>
                </div>
              </div>
            </form>

            {isPreviewLoading && !result && (
              <div className="preview-loading-box" aria-live="polite">
                <span className="status-dot pulse" />
                <span>Opening video preview...</span>
              </div>
            )}

            {errorMsg && <div className="status-alert error">{errorMsg}</div>}
            {infoMsg && <div className="status-alert info">{infoMsg}</div>}

            {downloadState && (
              <div className="download-progress-card" aria-live="polite">
                <div className="download-progress-top">
                  <div className="download-progress-title">
                    {downloadState.status === 'downloading' && (
                      <>
                        <span className="status-dot pulse" />
                        <span>
                          Downloading in Snapzo...{' '}
                          {downloadState.percent !== null
                            ? `${downloadState.percent}%`
                            : formatReadableBytes(downloadState.loadedBytes)}
                        </span>
                      </>
                    )}
                    {downloadState.status === 'completed' && (
                      <>
                        <span className="status-dot done" />
                        <span>
                          Downloaded Successfully (
                          {formatReadableBytes(downloadState.loadedBytes)})
                        </span>
                      </>
                    )}
                    {downloadState.status === 'opened' && (
                      <>
                        <span className="status-dot done" />
                        <span>Saving to Downloads &amp; Gallery</span>
                      </>
                    )}
                  </div>
                  <span className="download-progress-file">
                    {downloadState.filename}
                  </span>
                </div>

                <div className="progress-track">
                  <div
                    className={`progress-fill ${
                      downloadState.percent === null &&
                      downloadState.status === 'downloading'
                        ? 'indeterminate'
                        : ''
                    }`}
                    style={{
                      width:
                        downloadState.percent !== null
                          ? `${downloadState.percent}%`
                          : '45%',
                    }}
                  />
                </div>

                {downloadState.status === 'opened' && downloadState.directUrl && (
                  <div className="inpage-player-wrap">
                    <a
                      href={downloadState.directUrl}
                      download={downloadState.filename}
                      className="save-again-btn"
                    >
                      <DownloadTrayIcon className="btn-icon" />
                      <span>Save Video to Gallery ({downloadState.format})</span>
                    </a>
                  </div>
                )}

                {downloadState.status === 'completed' && downloadState.blobUrl && (
                  <div className="inpage-player-wrap">
                    {downloadState.mimeType?.startsWith('video/') && (
                      <video
                        src={downloadState.blobUrl}
                        controls
                        playsInline
                        className="inpage-video-player"
                      />
                    )}
                    {downloadState.mimeType?.startsWith('audio/') && (
                      <audio
                        src={downloadState.blobUrl}
                        controls
                        className="inpage-audio-player"
                      />
                    )}
                    {downloadState.mimeType?.startsWith('image/') && (
                      <img
                        src={downloadState.blobUrl}
                        alt={downloadState.filename}
                        className="inpage-image-player"
                      />
                    )}
                    <button
                      type="button"
                      className="save-again-btn"
                      onClick={() =>
                        saveBlobUrlToDevice(
                          downloadState.blobUrl!,
                          downloadState.filename
                        )
                      }
                    >
                      <DownloadTrayIcon className="btn-icon" />
                      <span>Save to Device ({downloadState.format})</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {result && (
              <div className="result-panel" aria-live="polite">
                {result.previewVideoUrl && (
                  <video
                    key={result.previewVideoUrl}
                    src={result.previewVideoUrl}
                    poster={result.thumbnailUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="preview-video-player"
                  />
                )}

                {!result.previewVideoUrl && result.previewEmbedUrl && (
                  <iframe
                    key={result.previewEmbedUrl}
                    src={result.previewEmbedUrl}
                    title={result.title}
                    className="preview-embed-frame"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}

                {!result.previewVideoUrl && !result.previewEmbedUrl && result.thumbnailUrl && (
                  <img
                    src={result.thumbnailUrl}
                    alt={result.title}
                    className="preview-image-banner"
                  />
                )}

                <div className="result-top">
                  <div className="result-meta">
                    <span className="result-platform-pill">
                      {result.platformName}
                    </span>
                    <div className="result-title">{result.title}</div>
                    <div className="result-author">{result.author}</div>
                  </div>
                </div>

                {(result.options.length > 0 || (result.platform !== 'youtube' && result.platform !== 'direct')) && (
                  <div className="preview-download-cta">
                    <button
                      type="button"
                      className="preview-download-btn"
                      disabled={isLoading}
                      onClick={() => void runLinkAnalysis(true)}
                    >
                      <DownloadTrayIcon className="btn-icon" />
                      <span>
                        {isLoading
                          ? 'Downloading...'
                          : `Download Video (${qualityMode === 'hd' ? 'HD 1080p' : 'SD'})`}
                      </span>
                    </button>
                  </div>
                )}

                {result.options.length > 0 && (
                  <div className="result-options-list">
                    {result.options.map((opt) => (
                      <div className="result-option-row" key={opt.id}>
                        <div className="result-option-info">
                          <span className="format-tag">{opt.format}</span>
                          <div>
                            <span className="result-option-label">{opt.label}</span>
                            <span className="result-option-size">
                              ({opt.sizeEstimate})
                            </span>
                          </div>
                        </div>
                        {opt.downloadUrl && (
                          <a
                            href={opt.downloadUrl}
                            target={opt.isAttachmentEndpoint ? undefined : '_blank'}
                            rel={opt.isAttachmentEndpoint ? undefined : 'noopener noreferrer'}
                            download={opt.filename}
                            className="result-row-btn"
                            onClick={(e) => void handleOptionClick(e, opt)}
                          >
                            Download
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {result.note && <p className="result-note">{result.note}</p>}
              </div>
            )}
          </div>
        </section>

        {/* Quick Download Section */}
        <section className="section-block" aria-labelledby="quick-download-heading">
          <h2 className="section-heading" id="quick-download-heading">
            <RocketBadgeIcon className="section-heading-icon" />
            <span>Quick Download</span>
          </h2>

          <div className="quick-grid">
            {QUICK_TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                className={`quick-card ${activeTool === tool.id ? 'active' : ''}`}
                onClick={() => handleSelectQuickTool(tool.id)}
              >
                <div className="quick-card-left">
                  {renderPlatformIcon(tool.platform, 'quick-platform-icon')}
                  <div>
                    <div className="quick-card-title">{tool.title}</div>
                    <div className="quick-card-sub">{tool.subtitle}</div>
                  </div>
                </div>
                <span className="quick-chevron" aria-hidden="true">
                  <ChevronRightIcon />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Why Choose Us Section */}
        <section className="section-block" aria-labelledby="why-choose-heading">
          <h2 className="section-heading" id="why-choose-heading">
            <ShieldCheckBadgeIcon className="section-heading-icon" />
            <span>Why Choose Us?</span>
          </h2>

          <div className="features-grid">
            <div className="feature-item">
              <BoltIcon className="feature-icon" />
              <div className="feature-text">
                Super Fast
                <br />
                Download
              </div>
            </div>

            <div className="feature-item">
              <ShieldCheckBadgeIcon className="feature-icon" />
              <div className="feature-text">
                100% Free
                <br />
                No Signup
              </div>
            </div>

            <div className="feature-item">
              <DiamondIcon className="feature-icon" />
              <div className="feature-text">
                HD Quality
                <br />
                Support
              </div>
            </div>

            <div className="feature-item">
              <HeadsetIcon className="feature-icon" />
              <div className="feature-text">24x7 Support</div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer Banner */}
      <footer className="site-footer">
        <svg
          className="footer-top-curve"
          viewBox="0 0 1440 32"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,0 L1440,0 L1440,12 C1100,32 340,32 0,12 Z"
            fill="#e9f1fc"
          />
        </svg>

        <div className="footer-inner">
          <div className="footer-tagline-wrap">
            <div className="footer-tagline">
              <HeartIcon className="footer-heart" />
              <span>Download Anything, Anytime, Anywhere</span>
            </div>
            <svg
              className="footer-swoosh"
              viewBox="0 0 260 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M6 10C78 2 182 2 254 8"
                stroke="#F59E0B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <button
            type="button"
            className="footer-cloud-btn"
            aria-label="Back to top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <CloudDownloadIcon className="footer-cloud-icon" />
          </button>
        </div>
      </footer>
    </div>
  );
}

export default App;
