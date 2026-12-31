import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Lock, Play, Star } from 'lucide-react';
import {
  AURA_COLOR_PRESETS,
  FLAME_COLOR_PRESETS,
  HULL_COLOR_PRESETS,
  RIM_STYLE_PRESETS,
  VEHICLES,
} from '../data/vehicles';
import { getVehicleCustom, getVehicleUpgradeCost } from '../game/storage';
import { RimGlowStyle, SaveData, VehicleDef } from '../types/game';

interface HangarPanelProps {
  save: SaveData;
  onSelectVehicle: (id: number) => void;
  onUnlockVehicle: (id: number) => void;
  onCustomize: (
    id: number,
    patch: {
      hullColor?: string;
      auraColor?: string;
      flameColor?: string;
      rimStyle?: RimGlowStyle;
    }
  ) => void;
  onUpgradeVehicle: (id: number, field: 'engineLv' | 'stabilityLv' | 'reactorLv') => void;
  onBack: () => void;
  onPlay: () => void;
}

type HangarTab = 'vehicles' | 'custom' | 'upgrade';
type TierFilter = 'All' | 'Unlocked' | VehicleDef['tier'];

export function HangarPanel({
  save,
  onSelectVehicle,
  onUnlockVehicle,
  onCustomize,
  onUpgradeVehicle,
  onBack,
  onPlay,
}: HangarPanelProps) {
  const [tab, setTab] = useState<HangarTab>('vehicles');
  const [filter, setFilter] = useState<TierFilter>('All');

  const selectedVehicle = VEHICLES.find((v) => v.id === save.selectedVehicleId) ?? VEHICLES[0];
  const isUnlocked = save.unlockedVehicles.includes(selectedVehicle.id);
  const custom = getVehicleCustom(save, selectedVehicle.id);

  const filteredVehicles = useMemo(() => {
    if (filter === 'All') return VEHICLES;
    if (filter === 'Unlocked') return VEHICLES.filter((v) => save.unlockedVehicles.includes(v.id));
    return VEHICLES.filter((v) => v.tier === filter);
  }, [filter, save.unlockedVehicles]);

  const effectiveSpeed = Math.min(100, selectedVehicle.baseStats.speed + custom.engineLv * 2);
  const effectiveHandling = Math.min(100, selectedVehicle.baseStats.handling + custom.stabilityLv * 2);
  const effectiveBoost = Math.min(100, selectedVehicle.baseStats.boost + custom.reactorLv * 2);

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
            #{String(selectedVehicle.id).padStart(2, '0')} {selectedVehicle.nameTh}
          </h2>
          <p className="truncate text-xs text-slate-300">
            {selectedVehicle.nameEn} · ซีรีส์ {selectedVehicle.series} · {selectedVehicle.tier} · ลากเพื่อหมุนดู 3D
          </p>
        </div>

        <div className="font-mono-num flex h-11 items-center gap-1.5 rounded-lg border border-amber-400/25 bg-[#0a0f1d]/90 px-3 text-sm font-semibold text-amber-300 shrink-0">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span>{save.stars.toLocaleString()}</span>
        </div>
      </div>

      {/* Bottom Docked Showroom Panel — leaves center 3D disc wide open! */}
      <div className="pointer-events-auto pb-safe px-safe mx-auto w-full max-w-6xl">
        <div className="rounded-xl border border-white/15 bg-[#060a16]/92 p-3 shadow-2xl sm:p-4">
          {/* Tabs + Vehicle Stats Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex items-center gap-1 rounded-lg bg-[#0d1428] p-1">
              <button
                onClick={() => setTab('vehicles')}
                className={`h-9 rounded-md px-3 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  tab === 'vehicles' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                เลือกยาน (50 แบบ)
              </button>
              <button
                onClick={() => setTab('custom')}
                className={`h-9 rounded-md px-3 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  tab === 'custom' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                ปรับแต่งสี/ไฟพ่น
              </button>
              <button
                onClick={() => setTab('upgrade')}
                className={`h-9 rounded-md px-3 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  tab === 'upgrade' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                อัปเกรดยาน
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span>ความเร็ว <strong className="font-mono-num text-white">{effectiveSpeed}</strong></span>
              <span>คล่องตัว <strong className="font-mono-num text-white">{effectiveHandling}</strong></span>
              <span>บูสต์ <strong className="font-mono-num text-white">{effectiveBoost}</strong></span>
              <span>เกราะ <strong className="font-mono-num text-white">{selectedVehicle.baseStats.shield}</strong></span>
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
                onClick={() => onUnlockVehicle(selectedVehicle.id)}
                disabled={save.stars < selectedVehicle.cost}
                className={`flex h-10 items-center gap-2 rounded-lg px-5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  save.stars >= selectedVehicle.cost
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'cursor-not-allowed bg-slate-800 text-slate-400'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="font-mono-num">
                  ปลดล็อก ({selectedVehicle.cost.toLocaleString()} ★)
                </span>
              </button>
            )}
          </div>

          {/* Tab 1: 50 Vehicles Horizontal Browser */}
          {tab === 'vehicles' && (
            <div className="pt-3">
              <div className="cosmic-scroll mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-1">
                {(['All', 'Unlocked', 'Standard', 'Advanced', 'Elite', 'Mythic', 'Cosmic'] as TierFilter[]).map(
                  (f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`h-8 rounded-md border px-2.5 text-xs transition whitespace-nowrap shrink-0 ${
                        filter === f
                          ? 'border-white/60 bg-white/15 font-semibold text-white'
                          : 'border-white/10 bg-transparent text-slate-400 hover:text-white'
                      }`}
                    >
                      {f === 'All'
                        ? `ทั้งหมด (${VEHICLES.length})`
                        : f === 'Unlocked'
                          ? `ที่มี (${save.unlockedVehicles.length})`
                          : f}
                    </button>
                  )
                )}
              </div>

              <div className="cosmic-scroll flex gap-2 overflow-x-auto pb-1.5">
                {filteredVehicles.map((v) => {
                  const unlocked = save.unlockedVehicles.includes(v.id);
                  const active = v.id === save.selectedVehicleId;
                  return (
                    <button
                      key={v.id}
                      onClick={() => onSelectVehicle(v.id)}
                      className={`flex min-w-[152px] shrink-0 flex-col rounded-lg border p-2.5 text-left transition ${
                        active
                          ? 'border-white bg-[#131d36] text-white'
                          : 'border-white/10 bg-[#0b1122]/85 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-mono-num text-[11px] text-slate-400">
                          #{String(v.id).padStart(2, '0')}
                        </span>
                        <div className="flex items-center gap-1">
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-white/25"
                            style={{ backgroundColor: v.primaryColor }}
                          />
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: v.defaultFlame }}
                          />
                          {unlocked ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Lock className="h-3 w-3 text-slate-500" />
                          )}
                        </div>
                      </div>
                      <div className="mt-1 truncate text-sm font-semibold text-white">
                        {v.nameTh}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-400">
                        <span>{v.tier}</span>
                        <span className="font-mono-num">
                          {unlocked ? 'พร้อมขับ' : `${v.cost.toLocaleString()} ★`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 2: Live 3D Customization */}
          {tab === 'custom' && (
            <div className="grid gap-3 pt-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-300">สีตัวถังจาน</p>
                <div className="flex flex-wrap gap-1.5">
                  {HULL_COLOR_PRESETS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => onCustomize(selectedVehicle.id, { hullColor: c.hex })}
                      title={c.nameTh}
                      className={`h-8 w-8 rounded-md border-2 transition ${
                        custom.hullColor.toLowerCase() === c.hex.toLowerCase()
                          ? 'scale-105 border-white'
                          : 'border-white/20 hover:border-white/60'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-300">แสงออร่า</p>
                <div className="flex flex-wrap gap-1.5">
                  {AURA_COLOR_PRESETS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => onCustomize(selectedVehicle.id, { auraColor: c.hex })}
                      title={c.nameTh}
                      className={`h-8 w-8 rounded-md border-2 transition ${
                        custom.auraColor.toLowerCase() === c.hex.toLowerCase()
                          ? 'scale-105 border-white'
                          : 'border-white/20 hover:border-white/60'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-300">สีไฟพ่น (Thruster)</p>
                <div className="flex flex-wrap gap-1.5">
                  {FLAME_COLOR_PRESETS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => onCustomize(selectedVehicle.id, { flameColor: c.hex })}
                      title={c.nameTh}
                      className={`h-8 w-8 rounded-md border-2 transition ${
                        custom.flameColor.toLowerCase() === c.hex.toLowerCase()
                          ? 'scale-105 border-white'
                          : 'border-white/20 hover:border-white/60'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-300">ขอบแสงจาน</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {RIM_STYLE_PRESETS.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => onCustomize(selectedVehicle.id, { rimStyle: r.id })}
                      className={`h-8 rounded-md border px-2 text-xs transition whitespace-nowrap ${
                        custom.rimStyle === r.id
                          ? 'border-white bg-white text-slate-950 font-semibold'
                          : 'border-white/15 bg-[#0b1122] text-slate-300 hover:border-white/40'
                      }`}
                    >
                      {r.nameTh}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Per-Vehicle Upgrades */}
          {tab === 'upgrade' && (
            <div className="grid gap-2.5 pt-3 sm:grid-cols-3">
              {(
                [
                  {
                    field: 'engineLv' as const,
                    label: 'เครื่องยนต์ความเร็ว',
                    desc: 'เพิ่มความเร็วพื้นฐานของยาน',
                    lv: custom.engineLv,
                  },
                  {
                    field: 'stabilityLv' as const,
                    label: 'ระบบทรงตัวเลี้ยวคม',
                    desc: 'เปลี่ยนเลนไวและแม่นยำขึ้น',
                    lv: custom.stabilityLv,
                  },
                  {
                    field: 'reactorLv' as const,
                    label: 'เตาปฏิกรณ์ชาร์จไฟพ่น',
                    desc: 'ฟื้นพลังเร่งความเร็ว 10 วิ ไวขึ้น',
                    lv: custom.reactorLv,
                  },
                ]
              ).map((u) => {
                const cost = getVehicleUpgradeCost(u.lv);
                const maxed = u.lv >= 10;
                const canAfford = !maxed && isUnlocked && save.stars >= cost;
                return (
                  <div
                    key={u.field}
                    className="flex flex-col justify-between rounded-lg border border-white/12 bg-[#0b1122]/85 p-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{u.label}</span>
                        <span className="font-mono-num text-xs text-slate-300">Lv.{u.lv}/10</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">{u.desc}</p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full bg-red-500 transition-all"
                          style={{ width: `${u.lv * 10}%` }}
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => onUpgradeVehicle(selectedVehicle.id, u.field)}
                      disabled={!canAfford}
                      className={`mt-3 h-9 w-full rounded-md text-xs font-semibold transition ${
                        maxed
                          ? 'bg-emerald-950/60 text-emerald-300'
                          : canAfford
                            ? 'bg-white text-slate-950 hover:bg-slate-200'
                            : 'cursor-not-allowed bg-white/10 text-slate-500'
                      }`}
                    >
                      {maxed
                        ? 'อัปเกรดสูงสุดแล้ว'
                        : !isUnlocked
                          ? 'ปลดล็อกยานก่อน'
                          : `อัปเกรด (${cost.toLocaleString()} ★)`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
