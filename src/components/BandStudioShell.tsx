import { useEffect, useState } from "react";
import { Music, Volume2, Languages, CheckCircle2, AlertCircle } from "lucide-react";
import { playWelcomeChord } from "../utils/audioEngine";

type Lang = "zh" | "en";

interface HealthResponse {
  ok: boolean;
  service: string;
  env: string;
  timestamp: string;
}

const COPY = {
  zh: {
    badge: "香港小學音樂課程 • 第一天工作室",
    title: "香港小樂隊節奏實驗室",
    subtitle: "歡迎來到 hk-band-lab！齊來試音、探索節奏，打造屬於你的校園樂隊。",
    testSound: "試聽樂隊和弦",
    playing: "已播放 C 大調和弦！",
    healthLabel: "伺服器狀態",
    healthOk: "連線正常",
    healthErr: "無法連線",
    toggleLabel: "EN",
  },
  en: {
    badge: "HK Primary Music Curriculum • Day-1 Studio",
    title: "HK Band Lab",
    subtitle: "Welcome to hk-band-lab! Test your band sound, explore rhythms, and build your school band.",
    testSound: "Test Band Sound",
    playing: "Played C Major Chord!",
    healthLabel: "Server Health",
    healthOk: "Connected",
    healthErr: "Unavailable",
    toggleLabel: "繁體中文",
  },
} as const;

export function BandStudioShell() {
  const [lang, setLang] = useState<Lang>("zh");
  const [soundPlayed, setSoundPlayed] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) throw new Error("Health check failed");
        return res.json() as Promise<HealthResponse>;
      })
      .then((data) => {
        if (active) {
          setHealth(data);
          setHealthError(false);
        }
      })
      .catch(() => {
        if (active) setHealthError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const t = COPY[lang];

  const handleTestSound = async () => {
    await playWelcomeChord();
    setSoundPlayed(true);
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-amber-50 via-orange-50 to-rose-100">
      <section className="w-full max-w-xl rounded-3xl bg-white/95 shadow-xl border-2 border-amber-200 p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-900">
            <Music className="w-4 h-4 text-rose-500" />
            {t.badge}
          </span>
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "zh" ? "en" : "zh"))}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5" />
            {t.toggleLabel}
          </button>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            {t.title}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={handleTestSound}
            className="inline-flex items-center gap-2 rounded-2xl bg-rose-500 px-6 py-3.5 text-base font-bold text-white shadow-md hover:bg-rose-600 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            {t.testSound}
          </button>
          {soundPlayed && (
            <span className="text-sm font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
              {t.playing}
            </span>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-500">
          <span>{t.healthLabel}</span>
          {health?.ok ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              {t.healthOk} ({health.env})
            </span>
          ) : healthError ? (
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <AlertCircle className="w-4 h-4" />
              {t.healthErr}
            </span>
          ) : (
            <span>...</span>
          )}
        </div>
      </section>
    </main>
  );
}
