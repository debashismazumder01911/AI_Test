import { useEffect, useState } from 'react';
import maleHoloImg from '../assets/images/archer_male_holo_1798301811836.jpg';
import type { AvatarGender } from '../types';

export type HologramVoiceStatus = 'idle' | 'connecting' | 'listening' | 'speaking' | 'thinking';

interface AssistantAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'hero' | 'stage';
  gender?: AvatarGender;
  variant?: 'circle' | 'frame';
  alt?: string;
  voiceStatus?: HologramVoiceStatus;
  audioLevel?: number;
}

const HOLOGRAM_FEMALE_SRC = '/assets/aistudio/IMG_20261217_144705_123a0b01.jpg';

export function AssistantAvatar({
  size = 'md',
  gender = 'male',
  variant = 'circle',
  alt = 'Archer AI — Hologram Agent',
  voiceStatus = 'idle',
  audioLevel = 0,
}: AssistantAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [gender]);

  const isStage = size === 'stage' || variant === 'frame';
  const isHero = size === 'hero' || isStage;
  const isSpeaking = voiceStatus === 'speaking';
  const isListening = voiceStatus === 'listening';
  const isThinking = voiceStatus === 'thinking' || voiceStatus === 'connecting';

  const outerDims = isStage
    ? 'w-full h-full min-h-[210px] rounded-2xl'
    : size === 'hero'
      ? 'w-44 h-44 sm:w-52 sm:h-52 rounded-full'
      : size === 'lg'
        ? 'w-16 h-16 rounded-2xl'
        : size === 'sm'
          ? 'w-10 h-10 rounded-xl'
          : 'w-14 h-14 rounded-2xl';

  const normalizedAudio = Math.min(1, Math.max(0, audioLevel / 100));
  const auraOpacity = isSpeaking
    ? 0.72
    : isListening
      ? 0.36 + normalizedAudio * 0.44
      : isThinking
        ? 0.56
        : 0.28;
  const auraScale = isSpeaking ? 1.05 : isListening ? 1 + normalizedAudio * 0.06 : 1;

  const imgSrc = gender === 'female' ? HOLOGRAM_FEMALE_SRC : maleHoloImg;

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 select-none ${outerDims}`}>
      {/* Dynamic cyan holographic projection halo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-1.5 bg-cyan-400/25 blur-xl transition-transform duration-150 ${
          isStage ? 'rounded-2xl' : 'rounded-full'
        }`}
        style={{
          opacity: auraOpacity,
          transform: `scale(${auraScale})`,
        }}
      />

      {/* Orbital HUD rings for circular hero / lg sizes */}
      {!isStage && (isHero || size === 'lg') && (
        <svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          className={`pointer-events-none absolute -inset-2.5 w-[calc(100%+20px)] h-[calc(100%+20px)] ${
            isThinking ? 'text-sky-300' : 'text-cyan-400/70'
          }`}
        >
          <circle
            cx="100"
            cy="100"
            r="94"
            fill="none"
            stroke="currentColor"
            strokeWidth={isHero ? '1.3' : '1.8'}
            strokeDasharray="24 10 6 10"
            className="origin-center jeni-holo-ring-cw"
          />
          <circle
            cx="100"
            cy="100"
            r="86"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth={isHero ? '1' : '1.4'}
            strokeDasharray="10 14"
            className="origin-center jeni-holo-ring-ccw"
          />
        </svg>
      )}

      {/* Obsidian Holographic Projection Chamber */}
      <div
        className={`relative w-full h-full overflow-hidden bg-[#020814] border ${
          isSpeaking || isThinking
            ? 'border-cyan-300/85 shadow-[0_0_32px_rgba(34,211,238,0.38)]'
            : isListening
              ? 'border-cyan-400/65 shadow-[0_0_24px_rgba(6,182,212,0.28)]'
              : 'border-cyan-500/40 shadow-[0_0_18px_rgba(6,182,212,0.16)]'
        } ${isStage ? 'rounded-2xl' : size === 'hero' ? 'rounded-full' : outerDims}`}
      >
        {failed ? (
          <div
            className="w-full h-full flex items-center justify-center bg-gradient-to-b from-[#041428] to-[#020812] text-cyan-300"
            aria-label={alt}
          >
            <svg viewBox="0 0 64 64" className="w-2/3 h-2/3 jeni-holo-float" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="32" cy="23" r="10" />
              <path d="M14 54c0-9.94 8.06-18 18-18s18 8.06 18 18" />
            </svg>
          </div>
        ) : (
          <div
            className={`w-full h-full ${isSpeaking ? 'jeni-holo-speak' : 'jeni-holo-float'}`}
          >
            <img
              src={imgSrc}
              alt={alt}
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
              className={`w-full h-full ${
                gender === 'male'
                  ? 'object-cover object-center scale-[1.06]'
                  : 'object-cover object-[50%_15%] scale-[1.12]'
              }`}
            />
          </div>
        )}

        {/* Radial vignette mask */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isStage
              ? 'radial-gradient(ellipse at 50% 42%, rgba(2,8,20,0) 46%, rgba(2,8,20,0.58) 82%, rgba(2,8,20,0.94) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(3,10,22,0) 44%, rgba(3,10,22,0.65) 76%, rgba(3,10,22,0.98) 100%)',
          }}
        />

        {/* Subtle bottom fade */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#020814] via-[#020814]/75 to-transparent"
        />

        {/* Holographic horizontal scanlines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, rgba(34,211,238,0.48) 0px, rgba(34,211,238,0.48) 1px, transparent 1px, transparent 4px)',
          }}
        />

        {/* Animated scan beam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-cyan-300/25 to-transparent jeni-holo-scan"
        />

        {/* Stage corner brackets */}
        {isStage && (
          <>
            <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 border-cyan-300/75" />
            <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 border-cyan-300/75" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-2 border-l-2 border-cyan-300/75" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-2 border-r-2 border-cyan-300/75" />
          </>
        )}

        {/* Voice waveform bars at base of hologram */}
        {isHero && (isListening || isSpeaking || isThinking) && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-3 flex items-end justify-center gap-1 h-5"
          >
            {[0.45, 0.78, 1, 0.85, 0.6, 0.92, 0.5].map((weight, idx) => {
              const dynamicScale = isSpeaking
                ? 0.4 + weight * 0.6
                : isThinking
                  ? 0.35 + weight * 0.35
                  : Math.max(0.22, Math.min(1, normalizedAudio * (0.65 + weight * 0.7)));
              return (
                <span
                  key={idx}
                  className={`w-1 rounded-full bg-cyan-300 ${
                    isSpeaking || isThinking ? 'jeni-wave-bar' : 'transition-transform duration-75'
                  }`}
                  style={{
                    height: '18px',
                    transform: `scaleY(${dynamicScale})`,
                    animationDelay: `${idx * 90}ms`,
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
