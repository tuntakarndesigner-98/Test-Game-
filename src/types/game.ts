export type VehicleArchetype =
  | 'disc'
  | 'saucer'
  | 'ring'
  | 'hex'
  | 'wing'
  | 'prism'
  | 'lotus'
  | 'turbine'
  | 'catamaran'
  | 'crown';

export type RimGlowStyle = 'minimal' | 'dual' | 'segmented' | 'pulse';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type ScreenMode =
  | 'title'
  | 'playing'
  | 'paused'
  | 'gameOver'
  | 'hangar'
  | 'characters'
  | 'weapons'
  | 'upgrades'
  | 'settings';

export type CharacterStyle =
  | 'hoodie'
  | 'astronaut'
  | 'ronin'
  | 'android'
  | 'mystic'
  | 'pilot'
  | 'sovereign';

export interface CharacterDef {
  id: number; // 1..12
  nameTh: string;
  nameEn: string;
  roleTh: string;
  style: CharacterStyle;
  topColor: string;
  bottomColor: string;
  shoeColor: string;
  accentColor: string;
  faceColor: string;
  visorColor: string;
  hasCape: boolean;
  hasHalo: boolean;
  hasHelmet: boolean;
  hasCrown: boolean;
  hasBackpack: boolean;
  hasScarf: boolean;
  hasBrimHat: boolean;
  cost: number;
  bonusSpeed: number; // m/s bonus
  bonusHandling: number; // handling factor bonus
  bonusAuraPct: number; // % score bonus
  bonusShield: number; // +0 or +1 extra shield
}

export type ObstacleKind =
  | 'monolith'
  | 'barrier'
  | 'pillar'
  | 'gate'
  | 'crystal'
  | 'drone';

export type WeaponCategory = 'short' | 'long' | 'flame' | 'rapid' | 'explosive';

export interface WeaponDef {
  id: number; // 1..30
  nameTh: string;
  nameEn: string;
  category: WeaponCategory;
  categoryTh: string;
  tier: 'Standard' | 'Tactical' | 'Heavy' | 'Plasma' | 'Cosmic';
  bodyColor: string;
  accentColor: string;
  projectileColor: string;
  damage: number; // base damage per shot
  fireRate: number; // shots per second
  projectileSpeed: number; // m/s
  spread: number; // lateral spread radians/offset
  pellets: number; // projectiles per trigger
  blastRadius: number; // > 0 for explosive AoE
  range: number; // max travel distance
  cost: number; // stars to unlock
}

export type BossHeadwear =
  | 'chef'
  | 'crown'
  | 'horns'
  | 'kabuto'
  | 'pirate'
  | 'antenna'
  | 'wizard'
  | 'astronaut'
  | 'headphones'
  | 'mohawk'
  | 'tophat'
  | 'halo'
  | 'beret'
  | 'viking'
  | 'jester'
  | 'cap'
  | 'turban'
  | 'pharaoh'
  | 'cactus'
  | 'ufo';

export type BossAccessory =
  | 'apron'
  | 'cape'
  | 'jetpack'
  | 'wings'
  | 'belt'
  | 'shield'
  | 'tie'
  | 'scarf'
  | 'rings'
  | 'spikes';

export interface BossBotDef {
  id: number; // 1..20
  nameTh: string;
  titleTh: string;
  bodyColor: string;
  bellyColor: string;
  outfitColor: string;
  accentColor: string;
  eyeColor: string;
  headwear: BossHeadwear;
  accessory: BossAccessory;
  eyeStyle: 'visor' | 'round' | 'angry' | 'cyclops' | 'shades';
  hasMustache: boolean;
  scaleFactor: number; // subtle girth/height variation
  baseHp: number;
  attackPattern: 'bolts' | 'wave' | 'spread' | 'barrage';
}

export interface AstronautRank {
  level: number; // 1..20
  titleTh: string;
  titleEn: string;
  tierColor: string;
  accentColor: string;
  stars: number; // 1..5 stars on insignia
  chevrons: number; // 0..3 chevrons
  hasWings: boolean;
  hasCrown: boolean;
}

export interface BossVictoryPayload {
  boss: BossBotDef;
  worldId: number;
  nextWorldId: number;
  nextWorldNameTh: string;
  starReward: number;
  rank: AstronautRank;
  isNewRank: boolean;
  bossesDefeated: number;
  storyVictoryLine?: string;
}

