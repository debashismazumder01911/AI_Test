import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Bell,
  Box,
  Brain,
  Calendar,
  Check,
  CheckSquare,
  Copy,
  FileText,
  Layers,
  MessageCircle,
  Mic,
  MicOff,
  Newspaper,
  PhoneCall,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Square,
  Users,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { ArcherLiveInfoSidebar } from './ArcherLiveInfoSidebar';
import type { ArcherNodeDrawerTab } from './ArcherNodeDrawer';
import { ArcherWorkshopPanel } from './ArcherWorkshopPanel';
import { AssistantAvatar, type HologramVoiceStatus } from './AssistantAvatar';
import { GeminiComposerControls } from './GeminiComposerControls';
import { RichMessageContent } from './RichMessageContent';
import type { LiveVoiceStatus } from '../hooks/useLiveVoiceSession';
import {
  fetchDailyBriefing,
  speakAssistantReply,
  stopSpeaking,
  unlockAudioPlayback,
} from '../services/aiAssistantService';
import {
  getBrowserPermissionsSnapshot,
  requestAllWebPermissions,
  type PermissionCheckState,
} from '../utils/permissions';
import type {
  ActivityLog,
  ArcherBriefingData,
  ArcherSkillRule,
  ArcherSoulConfig,
  AssistantThinkingMode,
  AvatarGender,
  CalendarEvent,
  Conversation,
  ConversationMessage,
  GroundingSource,
  LanguageCode,
  MemoryItem,
  NavTab,
  NoteItem,
  PromptAttachment,
  ReminderItem,
  TaskItem,
  UserProfile,
  VoiceEngineMode,
} from '../types';

interface LiveVoiceProps {
  status: LiveVoiceStatus;
  isActive: boolean;
  alwaysOn: boolean;
  micLevel: number;
  liveUserText: string;
  liveAssistantText: string;
  liveError: string | null;
  onToggleLive: () => void;
  onToggleAlwaysOn: () => void;
  onSendVideoFrame?: (base64Jpeg: string) => void;
}

interface HomeDashboardProps {
  profile: UserProfile | null;
  userEmail: string;
  userName: string;
  language: LanguageCode;
  tasks: TaskItem[];
  reminders: ReminderItem[];
  events: CalendarEvent[];
  activities: ActivityLog[];
  conversations: Conversation[];
  messages: ConversationMessage[];
  notes: NoteItem[];
  memories: MemoryItem[];
  lastAssistantReply: string | null;
  lastReplySources?: GroundingSource[];
  attachments: PromptAttachment[];
  thinkingMode: AssistantThinkingMode;
  useSearch: boolean;
  avatarGender: AvatarGender;
  voiceMode: VoiceEngineMode;
  skills: ArcherSkillRule[];
  soul: ArcherSoulConfig;
  onChangeAvatarGender: (next: AvatarGender) => void;
  onChangeVoiceMode: (next: VoiceEngineMode) => void;
  onOpenNodeDrawer: (tab: ArcherNodeDrawerTab) => void;
  onOpenConsciousness: () => void;
  onToggleFloat: () => void;
  isFloatOpen: boolean;
  onAddAttachments: (next: PromptAttachment[]) => void;
  onRemoveAttachment: (id: string) => void;
  onChangeThinkingMode: (mode: AssistantThinkingMode) => void;
  onToggleSearch: () => void;
  liveVoice: LiveVoiceProps;
  isCameraOpen?: boolean;
  onOpenQuickDialer: () => void;
  onOpenQuickWhatsApp: () => void;
  googleContactsConnected?: boolean;
  googleContactsCount?: number;
  onConnectGoogleContacts?: () => Promise<void>;
  onOpenLiveNews?: () => void;
  onToggleLiveVision?: () => void;
  onAskWithScreenPhoto?: (dataUrl: string) => void;
  onAllowAllPermissions: () => Promise<void>;
  onNavigate: (tab: NavTab) => void;
  onSendCommand: (text: string, inputMode: 'text' | 'voice') => Promise<string | null>;
  onToggleTask: (task: TaskItem) => Promise<void>;
  onToggleReminder: (reminder: ReminderItem) => Promise<void>;
  onQuickCreateTask?: (title: string) => Promise<void>;
  onQuickCreateReminder?: (title: string, remindAt: string) => Promise<void>;
}

