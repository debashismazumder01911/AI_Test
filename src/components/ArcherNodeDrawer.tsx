import { useState, type FormEvent } from 'react';
import { Check, Plus, Sparkles, Trash2, Wand2, X } from 'lucide-react';
import type { ArcherSkillRule, ArcherSoulConfig, LanguageCode } from '../types';

export type ArcherNodeDrawerTab = 'skills' | 'soul';

interface ArcherNodeDrawerProps {
  openTab: ArcherNodeDrawerTab | null;
  language: LanguageCode;
  skills: ArcherSkillRule[];
  soul: ArcherSoulConfig;
  onChangeTab: (tab: ArcherNodeDrawerTab) => void;
  onClose: () => void;
  onAddSkill: (title: string, instruction: string) => void;
  onToggleSkill: (id: string) => void;
  onDeleteSkill: (id: string) => void;
  onUpdateSoul: (next: ArcherSoulConfig) => void;
}

export const SOUL_PRESETS: Array<{
  id: ArcherSoulConfig['presetId'];
  bnLabel: string;
  enLabel: string;
  descBn: string;
  descEn: string;
  instruction: string;
}> = [
  {
    id: 'warm_companion',
    bnLabel: 'আন্তরিক সঙ্গী',
    enLabel: 'Warm Companion',
    descBn: 'বন্ধুসুলভ, যত্নশীল ও স্বাভাবিক বাংলায় কথা বলে',
    descEn: 'Warm, empathetic, natural everyday conversational tone',
    instruction:
      'Be warm, friendly, caring, and conversational like a trusted companion. Speak naturally without stiffness.',
  },
  {
    id: 'executive_strategist',
    bnLabel: 'এক্সিকিউটিভ অ্যাসিস্ট্যান্ট',
    enLabel: 'Executive Assistant',
    descBn: 'দ্রুত, সুসংগঠিত ও কর্মমুখী উত্তর দেয়',
    descEn: 'Sharp, organized, action-first strategic assistant',
    instruction:
      'Act like a high-efficiency executive assistant. Prioritize clarity, deadlines, next actions, and brief crisp replies.',
  },
  {
    id: 'concise_engineer',
    bnLabel: 'ইঞ্জিনিয়ার ও কোডার',
    enLabel: 'Senior Engineer',
    descBn: 'প্রযুক্তিগত ও কোডিং সমস্যায় নিখুঁত সমাধান',
    descEn: 'Direct, precise technical and engineering reasoning',
    instruction:
      'Respond like a sharp senior software engineer. Skip fluff, show exact commands/code, and highlight edge cases clearly.',
  },
  {
    id: 'creative_mentor',
    bnLabel: 'ক্রিয়েটিভ মেন্টর',
    enLabel: 'Creative Mentor',
    descBn: 'নতুন আইডিয়া ও গল্প-লেখায় উৎসাহ জোগায়',
    descEn: 'Imaginative coach for writing, brainstorming & learning',
    instruction:
      'Think creatively, inspire fresh angles, explain complex topics through clear everyday examples, and stay encouraging.',
  },
];

