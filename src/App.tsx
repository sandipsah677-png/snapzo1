import { useRef, useState } from 'react';
import './App.css';
import {
  AppLogoIcon,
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
  MusicNoteBadgeIcon,
  PinterestIcon,
  RocketBadgeIcon,
  ShieldCheckBadgeIcon,
  TikTokIcon,
  WhatsAppIcon,
  XTwitterIcon,
  YouTubeIcon,
} from './components/Icons';
import {
  PLATFORM_SAMPLES,
  QUICK_TOOLS,
  analyzeMediaLink,
  triggerBrowserDownload,
  type AudioMode,
  type MediaOption,
  type ParsedMediaResult,
  type PlatformId,
  type QualityMode,
  type QuickToolId,
} from './utils/mediaParser';

const STORAGE_API_KEY = 'snapzo1_resolver_api_url';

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

export function App() {
  const [activePlatform, setActivePlatform] = useState<PlatformId>('youtube');
  const [showMorePlatforms, setShowMorePlatforms] = useState(false);
  const [activeTool, setActiveTool] = useState<QuickToolId>('video');
  const [urlInput, setUrlInput] = useState('');
  const [audioMode, setAudioMode] = useState<AudioMode>('with-audio');
  const [qualityMode, setQualityMode] = useState<QualityMode>('hd');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ParsedMediaResult | null>(null);
  const [showApiSettings, setShowApiSettings] = useState(false);
  const [customApiUrl, setCustomApiUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_API_KEY) || '';
    } catch {
      return '';
    }
  });

  const downloaderCardRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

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

  function handleSaveApiUrl() {
    try {
      localStorage.setItem(STORAGE_API_KEY, customApiUrl.trim());
      setInfoMsg(
        customApiUrl.trim()
          ? 'Custom extractor API endpoint saved.'
          : 'Custom extractor API endpoint cleared.'
      );
      setErrorMsg(null);
    } catch {
      setErrorMsg('Unable to save setting in browser storage.');
    }
  }

  async function handlePasteClipboard() {
    setErrorMsg(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrlInput(text.trim());
        setInfoMsg('Link pasted from clipboard.');
      } else {
        setInfoMsg('Clipboard is empty. Paste a URL manually.');
      }
    } catch {
      setInfoMsg('Clipboard access blocked — please paste with Ctrl+V.');
      inputRef.current?.focus();
    }
  }

  function handleTrySample() {
    const sample = activeToolConfig
      ? activeToolConfig.sampleUrl
      : PLATFORM_SAMPLES[activePlatform];
    setUrlInput(sample);
    setErrorMsg(null);
    setInfoMsg('Sample link filled. Click "Get Link" or "Download Now"!');
  }

  async function fetchFromCustomEndpoint(targetUrl: string): Promise<string | null> {
    const endpoint = customApiUrl.trim();
    if (!endpoint) return null;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: targetUrl,
        audioFormat: 'mp3',
        downloadMode: audioMode === 'only-audio' ? 'audio' : 'auto',
        videoQuality: qualityMode === 'hd' ? '1080' : '480',
      }),
    });

    if (!response.ok) {
      throw new Error(`Extractor API returned HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { url?: string; downloadUrl?: string };
    return payload.url || payload.downloadUrl || null;
  }

  async function runLinkAnalysis(autoDownload: boolean) {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorMsg('Please paste a valid video, photo, DP, or story link first.');
      setInfoMsg(null);
      inputRef.current?.focus();
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const parsed = await analyzeMediaLink({
        rawInput: trimmed,
        activePlatform,
        activeTool,
        audioMode,
        qualityMode,
      });

      if (customApiUrl.trim()) {
        try {
          const resolvedUrl = await fetchFromCustomEndpoint(parsed.originalUrl);
          if (resolvedUrl) {
            parsed.options = parsed.options.map((opt, idx) =>
              idx === 0 ? { ...opt, downloadUrl: resolvedUrl } : opt
            );
            parsed.note = 'Stream resolved via your configured extractor endpoint.';
          }
        } catch (apiErr) {
          const msg = apiErr instanceof Error ? apiErr.message : 'Extractor endpoint failed';
          parsed.note = `Custom API notice: ${msg}`;
        }
      }

      setResult(parsed);

      if (autoDownload) {
        const primary = parsed.options[0];
        if (primary?.downloadUrl) {
          await triggerBrowserDownload(
            primary.downloadUrl,
            primary.filename || 'snapzo1-download'
          );
          setInfoMsg(`Started download: ${primary.label}`);
        } else if (parsed.thumbnailUrl) {
          setInfoMsg(
            'Media link analyzed! Preview & HD thumbnail download are ready below.'
          );
        } else {
          setInfoMsg(
            'Media link verified! Choose an option below or configure an extractor API endpoint.'
          );
        }
      }
    } catch {
      setErrorMsg('Could not parse this link. Please check the URL and try again.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleOptionDownload(option: MediaOption) {
    if (option.downloadUrl) {
      await triggerBrowserDownload(
        option.downloadUrl,
        option.filename || `snapzo1-${option.id}.${option.format.toLowerCase()}`
      );
      setInfoMsg(`Downloading ${option.label}...`);
      return;
    }

    setInfoMsg(
      `Selected "${option.label}". Direct stream extraction requires a backend URL (click "API Settings" above to connect one).`
    );
  }

  return (
    <div className="page-shell">
      {/* Top Hero Header */}
      <header className="hero-header" id="top">
        <div className="hero-wave-overlay" />
        <div className="hero-inner">
          <div className="hero-brand">
            <AppLogoIcon className="hero-logo" />
            <div>
              <h1 className="hero-title">
                Social Media
                <span className="hero-title-accent">Downloader</span>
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
                void runLinkAnalysis(false);
              }}
            >
              <div className="url-input-group">
                <LinkChainIcon className="url-link-icon" />
                <input
                  ref={inputRef}
                  type="text"
                  className="url-input"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={inputPlaceholder}
                  aria-label="Media URL"
                />

                {urlInput ? (
                  <button
                    type="button"
                    className="input-utility-btn"
                    onClick={() => {
                      setUrlInput('');
                      setResult(null);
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
                  className="get-link-btn"
                  disabled={isLoading}
                >
                  <DownloadTrayIcon className="btn-icon" />
                  <span>{isLoading ? 'Checking...' : 'Get Link'}</span>
                </button>
              </div>

              {/* Audio & Quality Options */}
              <div className="options-panel">
                <div className="option-column">
                  <div className="option-heading">
                    <MusicNoteBadgeIcon className="option-badge-icon" />
                    <span>
                      Select Audio{' '}
                      <span className="option-heading-muted">(Optional)</span>
                    </span>
                  </div>
                  <div className="radio-row">
                    <label className="radio-choice">
                      <input
                        type="radio"
                        name="audioMode"
                        value="with-audio"
                        checked={audioMode === 'with-audio'}
                        onChange={() => setAudioMode('with-audio')}
                      />
                      <span className="radio-circle" />
                      <span>With Audio</span>
                    </label>

                    <label className="radio-choice">
                      <input
                        type="radio"
                        name="audioMode"
                        value="only-audio"
                        checked={audioMode === 'only-audio'}
                        onChange={() => setAudioMode('only-audio')}
                      />
                      <span className="radio-circle" />
                      <span>Only Audio</span>
                    </label>
                  </div>
                </div>

                <div className="option-column">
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

              {/* Green Download CTA */}
              <div className="download-cta-wrap">
                <button
                  type="button"
                  className="download-now-btn"
                  disabled={isLoading}
                  onClick={() => void runLinkAnalysis(true)}
                >
                  <DownloadTrayIcon className="btn-icon" />
                  <span>{isLoading ? 'Preparing...' : 'Download Now'}</span>
                </button>

                <div className="helper-links-row">
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={handleTrySample}
                  >
                    Try sample link
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={() => setShowApiSettings((prev) => !prev)}
                  >
                    {showApiSettings ? 'Hide API Settings' : 'API Settings'}
                  </button>
                </div>
              </div>
            </form>

            {showApiSettings && (
              <div className="api-config-box">
                <label className="api-config-label" htmlFor="api-endpoint-input">
                  Optional Extractor API Endpoint (e.g. Cobalt / yt-dlp server URL)
                </label>
                <div className="api-config-row">
                  <input
                    id="api-endpoint-input"
                    type="url"
                    className="api-config-input"
                    placeholder="https://your-extractor-api.example.com/"
                    value={customApiUrl}
                    onChange={(e) => setCustomApiUrl(e.target.value)}
                  />
                  <button
                    type="button"
                    className="result-row-btn"
                    onClick={handleSaveApiUrl}
                  >
                    Save
                  </button>
                </div>
              </div>
            )}

            {errorMsg && <div className="status-alert error">{errorMsg}</div>}
            {infoMsg && <div className="status-alert info">{infoMsg}</div>}

            {result && (
              <div className="result-panel" aria-live="polite">
                <div className="result-top">
                  {result.thumbnailUrl && (
                    <img
                      src={result.thumbnailUrl}
                      alt={result.title}
                      className="result-thumb"
                    />
                  )}
                  <div className="result-meta">
                    <span className="result-platform-pill">
                      {result.platformName}
                    </span>
                    <div className="result-title">{result.title}</div>
                    <div className="result-author">{result.author}</div>
                  </div>
                </div>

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
                      <button
                        type="button"
                        className="result-row-btn"
                        onClick={() => void handleOptionDownload(opt)}
                      >
                        {opt.downloadUrl ? 'Download' : 'Select'}
                      </button>
                    </div>
                  ))}
                </div>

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
