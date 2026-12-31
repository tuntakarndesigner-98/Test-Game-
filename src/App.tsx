import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Disc3,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  SlidersHorizontal,
  Star,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CharacterSelectPanel } from './components/CharacterSelectPanel';
import { GameCanvas, GameCanvasHandle } from './components/GameCanvas';
import { HangarPanel } from './components/HangarPanel';
import { RankBadge } from './components/RankBadge';
import { SettingsModal } from './components/SettingsModal';
import { UpgradesPanel } from './components/UpgradesPanel';
import { WeaponsPanel } from './components/WeaponsPanel';
import { getAstronautRank } from './data/bosses';
import { CHARACTERS, getCharacter } from './data/characters';
import { getVehicle } from './data/vehicles';
import { getWeapon, getWeaponUpgradeCost } from './data/weapons';
import { getWorld } from './data/worlds';
import { CosmicAudioEngine } from './game/audioEngine';
import {
  getCharUpgradeCost,
  getDefaultVehicleCustom,
  getVehicleCustom,
  getVehicleUpgradeCost,
  getWorldIdForDistance,
  loadSave,
  persistSave,
  WORLD_LENGTH_METERS,
} from './game/storage';
import {
  AutoSaveSnapshot,
  BossVictoryPayload,
  CharacterUpgrades,
  GameHUDState,
  RimGlowStyle,
  SaveData,
  ScreenMode,
} from './types/game';

