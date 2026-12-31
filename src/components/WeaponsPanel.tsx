import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Crosshair, Flame, Lock, Sparkles, Star, Zap } from 'lucide-react';
import {
  getWeapon,
  getWeaponStatsAtLevel,
  getWeaponUpgradeCost,
  WEAPON_CATEGORIES,
  WEAPONS,
} from '../data/weapons';
import { SaveData, WeaponCategory } from '../types/game';

interface WeaponsPanelProps {
  save: SaveData;
  onSelectWeapon: (id: number) => void;
  onUnlockWeapon: (id: number) => void;
  onUpgradeWeapon: (id: number) => void;
  onBack: () => void;
}

export function WeaponsPanel({
  save,
  onSelectWeapon,
  onUnlockWeapon,
  onUpgradeWeapon,
  onBack,
}: WeaponsPanelProps) {
  const [filter, setFilter] = useState<'all' | WeaponCategory>('all');
  const active = getWeapon(save.selectedWeaponId);
  const level = save.weaponLevels[active.id] ?? 0;
  const stats = getWeaponStatsAtLevel(active, level);
  const unlocked = save.unlockedWeapons.includes(active.id);
  const upgradeCost = getWeaponUpgradeCost(level);

  const list = useMemo(
    () => (filter === 'all' ? WEAPONS : WEAPONS.filter((w) => w.category === filter)),
    [filter]
  );

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col justify-between bg-gradient-to-t from-[#050811]/95 via-[#050811]/62 to-[#050811]/86">
      <div className="pt-safe px-safe flex items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-[#0a1022] px-3 text-xs font-semibold text-white transition hover:border-white/40"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>กลับ</span>
        </button>

        <div className="text-center">
          <h2 className="font-display text-base font-bold text-white sm:text-lg">
            คลังอาวุธ (30 แบบ)
          </h2>
          <p className="text-[11px] text-slate-300">
            ปืนสั้น · ปืนยาว · ยิงไฟ · ยิงรัว · ยิงระเบิด
          </p>
        </div>

        <div className="font-mono-num flex h-10 items-center gap-1.5 rounded-lg border border-amber-400/30 bg-[#0a1022] px-3 text-sm font-semibold text-amber-300">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span>{save.stars.toLocaleString()}</span>
        </div>
      </div>

      {/* Center spacer so live 3D weapon-equipped hero remains visible above */}
      <div className="flex-1" />

      {/* Bottom Docked Armory Controls */}
      <div className="pb-safe px-safe mx-auto w-full max-w-5xl space-y-2.5">
        {/* Selected Weapon Details & Upgrade Strip */}
        <div className="rounded-xl border border-white/15 bg-[#070c1b]/95 p-3 shadow-2xl sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-white/40"
                  style={{ backgroundColor: active.projectileColor }}
                />
                <h3 className="font-display truncate text-sm font-bold text-white sm:text-base">
                  #{active.id} {active.nameTh}
                </h3>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                  {active.categoryTh}
                </span>
                {unlocked && (
                  <span className="font-mono-num rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                    Lv.{level}
                  </span>
                )}
              </div>
              <div className="font-mono-num mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                <span className="flex items-center gap-1">
                  <Crosshair className="h-3 w-3 text-red-400" />
                  พลัง {stats.damage}
                  {active.pellets > 1 ? ` ×${active.pellets}` : ''}
                </span>
                <span className="flex items-center gap-1">
                  <Zap className="h-3 w-3 text-sky-400" />
                  {stats.fireRate}/วิ
                </span>
                <span className="flex items-center gap-1">
                  <Flame className="h-3 w-3 text-amber-400" />
                  DPS {stats.dps}
                </span>
                {stats.blastRadius > 0 && (
                  <span className="flex items-center gap-1 text-orange-300">
                    <Sparkles className="h-3 w-3" />
                    ระเบิด {stats.blastRadius}m
                  </span>
                )}
              </div>
            </div>

            {unlocked ? (
              <button
                onClick={() => onUpgradeWeapon(active.id)}
                disabled={level >= 10 || save.stars < upgradeCost}
                className={`flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-bold transition active:scale-95 ${
                  level >= 10
                    ? 'border border-emerald-400/40 bg-emerald-950/60 text-emerald-300'
                    : save.stars >= upgradeCost
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : 'border border-white/10 bg-[#101830] text-slate-400'
                }`}
              >
                {level >= 10 ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>อัปเกรดสูงสุด</span>
                  </>
                ) : (
                  <>
                    <Star className="h-3.5 w-3.5 fill-current" />
                    <span>อัปเกรด Lv.{level + 1} · {upgradeCost}</span>
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={() => onUnlockWeapon(active.id)}
                disabled={save.stars < active.cost}
                className={`flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-bold transition active:scale-95 ${
                  save.stars >= active.cost
                    ? 'bg-red-600 text-white hover:bg-red-500'
                    : 'border border-white/10 bg-[#101830] text-slate-400'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>ปลดล็อก · {active.cost} ★</span>
              </button>
            )}
          </div>

          {/* Category Filter Tabs */}
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {WEAPON_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                onClick={() => setFilter(cat.key)}
                className={`h-8 shrink-0 rounded-lg border px-3 text-[11px] font-semibold transition ${
                  filter === cat.key
                    ? 'border-sky-400 bg-sky-500/25 text-white'
                    : 'border-white/10 bg-[#0d1428] text-slate-300 hover:border-white/30'
                }`}
              >
                {cat.labelTh}
              </button>
            ))}
          </div>

          {/* Scrollable Weapon Grid */}
          <div className="mt-2 grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-4 md:grid-cols-5">
            {list.map((w) => {
              const isSel = w.id === active.id;
              const isOwn = save.unlockedWeapons.includes(w.id);
              const wLv = save.weaponLevels[w.id] ?? 0;
              return (
                <button
                  key={w.id}
                  onClick={() => onSelectWeapon(w.id)}
                  className={`flex flex-col items-start rounded-lg border p-2 text-left transition ${
                    isSel
                      ? 'border-sky-400 bg-sky-500/20'
                      : 'border-white/10 bg-[#0c1326] hover:border-white/30'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: w.projectileColor }}
                    />
                    <span className="font-mono-num text-[10px] text-slate-400">
                      {isOwn ? `Lv.${wLv}` : `${w.cost}★`}
                    </span>
                  </div>
                  <div className="mt-1 w-full truncate text-xs font-semibold text-white">
                    {w.nameTh}
                  </div>
                  <div className="text-[10px] text-slate-400">{w.categoryTh}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