export interface WorldConfig {
  id: number; // 1..30
  nameTh: string;
  nameEn: string;
  themeLabel: string;
  skyTop: string;
  skyBottom: string;
  nebulaPrimary: string;
  nebulaSecondary: string;
  fogColor: string;
  fogDensity: number;
  moonColor: string;
  moonGlow: string;
  moonScale: number;
  planetColorA: string;
  planetColorB: string;
  planetAtmosphere: string;
  planetHasRing: boolean;
  roadColor: string;
  roadStripe: string;
  roadRail: string;
  treeFoliageA: string;
  treeFoliageB: string;
  treeTrunk: string;
  handsColor: string;
  oceanColor: string;
  oceanGlow: string;
  accentColor: string;
  obstacleColor: string;
  obstacleEmissive: string;
  keyLightColor: string;
  hemiSkyColor: string;
  hemiGroundColor: string;
  baseSpeed: number; // m/s equivalent
  difficultyMultiplier: number;
  rewardMultiplier: number;
}

export interface StageConfig {
  worldId: number;
  stageNum: number; // 1..10
  key: string; // "w-s"
  distanceGoal: number; // meters
  targetSpeed: number;
  spawnInterval: number; // seconds base
  obstacleDensity: number; // 0.35..0.95
  starReward: number;
}

export interface VehicleStats {
  speed: number; // 1..100
  handling: number; // 1..100
  boost: number; // 1..100
  shield: number; // 1..100
}

export interface VehicleDef {
  id: number; // 1..50
  nameTh: string;
  nameEn: string;
  series: string;
  tier: 'Standard' | 'Advanced' | 'Elite' | 'Mythic' | 'Cosmic';
  archetype: VehicleArchetype;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  defaultAura: string;
  defaultFlame: string;
  defaultRimStyle: RimGlowStyle;
  metalness: number;
  roughness: number;
  cost: number;
  baseStats: VehicleStats;
}

export interface VehicleCustom {
  hullColor: string;
  auraColor: string;
  flameColor: string;
  rimStyle: RimGlowStyle;
  engineLv: number; // 0..10
  stabilityLv: number; // 0..10
  reactorLv: number; // 0..10
}

export interface CharacterUpgrades {
  auraPower: number; // 0..10
  thrusterForce: number; // 0..10
  reflexAgility: number; // 0..10
  shieldMatrix: number; // 0..4 (adds +0..+4 hits absorbed -> 1..5 total shields)
  starMagnet: number; // 0..10
  boostEfficiency: number; // 0..10
}

export interface ColorPreset {
  id: string;
  nameTh: string;
  hex: string;
  secondary?: string;
}

export interface SaveData {
  stars: number;
  bestScore: number;
  bestDistance: number;
  // Auto-save continuous journey state
  hasSavedRun: boolean;
  savedDistance: number;
  savedScore: number;
  selectedWorld: number;
  selectedVehicleId: number;
  selectedCharacterId: number;
  selectedWeaponId: number;
  unlockedVehicles: number[];
  unlockedCharacters: number[];
  unlockedWeapons: number[];
  weaponLevels: Record<number, number>; // 0..10
  vehicleCustoms: Record<number, VehicleCustom>;
  characterUpgrades: CharacterUpgrades;
  bossesDefeated: number;
  astronautRank: number; // 1..20
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  showTouchButtons: boolean;
}

export interface AutoSaveSnapshot {
  distance: number;
  score: number;
  worldId: number;
  starsDelta: number;
}

export interface GameHUDState {
  distance: number;
  nextWorldAt: number;
  worldProgress: number; // 0..1 within current world biome
  worldId: number;
  worldNameTh: string;
  worldThemeLabel: string;
  loopCount: number;
  speedKmh: number;
  score: number;
  starsCollected: number;
  shields: number;
  maxShields: number;
  boostCharge: number; // 0..10 seconds
  boostMax: number; // 10 seconds
  boostActive: boolean;
  boostCooldown: boolean;
  combo: number;
  invulnerable: boolean;
  hitFlash: number; // 0..1
  zoneTransitionBanner: string | null;
  storyActTh: string;
  storyChapterTh: string;
  storyLine: string | null;
  storySpeaker: string | null;
  bossVictoryCountdownPct: number; // 1 -> 0 auto-continue progress bar
  jumpsRemaining: number; // 0..2
  maxJumps: number;
  // Combat / Boss Battle HUD fields
  phase: 'running' | 'bossIntro' | 'bossFight' | 'bossVictory';
  weaponId: number;
  weaponNameTh: string;
  weaponLevel: number;
  firing: boolean;
  lizardsKilled: number;
  bossNameTh: string | null;
  bossTitleTh: string | null;
  bossId: number;
  bossHp: number;
  bossMaxHp: number;
  astronautRank: number;
}
