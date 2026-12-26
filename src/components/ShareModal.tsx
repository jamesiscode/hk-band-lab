import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import type { BandSong, Locale } from '../types/band';
import { encodeSongToUrl } from '../utils/shareLink';

export function ShareModal({
  open,
  locale,
  song,
  nickname,
  isOffline = false,
  onClose,
  onCopied,
}: {
  open: boolean;
  locale: Locale;
  song: BandSong;
  nickname: string;
  isOffline?: boolean;
  onClose: () => void;
  onCopied: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (!open) return;
    const next = encodeSongToUrl(song);
    setUrl(next);
    if (canvasRef.current) {
      void QRCode.toCanvas(canvasRef.current, next, {
        width: 280,
        margin: 2,
        errorCorrectionLevel: 'M',
      }).catch(() => undefined);
    }
  }, [open, song]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  const copy = I18N[locale];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      /* clipboard may be unavailable */
    }
    onCopied();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 sm:p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-3xl bg-white p-4 sm:p-5 shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={copy.shareTitle}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold">🔗 {copy.shareTitle}</h2>
          <button type="button" onClick={onClose} aria-label={copy.close} className="rounded-full p-1.5 hover:bg-slate-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex justify-center">
          <canvas ref={canvasRef} className="h-auto max-w-full rounded-2xl border border-slate-200" />
        </div>
        <p className="mt-2 text-center text-xs font-bold text-slate-500">{nickname ? copy.shareScanNick.replace('{nickname}', nickname) : copy.shareScanHint}</p>
        {isOffline && (
          <p className="mt-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-center text-[11px] font-bold text-amber-800">
            {copy.shareOfflineTip}
          </p>
        )}
        <div className="mt-3 flex items-center gap-2">
          <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600" />
          <button type="button" onClick={() => void handleCopy()} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-sky-500 px-3 py-2 text-xs font-extrabold text-white hover:bg-sky-600 cursor-pointer">
            <Copy className="h-3.5 w-3.5" />
            {copy.copyLink}
          </button>
        </div>
      </div>
    </div>
  );
}
