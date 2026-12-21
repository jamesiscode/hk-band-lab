import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import type { Locale } from '../types/band';

export interface WelcomeNicknameModalProps {
  open: boolean;
  mandatory: boolean;
  locale: Locale;
  initialValue: string;
  onToggleLocale: () => void;
  onConfirm: (nickname: string) => void;
  onClose?: () => void;
}

const STARTER_CHIPS: Record<Locale, ReadonlyArray<{ emoji: string; label: string }>> = {
  en: [
    { emoji: '🐼', label: 'Panda Band' },
    { emoji: '🦁', label: 'Lion Cubs' },
    { emoji: '🌟', label: 'Harbour Stars' },
    { emoji: '🚋', label: 'Tram Jam' },
  ],
  zh: [
    { emoji: '🐼', label: '熊貓樂隊' },
    { emoji: '🦁', label: '醒獅寶寶' },
    { emoji: '🌟', label: '維港之星' },
    { emoji: '🚋', label: '叮叮樂團' },
  ],
};

export function WelcomeNicknameModal({
  open,
  mandatory,
  locale,
  initialValue,
  onToggleLocale,
  onConfirm,
  onClose,
}: WelcomeNicknameModalProps) {
  const [draft, setDraft] = useState(initialValue);

  useEffect(() => {
    if (open) {
      setDraft(initialValue);
    }
  }, [open, initialValue]);

  useEffect(() => {
    if (!open || mandatory || !onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, mandatory, onClose]);

  if (!open) return null;

  const copy = I18N[locale];
  const altPrompt = locale === 'en' ? I18N.zh.welcomeTitle : I18N.en.welcomeTitle;
  const chips = STARTER_CHIPS[locale];
  const trimmed = draft.trim();
  const canSubmit = trimmed.length > 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onConfirm(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/55 p-3 sm:p-4 backdrop-blur-xs"
      onClick={() => {
        if (!mandatory && onClose) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={copy.welcomeTitle}
        className="anim-unlock-toast w-full max-w-md rounded-3xl border-2 border-amber-200 bg-white p-4 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-amber-400 px-3 py-1 text-xs font-extrabold text-white shadow-xs">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>HK Band Lab</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleLocale}
              aria-label="Toggle language"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-extrabold transition-colors hover:bg-slate-100 cursor-pointer"
            >
              <span className={locale === 'zh' ? 'text-slate-900' : 'text-slate-400'}>
                繁
              </span>
              <span className="text-slate-300">/</span>
              <span className={locale === 'en' ? 'text-slate-900' : 'text-slate-400'}>
                EN
              </span>
            </button>

            {!mandatory && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={copy.close}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <h2 className="text-lg sm:text-xl font-extrabold leading-snug text-slate-900">
          {copy.welcomeTitle}
        </h2>
        <p className="mt-0.5 text-xs font-bold text-slate-400">{altPrompt}</p>

        <p className="mt-2.5 rounded-2xl border border-amber-100 bg-amber-50/70 px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-amber-900">
          🔒 {copy.welcomePrivacyNote}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="hk-band-nickname-input" className="sr-only">
              {copy.bandNicknameLabel}
            </label>
            <input
              id="hk-band-nickname-input"
              type="text"
              value={draft}
              maxLength={24}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              placeholder={copy.whoPlayingPlaceholder}
              className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-base font-extrabold text-slate-900 outline-none transition-colors placeholder:font-semibold placeholder:text-slate-400 focus:border-amber-400 focus:bg-white"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-extrabold text-slate-500">
              {copy.starterChipsLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {chips.map((chip) => {
                const isPicked = trimmed === chip.label;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setDraft(chip.label)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-xs sm:text-sm font-extrabold transition-all cursor-pointer active:scale-95 ${
                      isPicked
                        ? 'border-amber-400 bg-amber-50 text-amber-950 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50/50'
                    }`}
                  >
                    <span aria-hidden="true">{chip.emoji}</span>
                    <span className="truncate">{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-400 px-5 py-3 text-sm sm:text-base font-extrabold text-white shadow-md transition-all hover:opacity-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <span>🎶</span>
            <span>{mandatory ? copy.startPlaying : copy.saveNickname}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
