import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CloudSun,
  ExternalLink,
  Monitor,
  Newspaper,
  RefreshCw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  fetchLiveNews,
  fetchLiveWeather,
  speakAssistantReply,
  stopSpeaking,
  unlockAudioPlayback,
} from '../services/aiAssistantService';
import type { LanguageCode, NewsArticle, WeatherResponse } from '../types';

interface ArcherLiveInfoSidebarProps {
  language: LanguageCode;
  isCameraOpen: boolean;
  onToggleCamera: () => void;
  onSendScreenFrame?: (base64Jpeg: string) => void;
  onAskWithScreenPhoto?: (dataUrl: string) => void;
  onOpenFullNews?: () => void;
}

interface RealDeviceSnapshot {
  cores: number | null;
  memoryGb: number | null;
  batteryPct: number | null;
  charging: boolean | null;
  online: boolean;
}

export function ArcherLiveInfoSidebar({
  language,
  isCameraOpen,
  onToggleCamera,
  onSendScreenFrame,
  onAskWithScreenPhoto,
  onOpenFullNews,
}: ArcherLiveInfoSidebarProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [speakingNews, setSpeakingNews] = useState(false);
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);

  const [screenActive, setScreenActive] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const screenFrameTimerRef = useRef<number | null>(null);

  const [deviceInfo, setDeviceInfo] = useState<RealDeviceSnapshot>({
    cores: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || null : null,
    memoryGb:
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null
        : null,
    batteryPct: null,
    charging: null,
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  });

  // Live clock tick
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Real browser battery & online state
  useEffect(() => {
    const updateOnline = () =>
      setDeviceInfo((prev) => ({ ...prev, online: navigator.onLine }));
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);

    let cleanupBattery: (() => void) | null = null;
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (ev: string, fn: () => void) => void;
        removeEventListener: (ev: string, fn: () => void) => void;
      }>;
    };
    if (typeof nav.getBattery === 'function') {
      void nav
        .getBattery()
        .then((bat) => {
          const sync = () =>
            setDeviceInfo((prev) => ({
              ...prev,
              batteryPct: Math.round(bat.level * 100),
              charging: Boolean(bat.charging),
            }));
          sync();
          bat.addEventListener('levelchange', sync);
          bat.addEventListener('chargingchange', sync);
          cleanupBattery = () => {
            bat.removeEventListener('levelchange', sync);
            bat.removeEventListener('chargingchange', sync);
          };
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
      cleanupBattery?.();
    };
  }, []);

  const loadHeadlines = useCallback(async () => {
    setNewsLoading(true);
    try {
      const res = await fetchLiveNews({ category: 'top', lang: language });
      setArticles(res.items.slice(0, 4));
    } catch {
      // Keep previous headlines silently
    } finally {
      setNewsLoading(false);
    }
  }, [language]);

  useEffect(() => {
    void loadHeadlines();
  }, [loadHeadlines]);

  useEffect(() => {
    let active = true;
    const loadWx = (lat?: number, lon?: number, label?: string) => {
      setWeatherLoading(true);
      void fetchLiveWeather({ lat, lon, locationLabel: label })
        .then((res) => {
          if (active) setWeather(res);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setWeatherLoading(false);
        });
    };
    loadWx();
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (active) {
            loadWx(pos.coords.latitude, pos.coords.longitude, language === 'bn' ? 'বর্তমান অবস্থান' : 'Current Location');
          }
        },
        () => {},
        { timeout: 3500, maximumAge: 600000 },
      );
    }
    return () => {
      active = false;
    };
  }, [language]);

  const stopScreenShare = useCallback(() => {
    if (screenFrameTimerRef.current !== null) {
      window.clearInterval(screenFrameTimerRef.current);
      screenFrameTimerRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    if (screenVideoRef.current) {
      screenVideoRef.current.srcObject = null;
    }
    setScreenActive(false);
  }, []);

  useEffect(() => {
    return () => stopScreenShare();
  }, [stopScreenShare]);

  const startScreenShare = async () => {
    setMediaError(null);
    if (screenActive) {
      stopScreenShare();
      return;
    }
    if (typeof navigator.mediaDevices?.getDisplayMedia !== 'function') {
      setMediaError(
        language === 'bn'
          ? 'এই ব্রাউজারে স্ক্রিন শেয়ার সমর্থিত নয় (ডেস্কটপ Chrome ব্যবহার করুন)।'
          : 'Screen sharing is not supported in this browser.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 10 },
        audio: false,
      });
      screenStreamRef.current = stream;
      setScreenActive(true);
      const track = stream.getVideoTracks()[0];
      if (track) {
        track.addEventListener('ended', stopScreenShare);
      }
      window.setTimeout(() => {
        if (screenVideoRef.current) {
          screenVideoRef.current.srcObject = stream;
          void screenVideoRef.current.play().catch(() => {});
        }
      }, 60);

      if (onSendScreenFrame) {
        screenFrameTimerRef.current = window.setInterval(() => {
          const v = screenVideoRef.current;
          if (!v || v.videoWidth === 0) return;
          const off = document.createElement('canvas');
          const ratio = Math.min(1, 640 / v.videoWidth);
          off.width = Math.round(v.videoWidth * ratio);
          off.height = Math.round(v.videoHeight * ratio);
          const ctx = off.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(v, 0, 0, off.width, off.height);
          const jpeg = off.toDataURL('image/jpeg', 0.65).split(',')[1];
          if (jpeg) onSendScreenFrame(jpeg);
        }, 1800);
      }
    } catch {
      setMediaError(
        language === 'bn'
          ? 'স্ক্রিন শেয়ার বাতিল হয়েছে।'
          : 'Screen share cancelled.',
      );
    }
  };

  const captureScreenSnapshot = () => {
    const v = screenVideoRef.current;
    if (!v || v.videoWidth === 0 || !onAskWithScreenPhoto) return;
    const off = document.createElement('canvas');
    const ratio = Math.min(1, 960 / v.videoWidth);
    off.width = Math.round(v.videoWidth * ratio);
    off.height = Math.round(v.videoHeight * ratio);
    const ctx = off.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, off.width, off.height);
    onAskWithScreenPhoto(off.toDataURL('image/jpeg', 0.8));
  };

  const handleListenNews = async () => {
    if (speakingNews) {
      stopSpeaking();
      setSpeakingNews(false);
      return;
    }
    if (articles.length === 0) return;
    unlockAudioPlayback();
    setSpeakingNews(true);
    try {
      const joined = articles
        .slice(0, 4)
        .map((a, i) => `${i + 1}. ${a.title}`)
        .join('. ');
      await speakAssistantReply(
        language === 'bn' ? `আজকের শীর্ষ শিরোনামগুলো হলো: ${joined}` : `Top headlines: ${joined}`,
        { language },
      );
    } catch {
      // ignore playback rejection
    } finally {
      setSpeakingNews(false);
    }
  };

  const timeFormatted = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const dateFormatted = now.toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="space-y-3 h-full flex flex-col">
      {/* 1. MEDIA LINK (Live Camera + Screen Share) */}
      <section className="rounded-2xl border border-cyan-500/25 bg-[#05101F]/95 p-3.5 text-white space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-cyan-200">
            {language === 'bn' ? 'মিডিয়া লিংক' : 'Media Link'}
          </h3>
          {(screenActive || isCameraOpen) && (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-rose-300">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              Live
            </span>
          )}
        </div>

        <div className="relative rounded-xl border border-cyan-500/20 bg-[#020812] h-28 overflow-hidden flex items-center justify-center">
          {screenActive ? (
            <>
              <video
                ref={screenVideoRef}
                muted
                playsInline
                autoPlay
                className="w-full h-full object-cover"
              />
              {onAskWithScreenPhoto && (
                <button
                  type="button"
                  onClick={captureScreenSnapshot}
                  className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-[#05101F]/90 border border-cyan-400/50 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/20 flex items-center gap-1"
                >
                  <Send className="w-3 h-3" />
                  {language === 'bn' ? 'জিজ্ঞাসা' : 'Ask'}
                </button>
              )}
            </>
          ) : (
            <div className="text-center px-3 space-y-1">
              <p className="text-[11px] text-slate-400 font-medium">
                {isCameraOpen
                  ? language === 'bn'
                    ? 'ক্যামেরা প্যানেল উপরে চালু আছে'
                    : 'Camera feed active above'
                  : language === 'bn'
                    ? 'কোনো লাইভ ফিড চালু নেই'
                    : 'Feed standing by'}
              </p>
              <p className="text-[10px] text-slate-500">
                {language === 'bn' ? 'ক্যামেরা বা স্ক্রিন শেয়ার করুন' : 'Share camera or screen'}
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleCamera}
            className={`min-h-[36px] px-2.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              isCameraOpen
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                : 'border-cyan-500/25 bg-white/[0.04] hover:bg-white/[0.08] text-slate-200'
            }`}
          >
            <Camera className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>{language === 'bn' ? 'ক্যামেরা' : 'Camera'}</span>
          </button>

          <button
            type="button"
            onClick={() => void startScreenShare()}
            className={`min-h-[36px] px-2.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              screenActive
                ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                : 'border-cyan-500/25 bg-white/[0.04] hover:bg-white/[0.08] text-slate-200'
            }`}
          >
            {screenActive ? (
              <Square className="w-3.5 h-3.5 text-rose-300 shrink-0" />
            ) : (
              <Monitor className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            )}
            <span>{screenActive ? (language === 'bn' ? 'বন্ধ' : 'Stop') : (language === 'bn' ? 'স্ক্রিন' : 'Screen')}</span>
          </button>
        </div>

        {mediaError && <p className="text-[10px] text-rose-400">{mediaError}</p>}
      </section>

      {/* 2. TODAY HEADLINES */}
      <section className="rounded-2xl border border-cyan-500/25 bg-[#05101F]/95 p-3.5 text-white space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenFullNews}
            className="text-xs font-semibold tracking-wide text-cyan-200 hover:text-cyan-100 flex items-center gap-1.5"
          >
            <Newspaper className="w-3.5 h-3.5 text-cyan-300" />
            {language === 'bn' ? 'আজকের শিরোনাম' : 'Today Headlines'}
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void handleListenNews()}
              disabled={articles.length === 0}
              aria-label="Listen headlines"
              className="h-7 w-7 rounded-lg border border-cyan-500/20 text-cyan-300 hover:bg-cyan-500/15 flex items-center justify-center disabled:opacity-40"
            >
              {speakingNews ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => void loadHeadlines()}
              aria-label="Refresh headlines"
              className="h-7 w-7 rounded-lg border border-cyan-500/20 text-cyan-300 hover:bg-cyan-500/15 flex items-center justify-center"
            >
              <RefreshCw className={`w-3 h-3 ${newsLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {newsLoading && articles.length === 0 ? (
          <div className="space-y-2 py-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-3 rounded bg-white/10 animate-pulse" />
            ))}
          </div>
        ) : articles.length === 0 ? (
          <p className="text-[11px] text-slate-400">
            {language === 'bn' ? 'সংবাদ লোড করা যায়নি।' : 'Headlines unavailable.'}
          </p>
        ) : (
          <ul className="space-y-2 divide-y divide-white/5">
            {articles.map((art, i) => (
              <li key={`${art.url}-${i}`} className="pt-2 first:pt-0">
                <a
                  href={art.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start justify-between gap-2 text-[11px] text-slate-200 hover:text-cyan-200 leading-snug"
                >
                  <span className="line-clamp-2">{art.title}</span>
                  <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-cyan-300 shrink-0 mt-0.5" />
                </a>
                {art.source && (
                  <p className="text-[10px] text-slate-500 mt-0.5 truncate">{art.source}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. LOCAL TIME + REAL WEATHER + DEVICE */}
      <section className="rounded-2xl border border-cyan-500/25 bg-[#05101F]/95 p-3.5 text-white space-y-3 mt-auto">
        <div>
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>{language === 'bn' ? 'স্থানীয় সময়' : 'Local Time'}</span>
            <span className="truncate max-w-[130px]">
              {weather?.locationLabel || 'Dhaka, BD'}
            </span>
          </div>
          <p className="text-2xl font-bold tracking-tight tabular-nums font-mono text-white mt-0.5">
            {timeFormatted}
          </p>
          <p className="text-[11px] text-cyan-200/80">{dateFormatted}</p>
        </div>

        {/* Real 3-day Weather Forecast */}
        <div className="pt-2.5 border-t border-cyan-500/15 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-300 font-medium">
              <CloudSun className="w-3.5 h-3.5 text-amber-300" />
              {language === 'bn' ? 'আবহাওয়া' : 'Weather'}
            </span>
            {weather && (
              <span className="text-cyan-200 font-mono tabular-nums">
                {weather.currentTempC}°C · {language === 'bn' ? weather.conditionBn : weather.conditionEn}
              </span>
            )}
          </div>

          {weatherLoading && !weather ? (
            <div className="h-12 rounded-lg bg-white/5 animate-pulse" />
          ) : weather && weather.days.length > 0 ? (
            <div className="grid grid-cols-3 gap-1.5 text-center">
              {weather.days.map((d) => (
                <div
                  key={d.date}
                  className="rounded-lg bg-white/[0.03] border border-white/5 px-1.5 py-1.5"
                >
                  <p className="text-[9px] text-slate-400 truncate">{d.label}</p>
                  <p className="text-xs font-bold tabular-nums font-mono text-white mt-0.5">
                    {d.maxTempC}°C
                  </p>
                  <p className="text-[9px] text-slate-500 tabular-nums font-mono">
                    {d.minTempC}°
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Real Browser Hardware Info (only real exposed navigator fields) */}
        <div className="pt-2.5 border-t border-cyan-500/15 space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">{language === 'bn' ? 'সংযোগ' : 'Network'}</span>
            <span className={deviceInfo.online ? 'text-emerald-300 font-medium' : 'text-rose-400 font-medium'}>
              {deviceInfo.online ? (language === 'bn' ? 'অনলাইন' : 'Online') : (language === 'bn' ? 'অফলাইন' : 'Offline')}
            </span>
          </div>
          {deviceInfo.cores && (
            <div className="flex items-center justify-between">
              <span className="text-slate-400">{language === 'bn' ? 'CPU কোর' : 'CPU Cores'}</span>
              <span className="font-mono tabular-nums text-cyan-200">{deviceInfo.cores}</span>
            </div>
          )}
          {deviceInfo.memoryGb && (
            <div className="flex items-center justify-between">
              <span className="text-slate-400">{language === 'bn' ? 'ডিভাইস RAM' : 'Device RAM'}</span>
              <span className="font-mono tabular-nums text-amber-200">{deviceInfo.memoryGb} GB</span>
            </div>
          )}
          {deviceInfo.batteryPct !== null && (
            <div className="flex items-center justify-between">
              <span className="text-slate-400">{language === 'bn' ? 'ব্যাটারি' : 'Battery'}</span>
              <span className="font-mono tabular-nums text-emerald-200">
                {deviceInfo.batteryPct}%{deviceInfo.charging ? ' ⚡' : ''}
              </span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
