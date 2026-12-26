import { useEffect, useRef } from 'react';
import { Mic, MicOff, X } from 'lucide-react';
import type { LiveVoiceStatus } from '../hooks/useLiveVoiceSession';
import type { LanguageCode } from '../types';

interface ArcherConsciousnessOverlayProps {
  open: boolean;
  language: LanguageCode;
  assistantName: string;
  voiceStatus: LiveVoiceStatus;
  micLevel: number;
  liveUserText: string;
  liveAssistantText: string;
  onToggleMic: () => void;
  onClose: () => void;
}

export function ArcherConsciousnessOverlay({
  open,
  language,
  assistantName,
  voiceStatus,
  micLevel,
  liveUserText,
  liveAssistantText,
  onToggleMic,
  onClose,
}: ArcherConsciousnessOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const levelRef = useRef(micLevel);
  const statusRef = useRef(voiceStatus);

  useEffect(() => {
    levelRef.current = micLevel;
  }, [micLevel]);

  useEffect(() => {
    statusRef.current = voiceStatus;
  }, [voiceStatus]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) * 0.001;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const cx = rect.width * 0.5;
      const cy = rect.height * 0.5;
      const baseR = Math.min(rect.width, rect.height) * 0.36;
      const status = statusRef.current;
      const energy =
        status === 'speaking'
          ? 0.6 + Math.sin(t * 9) * 0.25
          : Math.min(1, levelRef.current / 95);

      // Background ambient amber/crimson core glow
      const bgGrad = ctx.createRadialGradient(cx, cy, baseR * 0.05, cx, cy, baseR * 1.35);
      bgGrad.addColorStop(0, `rgba(255, 196, 38, ${0.42 + energy * 0.3})`);
      bgGrad.addColorStop(0.4, `rgba(234, 88, 12, ${0.22 + energy * 0.16})`);
      bgGrad.addColorStop(0.75, 'rgba(185, 28, 28, 0.08)');
      bgGrad.addColorStop(1, 'rgba(2, 4, 8, 0)');
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Concentric segmented radar rings
      const rings = [
        { r: 1.08, speed: 0.14, width: 3.5, segs: 16, gap: 0.16, color: '#f97316' },
        { r: 0.94, speed: -0.22, width: 5, segs: 10, gap: 0.22, color: '#fb923c' },
        { r: 0.8, speed: 0.32, width: 2.2, segs: 28, gap: 0.2, color: '#fbbf24' },
        { r: 0.64, speed: -0.45, width: 4, segs: 8, gap: 0.28, color: '#f59e0b' },
        { r: 0.48, speed: 0.6, width: 2.6, segs: 18, gap: 0.18, color: '#fde047' },
        { r: 0.3, speed: -0.8, width: 3.5, segs: 6, gap: 0.25, color: '#fef08a' },
      ];

      rings.forEach((ring, idx) => {
        const radius = baseR * ring.r * (1 + energy * (0.04 + idx * 0.01));
        const arcLen = (Math.PI * 2) / ring.segs;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * ring.speed);
        ctx.strokeStyle = ring.color;
        ctx.shadowColor = ring.color;
        ctx.shadowBlur = 12 + energy * 14;
        ctx.lineWidth = ring.width;
        for (let s = 0; s < ring.segs; s += 1) {
          const a0 = s * arcLen;
          const a1 = a0 + arcLen * (1 - ring.gap);
          ctx.beginPath();
          ctx.arc(0, 0, radius, a0, a1);
          ctx.stroke();
        }
        ctx.restore();
      });

      // Radial frequency ticks around the outer perimeter
      const tickCount = 64;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.05);
      for (let i = 0; i < tickCount; i += 1) {
        const ang = (i / tickCount) * Math.PI * 2;
        const wave = Math.abs(Math.sin(ang * 5 + t * 4.5));
        const len = 8 + wave * (14 + energy * 42);
        const r0 = baseR * 0.96;
        const r1 = r0 + len;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(251,191,36,0.75)' : 'rgba(239,68,68,0.55)';
        ctx.lineWidth = i % 4 === 0 ? 2 : 1.1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
        ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.restore();

      // Core blazing sphere
      const coreR = baseR * (0.14 + energy * 0.05);
      const coreGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, coreR * 1.6);
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.35, '#fef08a');
      coreGrad.addColorStop(0.7, '#f59e0b');
      coreGrad.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 1.6, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [open]);

  if (!open) return null;

  const active = voiceStatus !== 'idle';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#040302]/97 flex flex-col items-center justify-between p-5 sm:p-8 select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${assistantName} Consciousness Mode`}
    >
      <div className="w-full max-w-5xl flex items-center justify-between">
        <div>
          <p className="text-sm font-bold tracking-wide text-amber-300">
            {assistantName} · Consciousness
          </p>
          <p className="text-xs text-amber-100/60 mt-0.5">
            {voiceStatus === 'speaking'
              ? language === 'bn'
                ? 'কথা বলছে...'
                : 'Speaking...'
              : voiceStatus === 'listening'
                ? language === 'bn'
                  ? 'অনবরত শুনছি — সরাসরি বলুন'
                  : 'Listening — speak naturally'
                : voiceStatus === 'connecting'
                  ? language === 'bn'
                    ? 'সংযুক্ত হচ্ছে...'
                    : 'Connecting...'
                  : language === 'bn'
                    ? 'শুরু করতে নিচের মাইকে ট্যাপ করুন'
                    : 'Tap the orb or mic to begin'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Exit Consciousness mode"
          className="h-10 px-4 rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 text-xs font-semibold flex items-center gap-1.5"
        >
          <X className="w-4 h-4" />
          <span>{language === 'bn' ? 'বন্ধ করুন' : 'Exit'}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onToggleMic}
        aria-label={active ? 'Stop voice' : 'Start voice'}
        className="relative flex-1 w-full max-w-2xl flex items-center justify-center focus:outline-none"
      >
        <canvas ref={canvasRef} className="w-full h-[360px] sm:h-[460px] block" />
      </button>

      <div className="w-full max-w-xl text-center space-y-3">
        {(liveUserText || liveAssistantText) && (
          <div className="space-y-1 text-sm">
            {liveUserText && (
              <p className="text-amber-100/75 truncate">
                {language === 'bn' ? 'আপনি: ' : 'You: '}
                {liveUserText}
              </p>
            )}
            {liveAssistantText && (
              <p className="text-amber-200 font-medium line-clamp-2">{liveAssistantText}</p>
            )}
          </div>
        )}

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onToggleMic}
            className={`min-h-[46px] px-6 rounded-2xl text-sm font-bold flex items-center gap-2 transition-colors ${
              active
                ? 'bg-amber-500 hover:bg-amber-400 text-[#120802]'
                : 'border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-100'
            }`}
          >
            {active ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>
              {active
                ? language === 'bn'
                  ? 'ভয়েস থামান'
                  : 'Pause Voice'
                : language === 'bn'
                  ? 'কথা শুরু করুন'
                  : 'Start Talking'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
