import React from 'react';
import { Globe } from 'lucide-react';
import { Language } from '../types';

export const ETLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C8102E] to-[#9B0B23] text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 16V8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v8" />
          <path d="M3 12h18" />
          <circle cx="7" cy="17.5" r="1.5" fill="currentColor" />
          <circle cx="17" cy="17.5" r="1.5" fill="currentColor" />
          <path d="M5 16h14v2a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-2z" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8102E]">
            Emirates Transport
          </div>
          <div className="text-[10px] font-medium text-slate-500">
            مواصلات الإمارات · Smart Bus
          </div>
        </div>
      )}
    </div>
  );
};

export const LanguagePill: React.FC<{
  lang: Language;
  onChange: (lang: Language) => void;
  onOpenFullSelector?: () => void;
  dark?: boolean;
}> = ({ lang, onChange, onOpenFullSelector, dark = false }) => {
  const langs: Language[] = ['EN', 'AR', 'UR'];
  const nextLang = () => {
    if (onOpenFullSelector) {
      onOpenFullSelector();
      return;
    }
    const idx = langs.indexOf(lang);
    onChange(langs[(idx + 1) % langs.length]);
  };

  return (
    <button
      type="button"
      onClick={nextLang}
      title="Switch language (EN / AR / UR)"
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
        dark
          ? 'bg-white/15 text-white hover:bg-white/25'
          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
      }`}
    >
      <Globe className="h-3.5 w-3.5" />
      <span>{lang}</span>
    </button>
  );
};
