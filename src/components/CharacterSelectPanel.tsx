import { ArrowLeft, Check, Lock, Play, Shield, Sparkles, Star, Zap } from 'lucide-react';
import { CHARACTERS, getCharacter } from '../data/characters';
import { SaveData } from '../types/game';

interface CharacterSelectPanelProps {
  save: SaveData;
  onSelectCharacter: (id: number) => void;
  onUnlockCharacter: (id: number) => void;
  onBack: () => void;
  onPlay: () => void;
}

export function CharacterSelectPanel({
  save,
  onSelectCharacter,
  onUnlockCharacter,
  onBack,
  onPlay,
}: CharacterSelectPanelProps) {
  const selectedChar = getCharacter(save.selectedCharacterId);
  const isUnlocked = save.unlockedCharacters.includes(selectedChar.id);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
      {/* Top Bar */}
      <div className="pointer-events-auto pt-safe px-safe flex items-center justify-between gap-3 bg-gradient-to-b from-[#050811]/90 via-[#050811]/50 to-transparent pb-4">
        <button
          onClick={onBack}
          className="flex h-11 items-center gap-2 rounded-lg border border-white/15 bg-[#0a0f1d]/90 px-4 text-sm font-medium text-slate-100 transition hover:border-white/35 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>กลับ</span>
        </button>

        <div className="min-w-0 text-center">
          <h2 className="font-display truncate text-base font-bold text-white sm:text-xl">
            {selectedChar.nameTh}
          </h2>
          <p className="truncate text-xs text-slate-300">
            {selectedChar.nameEn} · {selectedChar.roleTh} · ลากเพื่อหมุนดู 3D
          </p>
        </div>

        <div className="font-mono-num flex h-11 items-center gap-1.5 rounded-lg border border-amber-400/25 bg-[#0a0f1d]/90 px-3 text-sm font-semibold text-amber-300 shrink-0">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span>{save.stars.toLocaleString()}</span>
        </div>
      </div>

      {/* Bottom Docked Character Showroom — keeps center 3D character wide open! */}
      <div className="pointer-events-auto pb-safe px-safe mx-auto w-full max-w-6xl">
        <div className="rounded-xl border border-white/15 bg-[#060a16]/92 p-3 shadow-2xl sm:p-4">
          {/* Active Character Stat Summary + Action CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-sky-300" />
                ความเร็ว <strong className="font-mono-num text-white">+{Math.round(selectedChar.bonusSpeed * 3.6)} km/h</strong>
              </span>
              <span className="flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                คะแนนออร่า <strong className="font-mono-num text-white">+{selectedChar.bonusAuraPct}%</strong>
              </span>
              <span className="flex items-center gap-1">
                <Shield className="h-3.5 w-3.5 text-emerald-300" />
                เกราะพิเศษ <strong className="font-mono-num text-white">+{selectedChar.bonusShield}</strong>
              </span>
            </div>

            {isUnlocked ? (
              <button
                onClick={onPlay}
                className="flex h-10 items-center gap-2 rounded-lg bg-red-600 px-5 text-xs font-semibold text-white transition hover:bg-red-500 whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                <span>ออกเดินทาง</span>
              </button>
            ) : (
              <button
                onClick={() => onUnlockCharacter(selectedChar.id)}
                disabled={save.stars < selectedChar.cost}
                className={`flex h-10 items-center gap-2 rounded-lg px-5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  save.stars >= selectedChar.cost
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'cursor-not-allowed bg-slate-800 text-slate-400'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="font-mono-num">
                  ปลดล็อก ({selectedChar.cost.toLocaleString()} ★)
                </span>
              </button>
            )}
          </div>

          {/* 12 Selectable Characters Strip */}
          <div className="pt-3">
            <div className="mb-2 flex items-center justify-between text-xs text-slate-300">
              <span>เลือกตัวละคร ({CHARACTERS.length} แบบ)</span>
              <span className="font-mono-num">
                ปลดล็อกแล้ว {save.unlockedCharacters.length}/{CHARACTERS.length}
              </span>
            </div>

            <div className="cosmic-scroll flex gap-2 overflow-x-auto pb-1.5">
              {CHARACTERS.map((c) => {
                const unlocked = save.unlockedCharacters.includes(c.id);
                const active = c.id === save.selectedCharacterId;
                return (
                  <button
                    key={c.id}
                    onClick={() => onSelectCharacter(c.id)}
                    className={`flex min-w-[148px] shrink-0 flex-col rounded-lg border p-2.5 text-left transition ${
                      active
                        ? 'border-white bg-[#131d36] text-white'
                        : 'border-white/10 bg-[#0b1122]/85 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-mono-num text-[11px] text-slate-400">
                        #{String(c.id).padStart(2, '0')}
                      </span>
                      <div className="flex items-center gap-1">
                        <span
                          className="h-3 w-3 rounded-full border border-white/25"
                          style={{ backgroundColor: c.topColor }}
                        />
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: c.visorColor }}
                        />
                        {unlocked ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Lock className="h-3 w-3 text-slate-500" />
                        )}
                      </div>
                    </div>
                    <div className="mt-1 truncate text-sm font-semibold text-white">
                      {c.nameTh}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="truncate">{c.nameEn}</span>
                      <span className="font-mono-num shrink-0">
                        {unlocked ? 'พร้อมใช้' : `${c.cost.toLocaleString()} ★`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