export function ArcherNodeDrawer({
  openTab,
  language,
  skills,
  soul,
  onChangeTab,
  onClose,
  onAddSkill,
  onToggleSkill,
  onDeleteSkill,
  onUpdateSoul,
}: ArcherNodeDrawerProps) {
  const [skillTitle, setSkillTitle] = useState('');
  const [skillInstruction, setSkillInstruction] = useState('');
  const [customSoulDraft, setCustomSoulDraft] = useState(soul.instruction);

  if (!openTab) return null;

  const handleCreateSkill = (e: FormEvent) => {
    e.preventDefault();
    const t = skillTitle.trim();
    const ins = skillInstruction.trim();
    if (!t || !ins) return;
    onAddSkill(t, ins);
    setSkillTitle('');
    setSkillInstruction('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={openTab === 'skills' ? 'Archer Skills' : 'Archer Soul'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-cyan-500/35 bg-[#05101F] text-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeTab('skills')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                openTab === 'skills'
                  ? 'bg-orange-500/20 text-orange-200 border border-orange-400/50'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              {language === 'bn' ? 'স্কিলস' : 'Skills'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomSoulDraft(soul.instruction);
                onChangeTab('soul');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                openTab === 'soul'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/50'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {language === 'bn' ? 'সোল / আচরণ' : 'Soul'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {openTab === 'skills' ? (
            <>
              <p className="text-xs text-slate-300">
                {language === 'bn'
                  ? 'এখানে যা লিখবেন, Archer AI প্রতিটি উত্তর ও ভয়েস কলে সেই নিয়ম মেনে কাজ করবে।'
                  : 'Custom instructions defined here are automatically followed by Archer AI in chat and live voice.'}
              </p>

              <form onSubmit={handleCreateSkill} className="space-y-2.5">
                <input
                  type="text"
                  value={skillTitle}
                  maxLength={60}
                  onChange={(e) => setSkillTitle(e.target.value)}
                  placeholder={language === 'bn' ? 'স্কিলের নাম (যেমন: ইমেইল ফরম্যাট)' : 'Skill title (e.g., Reply brevity)'}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-cyan-500/25 bg-[#020A16] text-xs text-white focus:outline-none focus:ring-1 focus:ring-orange-400"
                />
                <textarea
                  value={skillInstruction}
                  maxLength={260}
                  rows={2}
                  onChange={(e) => setSkillInstruction(e.target.value)}
                  placeholder={
                    language === 'bn'
                      ? 'নির্দেশনা লিখুন (যেমন: সব সময় সংক্ষিপ্ত বুলেট পয়েন্টে উত্তর দিও)'
                      : 'Instruction (e.g., Always summarize long lists in 3 short bullet points)'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-cyan-500/25 bg-[#020A16] text-xs text-white focus:outline-none focus:ring-1 focus:ring-orange-400 resize-none"
                />
                <button
                  type="submit"
                  disabled={!skillTitle.trim() || !skillInstruction.trim()}
                  className="min-h-[38px] px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-[#020A16] text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {language === 'bn' ? 'স্কিল যুক্ত করুন' : 'Add Skill'}
                </button>
              </form>

              <div className="space-y-2 pt-2 border-t border-white/10">
                {skills.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    {language === 'bn' ? 'এখনো কোনো কাস্টম স্কিল যুক্ত করা হয়নি।' : 'No custom skills added yet.'}
                  </p>
                ) : (
                  skills.map((sk) => (
                    <div
                      key={sk.id}
                      className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 flex items-start justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSkill(sk.id)}
                        className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            sk.enabled
                              ? 'bg-orange-500 border-orange-400 text-[#020A16]'
                              : 'border-slate-600'
                          }`}
                        >
                          {sk.enabled && <Check className="w-3 h-3" />}
                        </span>
                        <span className="min-w-0">
                          <span className={`block text-xs font-semibold ${sk.enabled ? 'text-white' : 'text-slate-500 line-through'}`}>
                            {sk.title}
                          </span>
                          <span className="block text-[11px] text-slate-400 mt-0.5 leading-snug">
                            {sk.instruction}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSkill(sk.id)}
                        aria-label={`Delete ${sk.title}`}
                        className="text-slate-500 hover:text-rose-400 p-1 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-slate-300">
                {language === 'bn'
                  ? 'Archer AI-এর আচরণ ও ব্যক্তিত্ব এখান থেকে পরিবর্তন করুন।'
                  : "Customize Archer AI's core personality, speaking style, and behavior."}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SOUL_PRESETS.map((p) => {
                  const active = soul.presetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setCustomSoulDraft(p.instruction);
                        onUpdateSoul({
                          presetId: p.id,
                          displayLabel: language === 'bn' ? p.bnLabel : p.enLabel,
                          instruction: p.instruction,
                        });
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/15'
                          : 'border-white/10 bg-white/[0.03] hover:border-emerald-500/40'
                      }`}
                    >
                      <p className="text-xs font-semibold text-white">
                        {language === 'bn' ? p.bnLabel : p.enLabel}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        {language === 'bn' ? p.descBn : p.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                <label className="block text-xs font-medium text-emerald-200">
                  {language === 'bn' ? 'কাস্টম আচরণ নির্দেশনা' : 'Custom Behavior Prompt'}
                </label>
                <textarea
                  value={customSoulDraft}
                  rows={3}
                  maxLength={1000}
                  onChange={(e) => setCustomSoulDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-emerald-500/25 bg-[#020A16] text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-400 resize-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSoul({
                      presetId: 'custom',
                      displayLabel: language === 'bn' ? 'কাস্টম সোল' : 'Custom Soul',
                      instruction: customSoulDraft.trim(),
                    });
                    onClose();
                  }}
                  className="min-h-[38px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#020A16] text-xs font-bold"
                >
                  {language === 'bn' ? 'আচরণ সংরক্ষণ করুন' : 'Save Behavior'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