const INITIAL_HUD: GameHUDState = {
  distance: 0,
  nextWorldAt: WORLD_LENGTH_METERS,
  worldProgress: 0,
  worldId: 1,
  worldNameTh: getWorld(1).nameTh,
  worldThemeLabel: getWorld(1).themeLabel,
  loopCount: 1,
  speedKmh: 0,
  score: 0,
  starsCollected: 0,
  shields: 1,
  maxShields: 1,
  boostCharge: 10,
  boostMax: 10,
  boostActive: false,
  boostCooldown: false,
  combo: 0,
  invulnerable: false,
  hitFlash: 0,
  zoneTransitionBanner: null,
  storyActTh: 'องก์ที่ 1: ออกจากเงาโลก',
  storyChapterTh: 'บทที่ 1: คืนแรกบนถนนจานเงิน',
  storyLine: null,
  storySpeaker: null,
  bossVictoryCountdownPct: 0,
  jumpsRemaining: 2,
  maxJumps: 2,
  phase: 'running',
  weaponId: 1,
  weaponNameTh: getWeapon(1).nameTh,
  weaponLevel: 0,
  firing: false,
  lizardsKilled: 0,
  bossNameTh: null,
  bossTitleTh: null,
  bossId: 0,
  bossHp: 0,
  bossMaxHp: 1,
  astronautRank: 1,
};

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [mode, setMode] = useState<ScreenMode>('title');
  const [prevMode, setPrevMode] = useState<ScreenMode>('title');
  const [hud, setHud] = useState<GameHUDState>(INITIAL_HUD);
  const [resultHud, setResultHud] = useState<GameHUDState>(INITIAL_HUD);
  const [bossVictory, setBossVictory] = useState<BossVictoryPayload | null>(null);

  const canvasRef = useRef<GameCanvasHandle | null>(null);
  const audio = useMemo(() => new CosmicAudioEngine(), []);

  useEffect(() => {
    persistSave(save);
    audio.setVolumes(save.musicVolume, save.sfxVolume, save.muted);
  }, [save, audio]);

  useEffect(() => {
    return () => {
      audio.dispose();
    };
  }, [audio]);

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => updater(prev));
  }, []);

  const handleStartJourney = useCallback(
    (resume: boolean) => {
      audio.unlock();
      audio.playUiClick();
      if (!resume) {
        updateSave((prev) => ({
          ...prev,
          hasSavedRun: false,
          savedDistance: 0,
          savedScore: 0,
          selectedWorld: 1,
        }));
      }
      setBossVictory(null);
      setMode('playing');
      requestAnimationFrame(() => {
        canvasRef.current?.startJourney(resume);
      });
    },
    [audio, updateSave]
  );

  const handleBossDefeated = useCallback(
    (payload: BossVictoryPayload) => {
      setBossVictory(payload);
      updateSave((prev) => ({
        ...prev,
        bossesDefeated: Math.max(prev.bossesDefeated, payload.bossesDefeated),
        astronautRank: Math.max(prev.astronautRank, payload.rank.level),
        selectedWorld: payload.nextWorldId,
      }));
    },
    [updateSave]
  );

  const handleContinueAfterBoss = useCallback(() => {
    audio.playUiClick();
    setBossVictory(null);
    canvasRef.current?.continueAfterBoss();
  }, [audio]);

  useEffect(() => {
    if (bossVictory && hud.phase === 'running') {
      setBossVictory(null);
    }
  }, [bossVictory, hud.phase]);

  const handleAutoSave = useCallback(
    (snap: AutoSaveSnapshot) => {
      updateSave((prev) => ({
        ...prev,
        stars: prev.stars + Math.max(0, snap.starsDelta),
        hasSavedRun: snap.distance > 20,
        savedDistance: snap.distance,
        savedScore: snap.score,
        selectedWorld: snap.worldId,
        bestDistance: Math.max(prev.bestDistance, snap.distance),
        bestScore: Math.max(prev.bestScore, snap.score),
      }));
    },
    [updateSave]
  );

  const handleGameOver = useCallback(
    (finalHud: GameHUDState) => {
      setBossVictory(null);
      setResultHud(finalHud);
      setMode('gameOver');
      const wInfo = getWorldIdForDistance(finalHud.distance);
      updateSave((prev) => ({
        ...prev,
        hasSavedRun: finalHud.distance > 20,
        savedDistance: finalHud.distance,
        savedScore: finalHud.score,
        selectedWorld: wInfo.worldId,
        bestDistance: Math.max(prev.bestDistance, finalHud.distance),
        bestScore: Math.max(prev.bestScore, finalHud.score),
      }));
    },
    [updateSave]
  );

  const handleAutoPause = useCallback(() => {
    setMode((cur) => (cur === 'playing' ? 'paused' : cur));
  }, []);

  const handleOpenMenu = useCallback(
    (target: ScreenMode) => {
      audio.unlock();
      audio.playUiClick();
      if (target === 'settings') {
        setPrevMode(mode);
      } else if (target === 'title') {
        canvasRef.current?.resetForMenu();
      }
      setMode(target);
    },
    [audio, mode]
  );

  const handleSelectVehicle = useCallback(
    (id: number) => {
      audio.unlock();
      audio.playUiClick();
      updateSave((prev) => ({ ...prev, selectedVehicleId: id }));
    },
    [audio, updateSave]
  );

  const handleUnlockVehicle = useCallback(
    (id: number) => {
      const v = getVehicle(id);
      updateSave((prev) => {
        if (prev.unlockedVehicles.includes(id) || prev.stars < v.cost) return prev;
        audio.playUpgrade();
        return {
          ...prev,
          stars: prev.stars - v.cost,
          selectedVehicleId: id,
          unlockedVehicles: [...prev.unlockedVehicles, id],
          vehicleCustoms: {
            ...prev.vehicleCustoms,
            [id]: prev.vehicleCustoms[id] ?? getDefaultVehicleCustom(id),
          },
        };
      });
    },
    [audio, updateSave]
  );

  const handleCustomizeVehicle = useCallback(
    (
      id: number,
      patch: {
        hullColor?: string;
        auraColor?: string;
        flameColor?: string;
        rimStyle?: RimGlowStyle;
      }
    ) => {
      audio.playUiClick();
      updateSave((prev) => {
        const cur = getVehicleCustom(prev, id);
        return {
          ...prev,
          vehicleCustoms: {
            ...prev.vehicleCustoms,
            [id]: { ...cur, ...patch },
          },
        };
      });
    },
    [audio, updateSave]
  );

  const handleUpgradeVehicle = useCallback(
    (id: number, field: 'engineLv' | 'stabilityLv' | 'reactorLv') => {
      updateSave((prev) => {
        if (!prev.unlockedVehicles.includes(id)) return prev;
        const cur = getVehicleCustom(prev, id);
        const lv = cur[field];
        if (lv >= 10) return prev;
        const cost = getVehicleUpgradeCost(lv);
        if (prev.stars < cost) return prev;
        audio.playUpgrade();
        return {
          ...prev,
          stars: prev.stars - cost,
          vehicleCustoms: {
            ...prev.vehicleCustoms,
            [id]: { ...cur, [field]: lv + 1 },
          },
        };
      });
    },
    [audio, updateSave]
  );

  const handleUpgradeCharacter = useCallback(
    (key: keyof CharacterUpgrades) => {
      updateSave((prev) => {
        const max = key === 'shieldMatrix' ? 4 : 10;
        const lv = prev.characterUpgrades[key];
        if (lv >= max) return prev;
        const cost = getCharUpgradeCost(key, lv);
        if (prev.stars < cost) return prev;
        audio.playUpgrade();
        return {
          ...prev,
          stars: prev.stars - cost,
          characterUpgrades: {
            ...prev.characterUpgrades,
            [key]: lv + 1,
          },
        };
      });
    },
    [audio, updateSave]
  );

  const handleSelectCharacter = useCallback(
    (id: number) => {
      audio.unlock();
      audio.playUiClick();
      updateSave((prev) => ({ ...prev, selectedCharacterId: id }));
    },
    [audio, updateSave]
  );

  const handleCycleCharacter = useCallback(
    (dir: -1 | 1) => {
      audio.unlock();
      audio.playUiClick();
      updateSave((prev) => {
        const idx = CHARACTERS.findIndex((c) => c.id === prev.selectedCharacterId);
        const nextIdx = (idx + dir + CHARACTERS.length) % CHARACTERS.length;
        return { ...prev, selectedCharacterId: CHARACTERS[nextIdx].id };
      });
    },
    [audio, updateSave]
  );

  const handleUnlockCharacter = useCallback(
    (id: number) => {
      const c = getCharacter(id);
      updateSave((prev) => {
        if (prev.unlockedCharacters.includes(id) || prev.stars < c.cost) return prev;
        audio.playUpgrade();
        return {
          ...prev,
          stars: prev.stars - c.cost,
          selectedCharacterId: id,
          unlockedCharacters: [...prev.unlockedCharacters, id],
        };
      });
    },
    [audio, updateSave]
  );

  const handleSelectWeapon = useCallback(
    (id: number) => {
      audio.unlock();
      audio.playUiClick();
      updateSave((prev) => ({ ...prev, selectedWeaponId: id }));
    },
    [audio, updateSave]
  );

  const handleUnlockWeapon = useCallback(
    (id: number) => {
      const w = getWeapon(id);
      updateSave((prev) => {
        if (prev.unlockedWeapons.includes(id) || prev.stars < w.cost) return prev;
        audio.playUpgrade();
        return {
          ...prev,
          stars: prev.stars - w.cost,
          selectedWeaponId: id,
          unlockedWeapons: [...prev.unlockedWeapons, id],
          weaponLevels: { ...prev.weaponLevels, [id]: prev.weaponLevels[id] ?? 0 },
        };
      });
    },
    [audio, updateSave]
  );

  const handleUpgradeWeapon = useCallback(
    (id: number) => {
      updateSave((prev) => {
        if (!prev.unlockedWeapons.includes(id)) return prev;
        const lv = prev.weaponLevels[id] ?? 0;
        if (lv >= 10) return prev;
        const cost = getWeaponUpgradeCost(lv);
        if (prev.stars < cost) return prev;
        audio.playUpgrade();
        return {
          ...prev,
          stars: prev.stars - cost,
          weaponLevels: { ...prev.weaponLevels, [id]: lv + 1 },
        };
      });
    },
    [audio, updateSave]
  );

  const activeWorld = getWorld(save.selectedWorld);
  const activeVehicle = getVehicle(save.selectedVehicleId);
  const activeCharacter = getCharacter(save.selectedCharacterId);
  const activeWeapon = getWeapon(save.selectedWeaponId);
  const activeRank = getAstronautRank(save.astronautRank);
  const isCurrentVehicleUnlocked = save.unlockedVehicles.includes(activeVehicle.id);
  const isCurrentCharacterUnlocked = save.unlockedCharacters.includes(activeCharacter.id);
  const isCurrentWeaponUnlocked = save.unlockedWeapons.includes(activeWeapon.id);
  const canStartPlay = isCurrentVehicleUnlocked && isCurrentCharacterUnlocked && isCurrentWeaponUnlocked;
  const boostPct = Math.min(100, (hud.boostCharge / hud.boostMax) * 100);
  const worldPct = Math.min(100, hud.worldProgress * 100);
  const isBossFight = hud.phase === 'bossIntro' || hud.phase === 'bossFight';
  const bossPct = hud.bossMaxHp > 0 ? Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100)) : 0;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050811] text-slate-100 select-none">
      {/* Live Full-Viewport 3D World Canvas */}
      <GameCanvas
        ref={canvasRef}
        save={save}
        mode={mode}
        audio={audio}
        onHUDUpdate={setHud}
        onAutoSave={handleAutoSave}
        onBossDefeated={handleBossDefeated}
        onGameOver={handleGameOver}
        onAutoPause={handleAutoPause}
      />

      {/* Red impact vignette flash */}
      {mode === 'playing' && hud.hitFlash > 0.02 && (
        <div
          className="pointer-events-none absolute inset-0 z-10 border-[6px] border-red-500/80 transition-opacity"
          style={{
            opacity: hud.hitFlash * 0.75,
            boxShadow: 'inset 0 0 80px rgba(239,68,68,0.65)',
          }}
        />
      )}

      {/* === TITLE SCREEN (Live Character Preview + Auto-Save Resume) === */}
      {mode === 'title' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
          <header className="pointer-events-auto pt-safe px-safe flex items-center justify-between gap-4 bg-gradient-to-b from-[#050811]/82 via-[#050811]/35 to-transparent pb-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <RankBadge rank={activeRank} size="sm" />
              <div className="min-w-0">
                <h1 className="font-display text-lg font-bold tracking-wide text-white sm:text-2xl">
                  Lunar Disc Odyssey
                </h1>
                <p className="truncate text-[11px] text-slate-300 sm:text-xs">
                  ยศ{activeRank.titleTh} ·{' '}
                  {save.hasSavedRun
                    ? `บทที่ ${activeWorld.id} · ${save.savedDistance.toLocaleString()}km`
                    : `บทที่ ${activeWorld.id}: ${activeWorld.nameTh}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="font-mono-num flex h-10 items-center gap-1.5 rounded-lg border border-amber-400/25 bg-[#090e1c]/88 px-3 text-sm font-semibold text-amber-300">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span>{save.stars.toLocaleString()}</span>
              </div>
              <button
                onClick={() => {
                  audio.unlock();
                  updateSave((prev) => ({ ...prev, muted: !prev.muted }));
                }}
                aria-label="เปิด/ปิดเสียง"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#090e1c]/88 text-slate-200 transition hover:border-white/40"
              >
                {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                onClick={() => handleOpenMenu('settings')}
                aria-label="ตั้งค่า"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#090e1c]/88 text-slate-200 transition hover:border-white/40"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Bottom Docked Main Menu with Live Character Preview Switcher */}
          <div className="pointer-events-auto pb-safe px-safe mx-auto w-full max-w-5xl space-y-2">
            <div className="mx-auto flex max-w-md items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#060a16]/82 px-2.5 py-2 shadow-xl">
              <button
                onClick={() => handleCycleCharacter(-1)}
                aria-label="ตัวละครก่อนหน้า"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#0d1428] text-slate-200 transition hover:border-white/40 hover:text-white active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                onClick={() => handleOpenMenu('characters')}
                className="min-w-0 flex-1 text-center transition hover:opacity-90"
              >
                <div className="flex items-center justify-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/40"
                    style={{ backgroundColor: activeCharacter.topColor }}
                  />
                  <span className="font-display truncate text-sm font-bold text-white">
                    {activeCharacter.nameTh}
                  </span>
                </div>
                <div className="truncate text-[11px] text-slate-300">
                  {isCurrentCharacterUnlocked
                    ? activeCharacter.roleTh
                    : `ยังไม่ปลดล็อก · ${activeCharacter.cost.toLocaleString()} ★`}
                </div>
              </button>

              <button
                onClick={() => handleCycleCharacter(1)}
                aria-label="ตัวละครถัดไป"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#0d1428] text-slate-200 transition hover:border-white/40 hover:text-white active:scale-95"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-white/15 bg-[#060a16]/86 p-3 shadow-2xl sm:p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span className="truncate">
                  {activeCharacter.nameTh} · {activeVehicle.nameTh} · <strong className="text-sky-300">{activeWeapon.nameTh}</strong>
                </span>
                <span className="font-mono-num">
                  บอสที่ชนะ {save.bossesDefeated} · ไกลสุด {save.bestDistance.toLocaleString()}km
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                <button
                  onClick={() => {
                    if (!isCurrentCharacterUnlocked) {
                      handleOpenMenu('characters');
                      return;
                    }
                    if (!isCurrentVehicleUnlocked) {
                      handleOpenMenu('hangar');
                      return;
                    }
                    if (!isCurrentWeaponUnlocked) {
                      handleOpenMenu('weapons');
                      return;
                    }
                    handleStartJourney(save.hasSavedRun);
                  }}
                  className={`col-span-2 flex h-12 items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold text-white transition active:scale-[0.98] sm:col-span-1 ${
                    canStartPlay
                      ? 'bg-red-600 hover:bg-red-500'
                      : 'bg-amber-600 hover:bg-amber-500'
                  }`}
                >
                  <Play className="h-4 w-4 fill-white" />
                  <span>
                    {canStartPlay
                      ? save.hasSavedRun
                        ? 'เล่นต่อ'
                        : 'เริ่มลุย'
                      : !isCurrentCharacterUnlocked
                        ? 'ปลดล็อกตัวละคร'
                        : !isCurrentVehicleUnlocked
                          ? 'ปลดล็อกยาน'
                          : 'ปลดล็อกอาวุธ'}
                  </span>
                </button>

                <button
                  onClick={() => handleOpenMenu('weapons')}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-lg border border-sky-400/35 bg-[#0d1832] px-2.5 text-xs font-semibold text-sky-100 transition hover:border-sky-300 hover:bg-[#14254a] whitespace-nowrap"
                >
                  <Crosshair className="h-4 w-4 text-sky-300" />
                  <span>อาวุธ (30)</span>
                </button>

                <button
                  onClick={() => handleOpenMenu('characters')}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#0d1428] px-2.5 text-xs font-semibold text-slate-100 transition hover:border-white/40 hover:bg-[#141f3b] whitespace-nowrap"
                >
                  <User className="h-4 w-4 text-red-400" />
                  <span>ตัวละคร (12)</span>
                </button>

                <button
                  onClick={() => handleOpenMenu('hangar')}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#0d1428] px-2.5 text-xs font-semibold text-slate-100 transition hover:border-white/40 hover:bg-[#141f3b] whitespace-nowrap"
                >
                  <Disc3 className="h-4 w-4 text-slate-200" />
                  <span>ยาน (50)</span>
                </button>

                <button
                  onClick={() => handleOpenMenu('upgrades')}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#0d1428] px-2.5 text-xs font-semibold text-slate-100 transition hover:border-white/40 hover:bg-[#141f3b] whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-4 w-4 text-amber-300" />
                  <span>อัปเกรด</span>
                </button>

                <button
                  onClick={() =>
                    save.hasSavedRun && canStartPlay
                      ? handleStartJourney(false)
                      : handleOpenMenu('settings')
                  }
                  className="flex h-12 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#0d1428] px-2.5 text-xs font-semibold text-slate-100 transition hover:border-white/40 hover:bg-[#141f3b] whitespace-nowrap"
                >
                  {save.hasSavedRun && canStartPlay ? (
                    <>
                      <RotateCcw className="h-4 w-4 text-sky-300" />
                      <span>เริ่มใหม่</span>
                    </>
                  ) : (
                    <>
                      <Settings className="h-4 w-4 text-slate-300" />
                      <span>ตั้งค่า</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === ACTIVE CONTINUOUS GAMEPLAY HUD === */}
      {mode === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
          <div className="pointer-events-auto pt-safe px-safe bg-gradient-to-b from-[#050811]/82 to-transparent pb-3">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4">
              {/* Shields + Current World */}
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#070c1a]/88 px-2.5 py-1.5">
                  {Array.from({ length: hud.maxShields }).map((_, i) => (
                    <Shield
                      key={i}
                      className={`h-4 w-4 ${
                        i < hud.shields ? 'fill-sky-400 text-sky-300' : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
                <div className="hidden text-xs sm:block">
                  <div className="font-semibold text-white">
                    {hud.storyChapterTh}
                  </div>
                  <div className="font-mono-num text-[11px] text-slate-300">
                    {hud.storyActTh} · {hud.speedKmh} km/h
                  </div>
                </div>
              </div>

              {/* Continuous Distance & Next Atmosphere Progress */}
              <div className="min-w-0 flex-1 max-w-md px-1">
                <div className="mb-1 flex items-center justify-between text-[11px] text-slate-200">
                  <span className="font-mono-num">
                    {hud.distance.toLocaleString()}km / {hud.nextWorldAt.toLocaleString()}km
                  </span>
                  <span className="font-mono-num font-semibold text-amber-300">
                    {hud.score.toLocaleString()} คะแนน
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-white to-amber-300 transition-[width] duration-100"
                    style={{ width: `${worldPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="font-mono-num flex h-9 items-center gap-1 rounded-lg border border-amber-400/25 bg-[#070c1a]/88 px-2.5 text-xs font-semibold text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>{hud.starsCollected}</span>
                </div>
                <button
                  onClick={() => updateSave((p) => ({ ...p, muted: !p.muted }))}
                  aria-label="เสียง"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#070c1a]/88 text-slate-200"
                >
                  {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => setMode('paused')}
                  aria-label="พักเกม"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#070c1a]/88 text-slate-200"
                >
                  <Pause className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Boss Health Bar during Dismounted On-Foot Boss Battle */}
            {isBossFight && hud.bossNameTh && (
              <div className="mx-auto mt-2.5 max-w-lg px-1">
                <div className="rounded-xl border border-red-400/45 bg-[#0b0714]/90 px-3.5 py-2 shadow-xl">
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="font-display font-bold text-red-300">
                      บอส #{hud.bossId}: {hud.bossNameTh}{' '}
                      <span className="font-normal text-slate-300">({hud.bossTitleTh})</span>
                    </span>
                    <span className="font-mono-num font-bold text-white">
                      {hud.bossHp.toLocaleString()} / {hud.bossMaxHp.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-300 transition-[width] duration-75"
                      style={{ width: `${bossPct}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Continuous Story Subtitle & Non-Blocking Chapter Banner */}
            {hud.storyLine && !bossVictory && (
              <div className="mx-auto mt-2.5 flex max-w-xl justify-center px-2">
                <div className="w-full rounded-xl border border-sky-300/20 bg-[#050915]/78 px-4 py-2 text-center shadow-lg">
                  <div className="text-[10px] font-semibold tracking-wide text-sky-300">
                    {hud.storySpeaker || hud.storyActTh}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-100 sm:text-[13px]">
                    “{hud.storyLine}”
                  </p>
                </div>
              </div>
            )}
            {!hud.storyLine && !isBossFight && hud.zoneTransitionBanner && (
              <div className="mt-3 flex justify-center">
                <div className="rounded-lg border border-white/15 bg-[#060a16]/78 px-4 py-1.5 text-center shadow-lg">
                  <span className="font-display text-sm font-semibold tracking-wide text-white">
                    {hud.zoneTransitionBanner}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Controls Dock */}
          <div className="pointer-events-auto pb-safe px-safe mx-auto w-full max-w-6xl">
            <div className="flex items-end justify-between gap-2 sm:gap-4">
              {save.showTouchButtons ? (
                <div className="flex items-center gap-2">
                  <button
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      canvasRef.current?.moveLane(-1);
                    }}
                    aria-label="เลี้ยวซ้าย"
                    className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/20 bg-[#080d1d]/82 text-white active:scale-95 active:bg-white/20 sm:h-16 sm:w-16"
                  >
                    <ChevronLeft className="h-7 w-7" />
                  </button>
                  <button
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      canvasRef.current?.moveLane(1);
                    }}
                    aria-label="เลี้ยวขวา"
                    className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/20 bg-[#080d1d]/82 text-white active:scale-95 active:bg-white/20 sm:h-16 sm:w-16"
                  >
                    <ChevronRight className="h-7 w-7" />
                  </button>
                </div>
              ) : (
                <div />
              )}

              {/* 10-Second Speed Boost Gauge */}
              <div className="flex min-w-0 flex-1 max-w-xs flex-col items-center">
                <div className="mb-1 flex w-full items-center justify-between text-[11px] font-medium">
                  <span className={hud.boostActive ? 'text-sky-300' : hud.boostCooldown ? 'text-amber-300' : 'text-slate-200'}>
                    {hud.boostActive
                      ? 'ไฟพ่นเร่งความเร็ว!'
                      : hud.boostCooldown
                        ? 'กำลังชาร์จไฟพ่น...'
                        : 'พลังเร่งความเร็ว 10 วิ'}
                  </span>
                  <span className="font-mono-num text-white">
                    {hud.boostCharge.toFixed(1)}s / 10.0s
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/15 bg-[#080d1d]/88">
                  <div
                    className={`h-full transition-[width] duration-75 ${
                      hud.boostActive
                        ? 'bg-gradient-to-r from-sky-400 via-white to-red-400'
                        : hud.boostCooldown
                          ? 'bg-amber-500/80'
                          : 'bg-gradient-to-r from-sky-500 to-cyan-300'
                    }`}
                    style={{ width: `${boostPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                {save.showTouchButtons && (
                  <button
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      canvasRef.current?.triggerJump();
                    }}
                    aria-label="กระโดด 2 ระดับ"
                    className={`flex h-14 w-14 flex-col items-center justify-center rounded-xl border text-white transition active:scale-95 sm:h-16 sm:w-16 ${
                      hud.jumpsRemaining === 1
                        ? 'border-sky-300/75 bg-sky-500/28'
                        : hud.jumpsRemaining === 0
                          ? 'border-white/10 bg-[#080d1d]/55 text-slate-400'
                          : 'border-white/20 bg-[#080d1d]/82 active:bg-white/20'
                    }`}
                  >
                    <ArrowUp className="h-5 w-5" />
                    <span className="text-[10px] leading-tight">
                      {hud.jumpsRemaining === 1 ? 'โดด 2' : 'โดด'}
                    </span>
                    <div className="mt-0.5 flex items-center gap-1">
                      {Array.from({ length: hud.maxJumps }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 w-1.5 rounded-full transition-colors ${
                            i < hud.jumpsRemaining ? 'bg-sky-300' : 'bg-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </button>
                )}

                {/* Dedicated Hold-to-Fire Button (Winged Lizards & Fat Boss Battles!) */}
                <button
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    canvasRef.current?.toggleFire(true);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    canvasRef.current?.toggleFire(false);
                  }}
                  onPointerLeave={() => canvasRef.current?.toggleFire(false)}
                  onPointerCancel={() => canvasRef.current?.toggleFire(false)}
                  aria-label="ยิงอาวุธ"
                  className={`flex h-14 min-w-[66px] flex-col items-center justify-center rounded-xl border px-2.5 text-xs font-bold transition active:scale-95 sm:h-16 sm:min-w-[78px] ${
                    hud.firing
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-amber-400/55 bg-amber-600/88 text-white hover:bg-amber-500'
                  }`}
                >
                  <Crosshair className="h-5 w-5" />
                  <span className="mt-0.5 text-[10px] leading-none">
                    ยิง<span className="hidden sm:inline"> (Z)</span>
                  </span>
                </button>

                {!isBossFight && (
                  <button
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      canvasRef.current?.toggleBoost(true);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      canvasRef.current?.toggleBoost(false);
                    }}
                    onPointerLeave={() => canvasRef.current?.toggleBoost(false)}
                    onPointerCancel={() => canvasRef.current?.toggleBoost(false)}
                    disabled={hud.boostCooldown}
                    className={`flex h-14 min-w-[70px] flex-col items-center justify-center rounded-xl border px-2.5 text-xs font-bold transition active:scale-95 sm:h-16 sm:min-w-[84px] ${
                      hud.boostActive
                        ? 'border-sky-300 bg-sky-500 text-slate-950'
                        : hud.boostCooldown
                          ? 'border-amber-400/30 bg-amber-950/55 text-amber-300'
                          : 'border-red-400/60 bg-red-600/90 text-white hover:bg-red-500'
                    }`}
                  >
                    <Flame className="h-5 w-5" />
                    <span className="mt-0.5 text-[10px] leading-none">
                      {hud.boostActive ? 'บูสต์' : hud.boostCooldown ? 'ชาร์จ' : '10 วิ'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === 30 WEAPONS ARMORY & UPGRADE SHOWROOM === */}
      {mode === 'weapons' && (
        <WeaponsPanel
          save={save}
          onSelectWeapon={handleSelectWeapon}
          onUnlockWeapon={handleUnlockWeapon}
          onUpgradeWeapon={handleUpgradeWeapon}
          onBack={() => handleOpenMenu('title')}
        />
      )}

      {/* === 12 CHARACTERS SELECT SHOWROOM === */}
      {mode === 'characters' && (
        <CharacterSelectPanel
          save={save}
          onSelectCharacter={handleSelectCharacter}
          onUnlockCharacter={handleUnlockCharacter}
          onBack={() => handleOpenMenu('title')}
          onPlay={() => handleStartJourney(save.hasSavedRun)}
        />
      )}

      {/* === 50 VEHICLES HANGAR & CUSTOMIZATION === */}
      {mode === 'hangar' && (
        <HangarPanel
          save={save}
          onSelectVehicle={handleSelectVehicle}
          onUnlockVehicle={handleUnlockVehicle}
          onCustomize={handleCustomizeVehicle}
          onUpgradeVehicle={handleUpgradeVehicle}
          onBack={() => handleOpenMenu('title')}
          onPlay={() => handleStartJourney(save.hasSavedRun)}
        />
      )}

      {/* === CHARACTER UPGRADES === */}
      {mode === 'upgrades' && (
        <UpgradesPanel
          save={save}
          onUpgrade={handleUpgradeCharacter}
          onBack={() => handleOpenMenu('title')}
        />
      )}

      {/* === SETTINGS MODAL === */}
      {mode === 'settings' && (
        <SettingsModal
          save={save}
          onUpdate={(patch) => updateSave((prev) => ({ ...prev, ...patch }))}
          onBack={() => setMode(prevMode === 'settings' ? 'title' : prevMode)}
        />
      )}

      {/* === PAUSE OVERLAY === */}
      {mode === 'paused' && (
        <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#050811]/72 p-4">
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#080d1d] p-5 text-center shadow-2xl">
            <h2 className="font-display text-xl font-bold text-white">พักเกม</h2>
            <p className="mt-1 text-xs text-slate-300">
              บันทึกอัตโนมัติแล้ว · {hud.worldNameTh} · {hud.distance.toLocaleString()}km
            </p>
            <div className="mt-5 space-y-2">
              <button
                onClick={() => setMode('playing')}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-red-600 text-sm font-semibold text-white hover:bg-red-500"
              >
                <Play className="h-4 w-4 fill-white" />
                <span>เล่นต่อ</span>
              </button>
              <button
                onClick={() => handleStartJourney(false)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0e162c] text-sm font-semibold text-white hover:border-white/40"
              >
                <RotateCcw className="h-4 w-4" />
                <span>เริ่มเดินทางใหม่จาก 0km</span>
              </button>
              <button
                onClick={() => handleOpenMenu('weapons')}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-sky-400/30 bg-[#0d1832] text-sm font-semibold text-sky-100 hover:border-sky-300"
              >
                <Crosshair className="h-4 w-4 text-sky-300" />
                <span>เปลี่ยน / อัปเกรดอาวุธ (30 แบบ)</span>
              </button>
              <button
                onClick={() => handleOpenMenu('settings')}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0e162c] text-sm font-semibold text-slate-200 hover:border-white/40"
              >
                <Settings className="h-4 w-4" />
                <span>ตั้งค่าเสียง / กราฟิก</span>
              </button>
              <button
                onClick={() => handleOpenMenu('title')}
                className="h-10 w-full rounded-lg text-xs font-medium text-slate-400 hover:text-white"
              >
                กลับหน้าหลัก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === CONTINUOUS NON-BLOCKING BOSS VICTORY & ASTRONAUT RANK PROMOTION === */}
      {mode === 'playing' && bossVictory && hud.phase === 'bossVictory' && (
        <div className="pointer-events-none absolute inset-x-0 top-20 z-30 flex justify-center px-4 sm:top-24">
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-amber-400/50 bg-[#080e20]/92 p-4 text-center shadow-2xl sm:p-5">
            <div className="flex items-center justify-center gap-3">
              <RankBadge rank={bossVictory.rank} size="sm" />
              <div className="text-left">
                <p className="text-[11px] font-semibold tracking-wide text-amber-300">
                  {bossVictory.isNewRank ? 'เลื่อนยศนักบินอวกาศใหม่!' : 'พิชิตบอสสำเร็จ!'} · +{bossVictory.starReward} ★
                </p>
                <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                  ยศ{bossVictory.rank.titleTh} ({bossVictory.rank.level}/20)
                </h2>
              </div>
            </div>

            {bossVictory.storyVictoryLine && (
              <p className="mt-2.5 text-xs leading-relaxed text-slate-200">
                “{bossVictory.storyVictoryLine}”
              </p>
            )}

            <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-sky-200">
              <span>กำลังเชื่อมต่อสู่บทที่ {bossVictory.nextWorldId}: {bossVictory.nextWorldNameTh}</span>
              <button
                onClick={handleContinueAfterBoss}
                className="shrink-0 rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-slate-950 transition hover:bg-amber-400 active:scale-95"
              >
                ไปต่อทันที
              </button>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-sky-300 transition-[width] duration-75"
                style={{ width: `${Math.round((1 - hud.bossVictoryCountdownPct) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* === GAME OVER MODAL (Resume directly from auto-saved distance!) === */}
      {mode === 'gameOver' && (
        <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#050811]/78 p-4">
          <div className="w-full max-w-sm rounded-xl border border-red-500/35 bg-[#080d1d] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">เกราะแตก!</h2>
            <p className="mt-1 text-xs text-slate-300">
              บันทึกจุดล่าสุดไว้ที่ {resultHud.worldNameTh} · {resultHud.distance.toLocaleString()}km
            </p>
            <div className="font-mono-num mt-4 space-y-1.5 rounded-lg bg-white/5 p-3 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>ระยะทาง</span>
                <strong className="text-white">{resultHud.distance.toLocaleString()}km</strong>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>คะแนน</span>
                <strong className="text-white">{resultHud.score.toLocaleString()}</strong>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>ดาวที่เก็บได้</span>
                <strong className="text-amber-300">{resultHud.starsCollected} ★</strong>
              </div>
            </div>
            <div className="mt-5 space-y-2">
              <button
                onClick={() => handleStartJourney(true)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-red-600 text-sm font-semibold text-white hover:bg-red-500"
              >
                <Play className="h-4 w-4 fill-white" />
                <span>เล่นต่อจาก {resultHud.distance.toLocaleString()}km</span>
              </button>
              <button
                onClick={() => handleStartJourney(false)}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0e162c] text-xs font-semibold text-slate-200 hover:border-white/40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>เริ่มใหม่จาก 0km</span>
              </button>
              <button
                onClick={() => handleOpenMenu('upgrades')}
                className="h-10 w-full rounded-lg border border-white/15 bg-[#0e162c] text-xs font-semibold text-slate-200 hover:border-white/40"
              >
                อัปเกรดเกราะและพลัง
              </button>
              <button
                onClick={() => handleOpenMenu('title')}
                className="h-9 w-full text-xs text-slate-400 hover:text-white"
              >
                กลับหน้าหลัก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
