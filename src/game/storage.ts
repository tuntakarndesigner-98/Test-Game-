import { getVehicle } from '../data/vehicles';
import { CharacterUpgrades, SaveData, VehicleCustom } from '../types/game';

const STORAGE_KEY = 'lunar_disc_odyssey_save_v1';

/** Distance (in KM) before the boss encounter and chapter transition to the next world */
export const WORLD_LENGTH_METERS = 10000;
/** Displayed KM gained per physical world unit travelled (keeps 10,000 KM chapters exciting ~65s each) */
export const KM_PER_WORLD_UNIT = 3.8;

export function getWorldIdForDistance(distance: number): { worldId: number; loopCount: number; localProgress: number; nextWorldAt: number } {
  const safeDist = Math.max(0, distance);
  const worldIndex = Math.floor(safeDist / WORLD_LENGTH_METERS);
  const worldId = (worldIndex % 30) + 1;
  const loopCount = Math.floor(worldIndex / 30) + 1;
  const localProgress = (safeDist % WORLD_LENGTH_METERS) / WORLD_LENGTH_METERS;
  const nextWorldAt = (worldIndex + 1) * WORLD_LENGTH_METERS;
  return { worldId, loopCount, localProgress, nextWorldAt };
}

export function getDefaultVehicleCustom(vehicleId: number): VehicleCustom {
  const v = getVehicle(vehicleId);
  return {
    hullColor: v.primaryColor,
    auraColor: v.defaultAura,
    flameColor: v.defaultFlame,
    rimStyle: v.defaultRimStyle,
    engineLv: 0,
    stabilityLv: 0,
    reactorLv: 0,
  };
}

function detectDefaultQuality(): SaveData['graphicsQuality'] {
  if (typeof window === 'undefined') return 'medium';
  const isTouch =
    window.matchMedia?.('(pointer: coarse)').matches ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  return isTouch ? 'medium' : 'high';
}

export function createDefaultSave(): SaveData {
  return {
    stars: 600,
    bestScore: 0,
    bestDistance: 0,
    hasSavedRun: false,
    savedDistance: 0,
    savedScore: 0,
    selectedWorld: 1,
    selectedVehicleId: 1,
    selectedCharacterId: 1,
    selectedWeaponId: 1,
    unlockedVehicles: [1],
    unlockedCharacters: [1],
    unlockedWeapons: [1],
    weaponLevels: { 1: 0 },
    vehicleCustoms: {
      1: getDefaultVehicleCustom(1),
    },
    characterUpgrades: {
      auraPower: 0,
      thrusterForce: 0,
      reflexAgility: 0,
      shieldMatrix: 0,
      starMagnet: 0,
      boostEfficiency: 0,
    },
    bossesDefeated: 0,
    astronautRank: 1,
    musicVolume: 0.55,
    sfxVolume: 0.72,
    muted: false,
    graphicsQuality: detectDefaultQuality(),
    showTouchButtons: true,
  };
}

export function loadSave(): SaveData {
  const def = createDefaultSave();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const savedDistance = typeof parsed.savedDistance === 'number' ? Math.max(0, parsed.savedDistance) : 0;
    const bestDistance = typeof parsed.bestDistance === 'number' ? Math.max(savedDistance, parsed.bestDistance) : savedDistance;
    const worldInfo = getWorldIdForDistance(savedDistance);
    return {
      ...def,
      ...parsed,
      savedDistance,
      bestDistance,
      savedScore: typeof parsed.savedScore === 'number' ? Math.max(0, parsed.savedScore) : 0,
      hasSavedRun: Boolean(parsed.hasSavedRun && savedDistance > 60),
      selectedWorld: worldInfo.worldId,
      selectedCharacterId:
        typeof parsed.selectedCharacterId === 'number' ? parsed.selectedCharacterId : 1,
      selectedWeaponId:
        typeof parsed.selectedWeaponId === 'number' ? parsed.selectedWeaponId : 1,
      unlockedVehicles: Array.isArray(parsed.unlockedVehicles) && parsed.unlockedVehicles.length > 0
        ? Array.from(new Set([1, ...parsed.unlockedVehicles]))
        : [1],
      unlockedCharacters:
        Array.isArray(parsed.unlockedCharacters) && parsed.unlockedCharacters.length > 0
          ? Array.from(new Set([1, ...parsed.unlockedCharacters]))
          : [1],
      unlockedWeapons:
        Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
          ? Array.from(new Set([1, ...parsed.unlockedWeapons]))
          : [1],
      weaponLevels: {
        ...def.weaponLevels,
        ...(parsed.weaponLevels ?? {}),
      },
      bossesDefeated: typeof parsed.bossesDefeated === 'number' ? Math.max(0, parsed.bossesDefeated) : 0,
      astronautRank:
        typeof parsed.astronautRank === 'number'
          ? Math.max(1, Math.min(20, parsed.astronautRank))
          : 1,
      vehicleCustoms: {
        ...def.vehicleCustoms,
        ...(parsed.vehicleCustoms ?? {}),
      },
      characterUpgrades: {
        ...def.characterUpgrades,
        ...(parsed.characterUpgrades ?? {}),
      },
    };
  } catch {
    return def;
  }
}

let pendingSaveTimer: number | null = null;
let latestSaveData: SaveData | null = null;

export function persistSave(data: SaveData): void {
  latestSaveData = data;
  if (pendingSaveTimer !== null) return;
  const flush = () => {
    pendingSaveTimer = null;
    if (!latestSaveData) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(latestSaveData));
    } catch {
      // Ignore storage quota errors on private browsing
    }
  };
  pendingSaveTimer = window.setTimeout(flush, 180);
}

export function getVehicleCustom(save: SaveData, vehicleId: number): VehicleCustom {
  return save.vehicleCustoms[vehicleId] ?? getDefaultVehicleCustom(vehicleId);
}

export function getCharUpgradeCost(key: keyof CharacterUpgrades, level: number): number {
  const base = key === 'shieldMatrix' ? 280 : 120;
  return Math.round(base * Math.pow(1.48, level));
}

export function getVehicleUpgradeCost(level: number): number {
  return Math.round(140 * Math.pow(1.42, level));
}
