import { useRef, useState, type PointerEvent } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, Mic, MicOff, X } from 'lucide-react';
import { AssistantAvatar, type HologramVoiceStatus } from './AssistantAvatar';
import type { AvatarGender, LanguageCode } from '../types';

interface ArcherFloatingBubbleProps {
  open: boolean;
  language: LanguageCode;
  assistantName: string;
  gender: AvatarGender;
  voiceStatus: HologramVoiceStatus;
  audioLevel: number;
  lastReply: string | null;
  onToggleMic: () => void;
  onScrollDirection: (dir: 'down' | 'up') => void;
  onClose: () => void;
}

export function ArcherFloatingBubble({
  open,
  language,
  assistantName,
  gender,
  voiceStatus,
  audioLevel,
  lastReply,
  onToggleMic,
  onScrollDirection,
  onClose,
}: ArcherFloatingBubbleProps) {
  const [pos, setPos] = useState<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 210) : 24,
    y: 96,
  });
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  if (!open) return null;

  const isActive = voiceStatus !== 'idle';

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      sx: e.clientX,
      sy: e.clientY,
      ox: pos.x,
      oy: pos.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const nx = Math.max(12, Math.min(window.innerWidth - 196, dragRef.current.ox + (e.clientX - dragRef.current.sx)));
    const ny = Math.max(12, Math.min(window.innerHeight - 196, dragRef.current.oy + (e.clientY - dragRef.current.sy)));
    setPos({ x: nx, y: ny });
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  const openDesktopPip = async () => {
    const win = window as Window & {
      documentPictureInPicture?: {
        requestWindow: (opts: { width: number; height: number }) => Promise<Window>;
      };
    };
    if (!win.documentPictureInPicture) return;
    try {
      const pipWin = await win.documentPictureInPicture.requestWindow({ width: 260, height: 220 });
      pipWin.document.body.style.margin = '0';
      pipWin.document.body.style.background = '#030A16';
      pipWin.document.body.style.color = '#e0f2fe';
      pipWin.document.body.style.fontFamily = 'system-ui, sans-serif';
      pipWin.document.body.style.display = 'flex';
      pipWin.document.body.style.flexDirection = 'column';
      pipWin.document.body.style.alignItems = 'center';
      pipWin.document.body.style.justifyContent = 'center';
      pipWin.document.body.style.gap = '10px';
      pipWin.document.body.style.padding = '16px';
      const title = pipWin.document.createElement('div');
      title.textContent = assistantName;
      title.style.fontWeight = '700';
      title.style.fontSize = '15px';
      const msg = pipWin.document.createElement('div');
      msg.textContent =
        (lastReply || (language === 'bn' ? 'আমি প্রস্তুত — বলুন।' : 'Ready when you are.')).slice(0, 120);
      msg.style.fontSize = '12px';
      msg.style.textAlign = 'center';
      msg.style.color = '#bae6fd';
      pipWin.document.body.append(title, msg);
    } catch {
      // Ignore if PiP denied
    }
  };

  const supportsPip = typeof window !== 'undefined' && 'documentPictureInPicture' in window;

  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      className="fixed top-0 left-0 z-50 w-[184px] cursor-grab active:cursor-grabbing select-none touch-none"
    >
      {/* Reply tooltip */}
      <div className="mb-2 rounded-2xl border border-cyan-400/40 bg-[#051224]/95 backdrop-blur-md px-3 py-2 text-white shadow-xl">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[10px] font-bold tracking-wide text-cyan-300 truncate">
            {assistantName}
          </span>
          <span className="text-[9px] text-slate-400">
            {voiceStatus === 'listening'
              ? language === 'bn'
                ? 'শুনছি'
                : 'Listening'
              : voiceStatus === 'speaking'
                ? language === 'bn'
                  ? 'বলছি'
                  : 'Speaking'
                : language === 'bn'
                  ? 'প্রস্তুত'
                  : 'Ready'}
          </span>
        </div>
        <p className="text-[11px] text-slate-200 leading-snug line-clamp-2">
          {lastReply || (language === 'bn' ? 'বলুন: “স্ক্রল করো” বা যেকোনো কাজ।' : 'Say “scroll down” or any command.')}
        </p>
      </div>

      {/* Hologram orb + controls */}
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={onToggleMic}
          aria-label="Toggle floating voice"
          className="rounded-full p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <div className="w-24 h-24 rounded-full overflow-hidden">
            <AssistantAvatar
              size="lg"
              gender={gender}
              alt={assistantName}
              voiceStatus={voiceStatus}
              audioLevel={audioLevel}
            />
          </div>
        </button>

        <div className="flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-[#051224]/95 px-2.5 py-1.5 shadow-lg">
          <button
            type="button"
            onClick={onToggleMic}
            aria-label="Toggle microphone"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              isActive
                ? 'bg-cyan-400 text-[#020A16]'
                : 'bg-white/10 text-cyan-200 hover:bg-white/20'
            }`}
          >
            {isActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onScrollDirection('down')}
            aria-label="Scroll down"
            className="w-7 h-7 rounded-full bg-white/10 text-cyan-200 hover:bg-white/20 flex items-center justify-center"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onScrollDirection('up')}
            aria-label="Scroll up"
            className="w-7 h-7 rounded-full bg-white/10 text-cyan-200 hover:bg-white/20 flex items-center justify-center"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          {supportsPip && (
            <button
              type="button"
              onClick={() => void openDesktopPip()}
              aria-label="Pop out floating window"
              className="w-7 h-7 rounded-full bg-white/10 text-cyan-200 hover:bg-white/20 flex items-center justify-center"
            >
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close floating mode"
            className="w-7 h-7 rounded-full bg-rose-500/20 text-rose-200 hover:bg-rose-500/35 flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