function parseTimerFromText(raw: string): { minutes: number; label: string } | null {
  const normalized = raw.replace(/[\u09E6-\u09EF]/g, (ch) =>
    String(ch.charCodeAt(0) - 0x09e6),
  );
  const enMatch = normalized.match(/in\s+(\d{1,3})\s*(?:min|mins|minute|minutes)\b/i);
  const bnMatch = normalized.match(/(\d{1,3})\s*(?:মিনিট|মি\.)\s*(?:পর|পরে)/i);
  const match = enMatch || bnMatch;
  if (!match) return null;
  const mins = Math.max(1, Math.min(720, Number(match[1])));
  if (!Number.isFinite(mins)) return null;
  return { minutes: mins, label: raw.trim() };
}

export function HomeDashboard({
  profile,
  userName,
  language,
  tasks,
  reminders,
  events,
  activities,
  messages,
  notes,
  memories,
  lastAssistantReply,
  lastReplySources = [],
  attachments,
  thinkingMode,
  useSearch,
  avatarGender,
  voiceMode,
  skills,
  soul,
  onChangeAvatarGender,
  onChangeVoiceMode,
  onOpenNodeDrawer,
  onOpenConsciousness,
  onToggleFloat,
  isFloatOpen,
  onAddAttachments,
  onRemoveAttachment,
  onChangeThinkingMode,
  onToggleSearch,
  liveVoice,
  isCameraOpen = false,
  onOpenQuickDialer,
  onOpenQuickWhatsApp,
  googleContactsConnected = false,
  googleContactsCount = 0,
  onConnectGoogleContacts,
  onOpenLiveNews,
  onToggleLiveVision,
  onAskWithScreenPhoto,
  onAllowAllPermissions,
  onNavigate,
  onSendCommand,
  onToggleTask,
  onToggleReminder,
  onQuickCreateTask,
  onQuickCreateReminder,
}: HomeDashboardProps) {
  const assistantName = profile?.assistantName || 'Archer AI';
  const [commandText, setCommandText] = useState('');
  const [sending, setSending] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [micPerm, setMicPerm] = useState<PermissionCheckState>('granted');
  const [briefing, setBriefing] = useState<ArcherBriefingData | null>(null);

  const [dockTab, setDockTab] = useState<'workshop' | 'daily'>('workshop');
  const [sideTab, setSideTab] = useState<'voice' | 'notes'>('voice');
  const [quickTodo, setQuickTodo] = useState('');
  const [activeTimerToast, setActiveTimerToast] = useState<{ label: string; targetMs: number } | null>(null);
  const [timerRemainingSec, setTimerRemainingSec] = useState<number>(0);

  useEffect(() => {
    void getBrowserPermissionsSnapshot().then((snap) => setMicPerm(snap.microphone));
  }, [liveVoice.isActive]);

  useEffect(() => {
    let active = true;
    void fetchDailyBriefing({
      language,
      assistantName,
      userName: profile?.displayName || userName,
      tasks,
      reminders,
      events,
    })
      .then((data) => {
        if (active) setBriefing(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, assistantName]);

  useEffect(() => {
    if (!activeTimerToast) return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((activeTimerToast.targetMs - Date.now()) / 1000));
      setTimerRemainingSec(rem);
      if (rem === 0) {
        if (profile?.voiceEnabled !== false) {
          void speakAssistantReply(
            language === 'bn'
              ? `সময় হয়ে গেছে: ${activeTimerToast.label}`
              : `Timer finished: ${activeTimerToast.label}`,
            { language },
          ).catch(() => {});
        }
        window.setTimeout(() => setActiveTimerToast(null), 5000);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeTimerToast, language, profile?.voiceEnabled]);

  const submitCommand = useCallback(
    async (rawText: string, mode: 'text' | 'voice') => {
      const trimmed = rawText.trim();
      if (!trimmed && attachments.length === 0) return;

      // Support instant timer scheduling directly from chat too
      const timerHit = parseTimerFromText(trimmed);
      if (timerHit && /(রিমাইন্ডার|অ্যালার্ম|মনে\s*কর|timer|remind|off|shutdown|বন্ধ)/i.test(trimmed)) {
        setActiveTimerToast({
          label: timerHit.label.slice(0, 48),
          targetMs: Date.now() + timerHit.minutes * 60 * 1000,
        });
      }

      setSending(true);
      setErrorBanner(null);
      try {
        await onSendCommand(trimmed, mode);
        if (mode === 'text') setCommandText('');
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : String(err));
      } finally {
        setSending(false);
      }
    },
    [attachments.length, onSendCommand],
  );

  const handleQuickAddTodo = async (e: FormEvent) => {
    e.preventDefault();
    const val = quickTodo.trim();
    if (!val) return;
    setQuickTodo('');
    const timerHit = parseTimerFromText(val);
    if (timerHit) {
      const targetMs = Date.now() + timerHit.minutes * 60 * 1000;
      const targetStr = new Date(targetMs).toISOString().slice(0, 16).replace('T', ' ');
      setActiveTimerToast({ label: val, targetMs });
      if (onQuickCreateReminder) {
        await onQuickCreateReminder(val, targetStr);
        return;
      }
    }
    if (onQuickCreateTask) {
      await onQuickCreateTask(val);
    }
  };

  const handleSpeakReply = async (text: string) => {
    if (!text) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    try {
      await speakAssistantReply(text, { language });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    } finally {
      setSpeaking(false);
    }
  };

  const handleQuickAllowPermissions = async () => {
    unlockAudioPlayback();
    const snap = await requestAllWebPermissions();
    setMicPerm(snap.microphone);
    await onAllowAllPermissions();
  };

  const openTasks = tasks.filter((item) => item.status !== 'archived');
  const doneTodayCount = openTasks.filter((t) => t.status === 'completed').length;
  const todoCount = openTasks.filter((t) => t.status !== 'completed').length;
  const scheduledReminders = reminders.filter((r) => !r.isCompleted).slice(0, 3);
  const recentMessages = messages.slice(-10);
  const enabledSkillCount = skills.filter((s) => s.enabled).length;

  const hologramState: HologramVoiceStatus = sending
    ? 'thinking'
    : speaking
      ? 'speaking'
      : liveVoice.status;

  const hologramStatusLabel =
    hologramState === 'thinking'
      ? language === 'bn'
        ? 'চিন্তা করছি...'
        : 'Thinking...'
      : hologramState === 'connecting'
        ? language === 'bn'
          ? 'সংযুক্ত হচ্ছে...'
          : 'Connecting...'
        : hologramState === 'speaking'
          ? language === 'bn'
            ? `${assistantName} কথা বলছে`
            : `${assistantName} speaking`
          : hologramState === 'listening'
            ? language === 'bn'
              ? isCameraOpen
                ? 'লাইভ ভিশন ও ভয়েস সক্রিয়'
                : 'শুনছি — বলুন'
              : isCameraOpen
                ? 'Vision & Voice active'
                : 'Listening'
            : language === 'bn'
              ? 'কথা বলতে ক্লিক করুন'
              : 'Tap to talk';

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4">
      {/* Scheduled Timer Toast (like PC/Task countdown in video) */}
      {activeTimerToast && (
        <div className="fixed top-16 right-4 z-40 rounded-2xl border border-cyan-400/50 bg-[#051224]/95 backdrop-blur-md px-4 py-3 text-white shadow-xl flex items-center gap-3 max-w-xs">
          <span className="w-8 h-8 rounded-full border border-cyan-400/50 bg-cyan-500/15 text-cyan-200 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-cyan-200 truncate">
              {activeTimerToast.label}
            </p>
            <p className="text-xs font-mono tabular-nums text-white mt-0.5">
              {timerRemainingSec > 0
                ? `${formatTimer(timerRemainingSec)} remaining`
                : language === 'bn'
                  ? 'সম্পন্ন!'
                  : 'Scheduled done!'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTimerToast(null)}
            className="text-slate-400 hover:text-white text-xs"
            aria-label="Dismiss timer"
          >
            ×
          </button>
        </div>
      )}

      {/* Main 3-Column Archer AI Command HUD */}
      <div className="rounded-3xl border border-cyan-500/20 bg-[#020812] p-3 sm:p-4 shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* LEFT COLUMN: Media Link, Today Headlines, Local Time & Weather */}
          <div className="lg:col-span-3 order-2 lg:order-1">
            <ArcherLiveInfoSidebar
              language={language}
              isCameraOpen={isCameraOpen}
              onToggleCamera={() => {
                unlockAudioPlayback();
                onToggleLiveVision?.();
              }}
              onSendScreenFrame={liveVoice.onSendVideoFrame}
              onAskWithScreenPhoto={onAskWithScreenPhoto}
              onOpenFullNews={onOpenLiveNews}
            />
          </div>

          {/* CENTER COLUMN: Voice Mode Pills, Circuit Control Nodes + Avatar Stage, Workshop/Daily Dock */}
          <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col gap-3">
            {/* Top Mode Control Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#05101F] border border-cyan-500/25">
                <button
                  type="button"
                  onClick={() => {
                    onChangeVoiceMode('live');
                    if (!liveVoice.isActive) liveVoice.onToggleLive();
                  }}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold tracking-wide transition-colors whitespace-nowrap ${
                    voiceMode === 'live'
                      ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-400/55'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  Live
                </button>
                <button
                  type="button"
                  onClick={() => onChangeVoiceMode('beta')}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold tracking-wide transition-colors whitespace-nowrap ${
                    voiceMode === 'beta'
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-400/55'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  Voice Beta
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Male / Female Hologram Toggle */}
                <div className="flex items-center p-0.5 rounded-lg bg-[#05101F] border border-cyan-500/25 text-[10px]">
                  <button
                    type="button"
                    onClick={() => onChangeAvatarGender('male')}
                    className={`px-2 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                      avatarGender === 'male'
                        ? 'bg-cyan-500/25 text-cyan-100'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Male
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeAvatarGender('female')}
                    className={`px-2 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                      avatarGender === 'female'
                        ? 'bg-cyan-500/25 text-cyan-100'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Female
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onOpenConsciousness}
                  className="px-2.5 py-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-[10px] font-semibold whitespace-nowrap transition-colors"
                >
                  Consciousness
                </button>

                <button
                  type="button"
                  onClick={onToggleFloat}
                  className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-semibold whitespace-nowrap transition-colors ${
                    isFloatOpen
                      ? 'border-cyan-400 bg-cyan-500/25 text-cyan-100'
                      : 'border-cyan-500/30 bg-[#05101F] hover:bg-cyan-500/15 text-cyan-200'
                  }`}
                >
                  Float
                </button>
              </div>
            </div>

            {/* Control Nodes + SVG Circuit Traces + Holographic Avatar Frame */}
            <div className="relative rounded-2xl border border-cyan-500/25 bg-[#040D1B] p-3.5 sm:p-4 overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center relative z-10">
                {/* 4 AI Control Nodes */}
                <div className="sm:col-span-4 grid grid-cols-2 sm:grid-cols-1 gap-2">
                  {[
                    {
                      id: 'memory',
                      label: language === 'bn' ? 'মেমোরি' : 'Memory',
                      sub: `${memories.length}`,
                      icon: Brain,
                      border: 'border-sky-500/45 hover:bg-sky-500/15',
                      text: 'text-sky-200',
                      dot: 'bg-sky-400',
                      onClick: () => onNavigate('memory'),
                    },
                    {
                      id: 'skills',
                      label: language === 'bn' ? 'স্কিলস' : 'Skills',
                      sub: `${enabledSkillCount}`,
                      icon: Wand2,
                      border: 'border-orange-500/45 hover:bg-orange-500/15',
                      text: 'text-orange-200',
                      dot: 'bg-orange-400',
                      onClick: () => onOpenNodeDrawer('skills'),
                    },
                    {
                      id: 'soul',
                      label: language === 'bn' ? 'সোল' : 'Soul',
                      sub: soul.displayLabel.split(' ')[0],
                      icon: Sparkles,
                      border: 'border-emerald-500/45 hover:bg-emerald-500/15',
                      text: 'text-emerald-200',
                      dot: 'bg-emerald-400',
                      onClick: () => onOpenNodeDrawer('soul'),
                    },
                    {
                      id: 'settings',
                      label: language === 'bn' ? 'সেটিংস' : 'Setting',
                      sub: language.toUpperCase(),
                      icon: Settings,
                      border: 'border-violet-500/45 hover:bg-violet-500/15',
                      text: 'text-violet-200',
                      dot: 'bg-violet-400',
                      onClick: () => onNavigate('settings'),
                    },
                  ].map((node) => {
                    const Icon = node.icon;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={node.onClick}
                        className={`min-h-[42px] px-3 py-2 rounded-xl border bg-[#051224]/90 transition-colors flex items-center justify-between gap-2 text-left ${node.border}`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Icon className={`w-3.5 h-3.5 shrink-0 ${node.text}`} />
                          <span className={`text-xs font-bold tracking-wide truncate ${node.text}`}>
                            {node.label}
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] font-mono tabular-nums text-slate-400">
                            {node.sub}
                          </span>
                          <span className={`w-1.5 h-1.5 rounded-full ${node.dot}`} />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Decorative SVG Circuit Connector Traces (Desktop/Tablet) */}
                <div className="hidden sm:flex sm:col-span-1 items-center justify-center -mx-4 pointer-events-none">
                  <svg viewBox="0 0 60 210" className="w-full h-[196px]" fill="none">
                    <path d="M0 24 L26 24 L38 68 L60 68" stroke="#38bdf8" strokeWidth="1.6" strokeOpacity="0.8" />
                    <path d="M0 78 L24 78 L34 94 L60 94" stroke="#fb923c" strokeWidth="1.6" strokeOpacity="0.85" />
                    <path d="M0 132 L24 132 L34 116 L60 116" stroke="#34d399" strokeWidth="1.6" strokeOpacity="0.85" />
                    <path d="M0 186 L26 186 L38 142 L60 142" stroke="#a78bfa" strokeWidth="1.6" strokeOpacity="0.8" />
                    <circle cx="58" cy="68" r="2.2" fill="#38bdf8" />
                    <circle cx="58" cy="94" r="2.2" fill="#fb923c" />
                    <circle cx="58" cy="116" r="2.2" fill="#34d399" />
                    <circle cx="58" cy="142" r="2.2" fill="#a78bfa" />
                  </svg>
                </div>

                {/* Central Holographic Avatar Stage */}
                <div className="sm:col-span-7 flex flex-col items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudioPlayback();
                      liveVoice.onToggleLive();
                    }}
                    aria-label={liveVoice.isActive ? `Stop ${assistantName}` : `Talk to ${assistantName}`}
                    className="w-full h-[225px] sm:h-[238px] rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <AssistantAvatar
                      size="stage"
                      variant="frame"
                      gender={avatarGender}
                      alt={assistantName}
                      voiceStatus={hologramState}
                      audioLevel={liveVoice.micLevel}
                    />
                  </button>

                  <div className="w-full flex items-center justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{assistantName}</p>
                      <p className="text-[11px] text-cyan-300 truncate">{hologramStatusLabel}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {liveVoice.isActive || speaking ? (
                        <button
                          type="button"
                          onClick={() => {
                            stopSpeaking();
                            setSpeaking(false);
                            if (liveVoice.isActive) liveVoice.onToggleLive();
                          }}
                          className="min-h-[34px] px-3 rounded-lg bg-rose-500/20 border border-rose-400/60 text-rose-200 hover:bg-rose-500/30 text-[11px] font-bold flex items-center gap-1.5"
                        >
                          <Square className="w-3 h-3 fill-current" />
                          <span>Stop AI</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            unlockAudioPlayback();
                            liveVoice.onToggleLive();
                          }}
                          className="min-h-[34px] px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#020A16] text-[11px] font-bold flex items-center gap-1.5"
                        >
                          <Mic className="w-3.5 h-3.5" />
                          <span>{language === 'bn' ? 'কথা বলুন' : 'Talk'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Center Dock: Workshop (3D) | Daily Update */}
            <section className="rounded-2xl border border-cyan-500/25 bg-[#05101F]/95 p-3.5 text-white flex-1 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 border-b border-cyan-500/15 pb-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDockTab('workshop')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      dockTab === 'workshop'
                        ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/50'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    {language === 'bn' ? 'ওয়ার্কশপ' : 'Workshop'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDockTab('daily')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      dockTab === 'daily'
                        ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/50'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    {language === 'bn' ? 'ডেইলি আপডেট' : 'Daily Update'}
                  </button>
                </div>

                {briefing && (
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudioPlayback();
                      void handleSpeakReply(`${briefing.greeting}. ${briefing.briefing}`);
                    }}
                    className="text-[11px] text-cyan-300 hover:text-cyan-100 flex items-center gap-1 whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{language === 'bn' ? 'ব্রিফিং' : 'Briefing'}</span>
                  </button>
                )}
              </div>

              {dockTab === 'workshop' ? (
                <ArcherWorkshopPanel language={language} />
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    {/* Scheduled + To-Do List */}
                    <div className="md:col-span-8 space-y-2.5">
                      <div>
                        <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase mb-1.5">
                          {language === 'bn' ? 'শিডিউল করা রিমাইন্ডার' : 'Scheduled'}
                        </p>
                        {scheduledReminders.length === 0 ? (
                          <p className="text-[11px] text-slate-500">
                            {language === 'bn'
                              ? 'কিছু নির্ধারিত নেই। নিচে লিখুন “Drink water in 20 minutes”।'
                              : 'Nothing scheduled. Type “Drink water in 20 minutes” below.'}
                          </p>
                        ) : (
                          <ul className="space-y-1.5">
                            {scheduledReminders.map((rem) => (
                              <li
                                key={rem.id}
                                className="rounded-lg bg-white/[0.03] border border-cyan-500/15 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="truncate text-slate-100">{rem.title}</span>
                                <button
                                  type="button"
                                  onClick={() => void onToggleReminder(rem)}
                                  className="text-[10px] text-cyan-300 hover:underline shrink-0 tabular-nums"
                                >
                                  {rem.remindAt.slice(11, 16) || 'Done'}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase mb-1.5">
                          {language === 'bn' ? 'টু-ডু তালিকা' : 'To-Do'}
                        </p>
                        {openTasks.length === 0 ? (
                          <p className="text-[11px] text-slate-500">
                            {language === 'bn' ? 'কোনো কাজ বাকি নেই।' : 'No pending tasks.'}
                          </p>
                        ) : (
                          <ul className="space-y-1.5 max-h-[135px] overflow-y-auto pr-1">
                            {openTasks.slice(0, 5).map((task) => {
                              const done = task.status === 'completed';
                              return (
                                <li
                                  key={task.id}
                                  className="rounded-lg bg-white/[0.03] border border-white/5 px-2.5 py-1.5 flex items-center gap-2.5"
                                >
                                  <button
                                    type="button"
                                    onClick={() => void onToggleTask(task)}
                                    aria-label={`Toggle ${task.title}`}
                                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                      done
                                        ? 'bg-cyan-400 border-cyan-300 text-[#020A16]'
                                        : 'border-slate-500 hover:border-cyan-400'
                                    }`}
                                  >
                                    {done && <Check className="w-3 h-3" />}
                                  </button>
                                  <span
                                    className={`text-xs truncate flex-1 ${
                                      done ? 'line-through text-slate-500' : 'text-slate-100'
                                    }`}
                                  >
                                    {task.title}
                                  </span>
                                  <span className="text-[10px] text-slate-400 shrink-0">
                                    {task.priority}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </div>

                    {/* Right Mini Telemetry Ring: NEXT */}
                    <div className="md:col-span-4 rounded-xl border border-cyan-500/20 bg-[#020A16] p-3 flex flex-col items-center justify-between text-center gap-2">
                      <div className="w-20 h-20 rounded-full border-2 border-cyan-500/35 flex flex-col items-center justify-center">
                        <span className="text-[10px] text-cyan-300 font-semibold">NEXT</span>
                        <span className="text-[11px] text-slate-200 font-mono tabular-nums mt-0.5 px-1 truncate max-w-full">
                          {scheduledReminders[0]?.remindAt?.slice(11, 16) ||
                            (events[0]?.startTime?.slice(11, 16) || '—')}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 w-full pt-2 border-t border-white/5 tabular-nums">
                        <div>
                          <p className="text-sm font-bold text-white">{todoCount}</p>
                          <p className="text-[9px] text-slate-400">to-do</p>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-emerald-300">{doneTodayCount}</p>
                          <p className="text-[9px] text-slate-400">done</p>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-cyan-300">{events.length}</p>
                          <p className="text-[9px] text-slate-400">events</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Natural-Language Add */}
                  <form onSubmit={(e) => void handleQuickAddTodo(e)} className="flex gap-2">
                    <input
                      type="text"
                      value={quickTodo}
                      maxLength={140}
                      onChange={(e) => setQuickTodo(e.target.value)}
                      placeholder={
                        language === 'bn'
                          ? 'কাজ বা টাইমার লিখুন (যেমন: ২০ মিনিট পর পানি খাব)...'
                          : 'Add a to-do or “Drink water in 20 minutes”...'
                      }
                      className="flex-1 min-h-[38px] px-3 rounded-xl border border-cyan-500/25 bg-[#020A16] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                    />
                    <button
                      type="submit"
                      disabled={!quickTodo.trim()}
                      className="min-h-[38px] px-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#020A16] text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {language === 'bn' ? 'যোগ' : 'Add'}
                    </button>
                  </form>
                </div>
              )}
            </section>
          </div>

          {/* RIGHT COLUMN: Voice Transcript / Notes Feed + Quick Actions + Composer */}
          <div className="lg:col-span-3 order-3 flex flex-col gap-3">
            <section className="rounded-2xl border border-cyan-500/25 bg-[#05101F]/95 p-3.5 text-white flex-1 flex flex-col min-h-[420px]">
              {/* Voice / Notes Tab Bar */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-cyan-500/15">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSideTab('voice')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      sideTab === 'voice'
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/45'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    Voice
                  </button>
                  <button
                    type="button"
                    onClick={() => setSideTab('notes')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      sideTab === 'notes'
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/45'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    Notes
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('chat')}
                  className="text-[10px] text-cyan-300 hover:underline whitespace-nowrap"
                >
                  {language === 'bn' ? 'সব চ্যাট' : 'Full chat'}
                </button>
              </div>

              {/* Feed Body */}
              {sideTab === 'voice' ? (
                <div className="flex-1 overflow-y-auto space-y-2.5 py-3 pr-1 max-h-[380px]">
                  {liveVoice.isActive && (liveVoice.liveUserText || liveVoice.liveAssistantText) && (
                    <div className="rounded-xl border border-cyan-400/40 bg-cyan-500/10 p-2.5 space-y-1 text-[11px]">
                      {liveVoice.liveUserText && (
                        <p className="text-slate-200">
                          <span className="font-semibold text-cyan-300">YOU: </span>
                          {liveVoice.liveUserText}
                        </p>
                      )}
                      {liveVoice.liveAssistantText && (
                        <p className="text-white">
                          <span className="font-semibold text-emerald-300">{assistantName}: </span>
                          {liveVoice.liveAssistantText}
                        </p>
                      )}
                    </div>
                  )}

                  {recentMessages.length === 0 && !lastAssistantReply ? (
                    <div className="py-8 text-center space-y-2">
                      <p className="text-xs text-slate-300 font-medium">
                        {language === 'bn'
                          ? `${assistantName} কথা বলার জন্য প্রস্তুত`
                          : `${assistantName} is standing by`}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {language === 'bn'
                          ? 'বলুন “স্ক্রল করো”, “আজকের খবর”, বা নিচে লিখুন।'
                          : 'Try “scroll down”, “today news”, or type below.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      {recentMessages.map((msg) => {
                        const isUser = msg.role === 'user';
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[92%] rounded-xl px-3 py-2 text-[11px] leading-relaxed ${
                                isUser
                                  ? 'bg-emerald-500/20 border border-emerald-400/35 text-emerald-50'
                                  : 'bg-white/[0.04] border border-cyan-500/20 text-slate-100'
                              }`}
                            >
                              {isUser ? (
                                <p>{msg.content}</p>
                              ) : (
                                <RichMessageContent
                                  content={msg.content}
                                  sources={lastReplySources}
                                  language={language}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {recentMessages.length === 0 && lastAssistantReply && (
                        <div className="rounded-xl bg-white/[0.04] border border-cyan-500/20 px-3 py-2 text-[11px] text-slate-100">
                          <RichMessageContent
                            content={lastAssistantReply}
                            sources={lastReplySources}
                            language={language}
                          />
                        </div>
                      )}
                    </>
                  )}

                  {activities[0] && (
                    <div className="pt-1 flex items-center justify-between text-[10px] text-slate-500">
                      <span className="truncate">Module: {activities[0].module}_action</span>
                      {lastAssistantReply && (
                        <span className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleSpeakReply(lastAssistantReply)}
                            aria-label="Listen last reply"
                            className="hover:text-cyan-300"
                          >
                            {speaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(lastAssistantReply).then(() => {
                                setCopiedReply(true);
                                window.setTimeout(() => setCopiedReply(false), 1500);
                              });
                            }}
                            aria-label="Copy last reply"
                            className="hover:text-cyan-300"
                          >
                            {copiedReply ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-2 py-3 pr-1 max-h-[380px]">
                  {notes.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">
                      {language === 'bn' ? 'কোনো নোট নেই।' : 'No saved notes yet.'}
                    </p>
                  ) : (
                    notes.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 space-y-1"
                      >
                        <p className="text-[11px] font-semibold text-cyan-200 flex items-center gap-1.5">
                          <FileText className="w-3 h-3 shrink-0" />
                          <span className="truncate">{n.title}</span>
                        </p>
                        <p className="text-[11px] text-slate-300 line-clamp-3 leading-snug">
                          {n.body}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Quick Device & Calling Actions */}
              <div className="grid grid-cols-2 gap-1.5 pb-2.5 pt-2 border-t border-cyan-500/15">
                <button
                  type="button"
                  onClick={() => {
                    unlockAudioPlayback();
                    onOpenQuickDialer();
                  }}
                  className="min-h-[34px] px-2 rounded-lg border border-cyan-500/25 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-100 text-[10px] font-semibold flex items-center justify-center gap-1"
                >
                  <PhoneCall className="w-3 h-3 text-cyan-300 shrink-0" />
                  <span>{language === 'bn' ? 'ডায়ালার' : 'Dialer'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    unlockAudioPlayback();
                    onOpenQuickWhatsApp();
                  }}
                  className="min-h-[34px] px-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-100 text-[10px] font-semibold flex items-center justify-center gap-1"
                >
                  <MessageCircle className="w-3 h-3 text-emerald-300 shrink-0" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    unlockAudioPlayback();
                    if (googleContactsConnected) onNavigate('memory');
                    else void onConnectGoogleContacts?.();
                  }}
                  className="min-h-[34px] px-2 rounded-lg border border-sky-500/25 bg-sky-500/10 hover:bg-sky-500/20 text-sky-100 text-[10px] font-semibold flex items-center justify-center gap-1"
                >
                  <Users className="w-3 h-3 text-sky-300 shrink-0" />
                  <span className="truncate">
                    {googleContactsConnected ? `Contacts (${googleContactsCount})` : 'Contacts'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    unlockAudioPlayback();
                    onOpenLiveNews?.();
                  }}
                  className="min-h-[34px] px-2 rounded-lg border border-cyan-500/25 bg-white/[0.04] hover:bg-cyan-500/15 text-slate-200 text-[10px] font-semibold flex items-center justify-center gap-1"
                >
                  <Newspaper className="w-3 h-3 text-cyan-300 shrink-0" />
                  <span>{language === 'bn' ? 'খবর' : 'News'}</span>
                </button>
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  unlockAudioPlayback();
                  void submitCommand(commandText, 'text');
                }}
                className="space-y-2"
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudioPlayback();
                      liveVoice.onToggleLive();
                    }}
                    aria-label="Toggle voice input"
                    className={`min-h-[38px] min-w-[38px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                      liveVoice.isActive
                        ? 'border-cyan-400 bg-cyan-500/25 text-cyan-100'
                        : 'border-cyan-500/25 bg-[#020A16] text-slate-300 hover:text-cyan-200'
                    }`}
                  >
                    {liveVoice.isActive ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  </button>
                  <input
                    type="text"
                    value={commandText}
                    maxLength={8000}
                    onChange={(e) => setCommandText(e.target.value)}
                    placeholder={
                      language === 'bn'
                        ? `${assistantName}-কে বলুন বা লিখুন...`
                        : `Type to ${assistantName}...`
                    }
                    className="flex-1 min-w-0 min-h-[38px] px-3 rounded-xl border border-cyan-500/25 bg-[#020A16] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                  />
                  <button
                    type="submit"
                    disabled={sending || (!commandText.trim() && attachments.length === 0)}
                    aria-label="Send message"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#020A16] flex items-center justify-center shrink-0 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

                <GeminiComposerControls
                  language={language}
                  attachments={attachments}
                  thinkingMode={thinkingMode}
                  useSearch={useSearch}
                  onAddAttachments={onAddAttachments}
                  onRemoveAttachment={onRemoveAttachment}
                  onChangeThinkingMode={onChangeThinkingMode}
                  onToggleSearch={onToggleSearch}
                />
              </form>

              {errorBanner && <p className="text-[11px] text-rose-400 mt-1.5">{errorBanner}</p>}
              {liveVoice.liveError && (
                <p className="text-[11px] text-rose-400 mt-1.5">{liveVoice.liveError}</p>
              )}

              {micPerm !== 'granted' && (
                <button
                  type="button"
                  onClick={() => void handleQuickAllowPermissions()}
                  className="mt-2 w-full min-h-[36px] px-3 rounded-xl border border-emerald-400/40 bg-emerald-500/10 text-emerald-200 text-[10px] font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-500/20"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{language === 'bn' ? 'মাইক ও ক্যামেরা চালু করুন' : 'Enable Mic & Camera'}</span>
                </button>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Compact Quick Jump Strip below HUD */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { tab: 'tasks' as NavTab, label: language === 'bn' ? 'কাজের তালিকা' : 'Tasks', count: openTasks.length, icon: CheckSquare },
          { tab: 'calendar' as NavTab, label: language === 'bn' ? 'ক্যালেন্ডার' : 'Calendar', count: events.length, icon: Calendar },
          { tab: 'memory' as NavTab, label: language === 'bn' ? 'মেমোরি' : 'Memory', count: memories.length, icon: Brain },
          { tab: 'chat' as NavTab, label: language === 'bn' ? 'পূর্ণ চ্যাট' : 'Chat Archive', count: messages.length, icon: Send },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.tab}
              type="button"
              onClick={() => onNavigate(card.tab)}
              className="px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-cyan-500/20 bg-white dark:bg-[#05101F] hover:border-cyan-400/60 transition-colors flex items-center justify-between text-left"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 text-cyan-500 dark:text-cyan-300 shrink-0" />
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {card.label}
                </span>
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-cyan-200/80">
                {card.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
