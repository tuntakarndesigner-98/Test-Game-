import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getAstronautRank, getBossForWorld, getBossMaxHp } from '../data/bosses';
import { getCharacter } from '../data/characters';
import { getStoryChapter } from '../data/story';
import { getVehicle } from '../data/vehicles';
import { getWeapon, getWeaponStatsAtLevel } from '../data/weapons';
import { getWorld } from '../data/worlds';
import { CosmicAudioEngine } from '../game/audioEngine';
import {
  buildDropRocketMesh,
  buildFatBossMesh,
  buildWeaponMesh,
  createLizardSharedAssets,
  DropRocketRig,
  FatBossRig,
  WingedLizardRig,
} from '../game/combatBuilder';
import {
  getVehicleCustom,
  getWorldIdForDistance,
  KM_PER_WORLD_UNIT,
  WORLD_LENGTH_METERS,
} from '../game/storage';
import {
  createBrushedSilverTexture,
  createGlowSpriteTexture,
} from '../game/textures';
import { buildPlayerRig, PlayerRig } from '../game/vehicleBuilder';
import {
  buildWorldEnvironment,
  getBiomeForWorld,
  LANE_POSITIONS,
  ROAD_LENGTH,
  WorldEnvironment,
} from '../game/worldBuilder';
import {
  AutoSaveSnapshot,
  BossBotDef,
  BossVictoryPayload,
  GameHUDState,
  GraphicsQuality,
  ObstacleKind,
  SaveData,
  ScreenMode,
} from '../types/game';

export interface GameCanvasHandle {
  startJourney: (resume: boolean) => void;
  moveLane: (dir: -1 | 1) => void;
  triggerJump: () => void;
  toggleBoost: (active?: boolean) => void;
  toggleFire: (active: boolean) => void;
  continueAfterBoss: () => void;
  resetForMenu: () => void;
}

interface GameCanvasProps {
  save: SaveData;
  mode: ScreenMode;
  audio: CosmicAudioEngine;
  onHUDUpdate: (hud: GameHUDState) => void;
  onAutoSave: (snap: AutoSaveSnapshot) => void;
  onBossDefeated: (payload: BossVictoryPayload) => void;
  onGameOver: (hud: GameHUDState) => void;
  onAutoPause: () => void;
}

interface ActiveObstacle {
  mesh: THREE.Group;
  kind: ObstacleKind;
  x: number;
  baseX: number;
  z: number;
  halfW: number;
  height: number;
  oscPhase: number;
  oscAmp: number;
  active: boolean;
}

interface ActiveOrb {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  phase: number;
  active: boolean;
}

interface Spark {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface ActiveLizard {
  rig: WingedLizardRig;
  x: number;
  baseX: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  phase: number;
  flashTimer: number;
  active: boolean;
}

interface ActiveBullet {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  blastRadius: number;
  travelled: number;
  maxRange: number;
  isFlame: boolean;
  isExplosive: boolean;
  color: THREE.Color;
  active: boolean;
}

interface ActiveBossShot {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  isWave: boolean;
  active: boolean;
}

const BOOST_MAX_SECONDS = 10.0;
const MAX_JUMPS = 2;
const JUMP_V1 = 14.2; // Clears low barriers & drones (apex ~3.5m)
const JUMP_V2 = 15.6; // Clears tall monoliths, gates, pillars & spires (apex ~6.0m+)
const BOSS_ARENA_Z = -38; // Further down the highway for clearer framing and dodge reaction time
const BOSS_ROCKET_FALL_TIME = 1.05; // Rocket plunges down from orbit
const BOSS_REVEAL_TIME = 1.0; // Boss springs out of the smoke after impact explosion
const BOSS_INTRO_TOTAL = BOSS_ROCKET_FALL_TIME + BOSS_REVEAL_TIME;
const BOSS_VICTORY_DURATION = 4.6; // Seconds before auto-continuing seamlessly to the next chapter
const _vec3 = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')
  );
}

function pixelRatioFor(
  quality: GraphicsQuality,
  isSoftware: boolean,
  isMobile: boolean,
  adaptiveScale = 1.0
): number {
  if (isSoftware) return 1;
  const dpr = window.devicePixelRatio || 1;
  let cap = 1.75;
  if (quality === 'low') cap = isMobile ? 0.9 : 1.0;
  else if (quality === 'medium') cap = isMobile ? 1.15 : 1.35;
  else cap = isMobile ? 1.35 : 1.75;
  return Math.max(0.65, Math.min(dpr, cap) * adaptiveScale);
}

export const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(
  function GameCanvas(
    { save, mode, audio, onHUDUpdate, onAutoSave, onBossDefeated, onGameOver, onAutoPause },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    const saveRef = useRef(save);
    saveRef.current = save;
    const modeRef = useRef(mode);
    modeRef.current = mode;
    const callbacksRef = useRef({ onHUDUpdate, onAutoSave, onBossDefeated, onGameOver, onAutoPause });
    callbacksRef.current = { onHUDUpdate, onAutoSave, onBossDefeated, onGameOver, onAutoPause };

    const simRef = useRef({
      running: false,
      distance: 0,
      worldId: save.selectedWorld,
      loopCount: 1,
      speed: 34,
      score: 0,
      starsCollected: 0,
      pendingStarBank: 0,
      combo: 0,
      comboTimer: 0,
      shields: 1,
      maxShields: 1,
      invulnTimer: 0,
      hitFlash: 0,
      shakeTimer: 0,
      boostCharge: BOOST_MAX_SECONDS,
      boostActive: false,
      boostCooldown: false,
      boostVisual: 0,
      laneIndex: 1,
      playerX: 0,
      targetX: 0,
      playerY: 0.72,
      vy: 0,
      grounded: true,
      jumpsUsed: 0,
      jumpRingTimer: 0,
      jumpRingX: 0,
      jumpRingY: 0.72,
      jumpKickPitch: 0,
      bankAngle: 0,
      pitchAngle: 0,
      spawnTimer: 1.0,
      orbSpawnTimer: 0.5,
      hudEmitTimer: 0,
      autoSaveTimer: 0,
      zoneBannerTimer: 0,
      zoneBannerText: null as string | null,
      hangarYaw: 0.55,
      hangarPitch: 0.22,
      // Combat / Winged Lizard / Fat Boss Battle state
      phase: 'running' as 'running' | 'bossIntro' | 'bossFight' | 'bossVictory',
      nextBossDistance: WORLD_LENGTH_METERS,
      firing: false,
      fireCooldown: 0,
      weaponRecoil: 0,
      lizardSpawnTimer: 3.2,
      lizardsKilled: 0,
      dismountBlend: 0, // 0 = riding silver disc, 1 = standing on foot fighting boss
      bossIntroTimer: 0,
      bossRocketExploded: false,
      rocketTrailTimer: 0,
      rocketFlashTimer: 0,
      bossAttackTimer: 1.5,
      bossMovePhase: 0,
      bossFlashTimer: 0,
      bossHp: 0,
      bossMaxHp: 1,
      activeBossDef: null as BossBotDef | null,
      blastTimer: 0,
      // Continuous story & seamless chapter transition state
      storyBeatMask: 0,
      storyLineText: null as string | null,
      storySpeakerText: null as string | null,
      storyLineTimer: 0,
      bossVictoryTimer: 0,
    });

    const sceneApiRef = useRef<{
      applyWorldTarget: (worldId: number, instant?: boolean) => void;
      rebuildPlayer: (vehicleId: number) => void;
      applyQuality: (quality: GraphicsQuality) => void;
      clearEntities: () => void;
      emitJumpBurst: (level: 1 | 2) => void;
      startBossEncounter: (worldId: number, loopCount: number) => void;
      clearBoss: () => void;
    } | null>(null);

    const lastWorldRef = useRef(save.selectedWorld);
    const lastQualityRef = useRef(save.graphicsQuality);
    const lastPlayerKeyRef = useRef('');

    const emitAutoSaveNow = () => {
      const sim = simRef.current;
      const bank = sim.pendingStarBank;
      sim.pendingStarBank = 0;
      callbacksRef.current.onAutoSave({
        distance: Math.round(sim.distance),
        score: Math.round(sim.score),
        worldId: sim.worldId,
        starsDelta: bank,
      });
    };

    const buildHUDPayload = (): GameHUDState => {
      const sim = simRef.current;
      const wInfo = getWorldIdForDistance(sim.distance);
      const wCfg = getWorld(sim.phase === 'running' ? wInfo.worldId : sim.worldId);
      const wp = getWeapon(saveRef.current.selectedWeaponId);
      const wpLv = saveRef.current.weaponLevels[wp.id] ?? 0;
      const prevThreshold = sim.nextBossDistance - WORLD_LENGTH_METERS;
      const segProgress = Math.max(0, Math.min(1, (sim.distance - prevThreshold) / WORLD_LENGTH_METERS));
      const chapter = getStoryChapter(wCfg.id, sim.loopCount);
      return {
        distance: Math.round(sim.distance),
        nextWorldAt: sim.nextBossDistance,
        worldProgress: sim.phase === 'running' ? segProgress : 1,
        worldId: wCfg.id,
        worldNameTh: wCfg.nameTh,
        worldThemeLabel: wCfg.themeLabel,
        loopCount: sim.loopCount,
        speedKmh: Math.round(sim.speed * 3.6),
        score: Math.round(sim.score),
        starsCollected: sim.starsCollected,
        shields: sim.shields,
        maxShields: sim.maxShields,
        boostCharge: +sim.boostCharge.toFixed(1),
        boostMax: BOOST_MAX_SECONDS,
        boostActive: sim.boostActive,
        boostCooldown: sim.boostCooldown,
        combo: sim.combo,
        invulnerable: sim.invulnTimer > 0,
        hitFlash: sim.hitFlash,
        zoneTransitionBanner: sim.zoneBannerTimer > 0 ? sim.zoneBannerText : null,
        storyActTh: chapter.actTitleTh,
        storyChapterTh: chapter.chapterTitleTh,
        storyLine: sim.storyLineTimer > 0 ? sim.storyLineText : null,
        storySpeaker: sim.storyLineTimer > 0 ? sim.storySpeakerText : null,
        bossVictoryCountdownPct:
          sim.phase === 'bossVictory'
            ? Math.max(0, Math.min(1, sim.bossVictoryTimer / BOSS_VICTORY_DURATION))
            : 0,
        jumpsRemaining: Math.max(0, MAX_JUMPS - sim.jumpsUsed),
        maxJumps: MAX_JUMPS,
        phase: sim.phase,
        weaponId: wp.id,
        weaponNameTh: wp.nameTh,
        weaponLevel: wpLv,
        firing: sim.firing,
        lizardsKilled: sim.lizardsKilled,
        bossNameTh: sim.activeBossDef?.nameTh ?? null,
        bossTitleTh: sim.activeBossDef?.titleTh ?? null,
        bossId: sim.activeBossDef?.id ?? 0,
        bossHp: Math.max(0, Math.round(sim.bossHp)),
        bossMaxHp: Math.max(1, Math.round(sim.bossMaxHp)),
        astronautRank: saveRef.current.astronautRank,
      };
    };

    const advanceAfterBoss = () => {
      const sim = simRef.current;
      if (sim.phase !== 'bossVictory') return;
      const nextInfo = getWorldIdForDistance(sim.nextBossDistance + 2);
      sim.worldId = nextInfo.worldId;
      sim.loopCount = nextInfo.loopCount;
      sim.nextBossDistance += WORLD_LENGTH_METERS;
      sim.phase = 'running';
      sim.bossVictoryTimer = 0;
      sim.activeBossDef = null;
      sim.bossHp = 0;
      sim.firing = false;
      sim.invulnTimer = 2.2;
      sim.shields = Math.min(sim.maxShields, sim.shields + 1);
      sim.spawnTimer = 1.6;
      sim.lizardSpawnTimer = 3.4;
      sim.speed = Math.max(24, getWorld(nextInfo.worldId).baseSpeed * 0.78);
      const nextChapter = getStoryChapter(nextInfo.worldId, nextInfo.loopCount);
      sim.storyBeatMask = 0;
      sim.storySpeakerText = nextChapter.chapterTitleTh;
      sim.storyLineText = nextChapter.introLineTh;
      sim.storyLineTimer = 5.4;
      sim.zoneBannerText = nextChapter.chapterTitleTh;
      sim.zoneBannerTimer = 2.8;
      sceneApiRef.current?.clearBoss();
      sceneApiRef.current?.applyWorldTarget(nextInfo.worldId, false);
      audio.playZoneShift();
      emitAutoSaveNow();
      callbacksRef.current.onHUDUpdate(buildHUDPayload());
    };

    const performJump = () => {
      const sim = simRef.current;
      if (modeRef.current !== 'playing' || !sim.running) return;
      if (sim.grounded || sim.jumpsUsed === 0) {
        sim.vy = JUMP_V1;
        sim.grounded = false;
        sim.jumpsUsed = 1;
        sim.jumpKickPitch = -0.22;
        audio.playJump();
        sceneApiRef.current?.emitJumpBurst(1);
        callbacksRef.current.onHUDUpdate(buildHUDPayload());
      } else if (sim.jumpsUsed < MAX_JUMPS) {
        sim.vy = JUMP_V2;
        sim.jumpsUsed = 2;
        sim.jumpRingTimer = 0.48;
        sim.jumpRingX = sim.playerX;
        sim.jumpRingY = Math.max(0.4, sim.playerY - 0.15);
        sim.jumpKickPitch = -0.36;
        audio.playDoubleJump();
        sceneApiRef.current?.emitJumpBurst(2);
        callbacksRef.current.onHUDUpdate(buildHUDPayload());
      }
    };

    useImperativeHandle(ref, () => ({
      startJourney(resume: boolean) {
        const s = saveRef.current;
        const character = getCharacter(s.selectedCharacterId);
        const startDist = resume && s.hasSavedRun ? s.savedDistance : 0;
        const startScore = resume && s.hasSavedRun ? s.savedScore : 0;
        const wInfo = getWorldIdForDistance(startDist);
        const world = getWorld(wInfo.worldId);
        const sim = simRef.current;

        if (lastWorldRef.current !== wInfo.worldId) {
          lastWorldRef.current = wInfo.worldId;
          sceneApiRef.current?.applyWorldTarget(wInfo.worldId, true);
        }
        sceneApiRef.current?.clearEntities();

        const maxShields = 1 + Math.min(4, s.characterUpgrades.shieldMatrix) + character.bonusShield;

        sim.running = true;
        sim.distance = startDist;
        sim.worldId = wInfo.worldId;
        sim.loopCount = wInfo.loopCount;
        sim.speed = world.baseSpeed * 0.72;
        sim.score = startScore;
        sim.starsCollected = 0;
        sim.pendingStarBank = 0;
        sim.combo = 0;
        sim.comboTimer = 0;
        sim.shields = maxShields;
        sim.maxShields = maxShields;
        sim.invulnTimer = 1.6;
        sim.hitFlash = 0;
        sim.shakeTimer = 0;
        sim.boostCharge = BOOST_MAX_SECONDS;
        sim.boostActive = false;
        sim.boostCooldown = false;
        sim.boostVisual = 0;
        sim.laneIndex = 1;
        sim.playerX = 0;
        sim.targetX = 0;
        sim.playerY = 0.72;
        sim.vy = 0;
        sim.grounded = true;
        sim.jumpsUsed = 0;
        sim.jumpRingTimer = 0;
        sim.jumpKickPitch = 0;
        sim.spawnTimer = 1.1;
        sim.orbSpawnTimer = 0.4;
        sim.autoSaveTimer = 0;
        sim.phase = 'running';
        sim.nextBossDistance = (Math.floor(startDist / WORLD_LENGTH_METERS) + 1) * WORLD_LENGTH_METERS;
        sim.firing = false;
        sim.fireCooldown = 0;
        sim.lizardSpawnTimer = 2.8;
        sim.lizardsKilled = 0;
        sim.dismountBlend = 0;
        sim.activeBossDef = null;
        sim.bossHp = 0;
        sim.bossVictoryTimer = 0;
        sceneApiRef.current?.clearBoss();
        const startChapter = getStoryChapter(world.id, wInfo.loopCount);
        const startSegPct = (startDist % WORLD_LENGTH_METERS) / WORLD_LENGTH_METERS;
        sim.storyBeatMask =
          (startSegPct >= 0.25 ? 1 : 0) |
          (startSegPct >= 0.5 ? 2 : 0) |
          (startSegPct >= 0.75 ? 4 : 0);
        sim.storySpeakerText = resume && startDist > 60 ? 'ดำเนินเรื่องต่อ' : startChapter.chapterTitleTh;
        sim.storyLineText = startChapter.introLineTh;
        sim.storyLineTimer = 5.4;
        sim.zoneBannerText =
          resume && startDist > 60
            ? `เล่นต่อ · ${startChapter.chapterTitleTh}`
            : startChapter.chapterTitleTh;
        sim.zoneBannerTimer = 2.6;

        audio.unlock();
        audio.setGameActive(true);
        callbacksRef.current.onHUDUpdate(buildHUDPayload());
      },
      moveLane(dir: -1 | 1) {
        if (modeRef.current !== 'playing') return;
        simRef.current.laneIndex = Math.max(0, Math.min(2, simRef.current.laneIndex + dir));
        simRef.current.targetX = LANE_POSITIONS[simRef.current.laneIndex];
      },
      triggerJump() {
        performJump();
      },
      toggleBoost(forceState?: boolean) {
        if (modeRef.current !== 'playing') return;
        const sim = simRef.current;
        if (sim.phase !== 'running') {
          sim.boostActive = false;
          return;
        }
        const desired = forceState !== undefined ? forceState : !sim.boostActive;
        if (desired) {
          if (!sim.boostCooldown && sim.boostCharge > 0.35) {
            if (!sim.boostActive) audio.playBoostStart();
            sim.boostActive = true;
          }
        } else {
          sim.boostActive = false;
        }
      },
      toggleFire(active: boolean) {
        if (active && modeRef.current !== 'playing') return;
        simRef.current.firing = active;
      },
      continueAfterBoss() {
        advanceAfterBoss();
      },
      resetForMenu() {
        if (simRef.current.running) {
          emitAutoSaveNow();
        }
        simRef.current.running = false;
        simRef.current.boostActive = false;
        simRef.current.firing = false;
        simRef.current.phase = 'running';
        simRef.current.dismountBlend = 0;
        simRef.current.activeBossDef = null;
        audio.setGameActive(false);
        sceneApiRef.current?.clearBoss();
        sceneApiRef.current?.clearEntities();
      },
    }));

    // React to quality changes without rebuilding the scene
    useEffect(() => {
      if (lastQualityRef.current !== save.graphicsQuality) {
        lastQualityRef.current = save.graphicsQuality;
        sceneApiRef.current?.applyQuality(save.graphicsQuality);
      }
    }, [save.graphicsQuality]);

    // React to vehicle, character, weapon, or customization changes live in 3D
    const custom = getVehicleCustom(save, save.selectedVehicleId);
    const playerKey = `${save.selectedVehicleId}|${save.selectedCharacterId}|${save.selectedWeaponId}|${custom.hullColor}|${custom.auraColor}|${custom.flameColor}|${custom.rimStyle}`;
    useEffect(() => {
      if (lastPlayerKeyRef.current !== playerKey) {
        lastPlayerKeyRef.current = playerKey;
        sceneApiRef.current?.rebuildPlayer(save.selectedVehicleId);
      }
    }, [playerKey, save.selectedVehicleId]);

    // Persist on pause
    useEffect(() => {
      audio.setGameActive(mode === 'playing');
      if (mode === 'paused' && simRef.current.running) {
        emitAutoSaveNow();
      }
    }, [mode, audio]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const isMobile = detectMobileDevice();
      const initialQuality = saveRef.current.graphicsQuality;
      let adaptiveScale = 1.0;
      let avgFrameMs = 16.7;
      let scaleCooldown = 0;
      let lastFov = 60;

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isMobile && initialQuality === 'high',
        powerPreference: isMobile ? 'default' : 'high-performance',
        alpha: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(pixelRatioFor(initialQuality, isSoftwareGl, isMobile, adaptiveScale));
      renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
      renderer.shadowMap.enabled = !isSoftwareGl && !isMobile && initialQuality === 'high';
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      const initialWorld = getWorld(saveRef.current.selectedWorld);
      const curBgColor = new THREE.Color(initialWorld.skyTop);
      const targetBgColor = new THREE.Color(initialWorld.skyTop);
      const fogObj = new THREE.FogExp2(initialWorld.fogColor, initialWorld.fogDensity);
      const targetFogColor = new THREE.Color(initialWorld.fogColor);
      let targetFogDensity = initialWorld.fogDensity;

      scene.background = curBgColor;
      scene.fog = fogObj;

      // Studio PBR Environment Reflection for brushed chrome discs
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(
        60,
        (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
        0.2,
        420
      );
      camera.position.set(0, 3.6, 8.2);

      // 3-point warm/cool lighting rig (smoothly crossfaded between worlds!)
      const hemiLight = new THREE.HemisphereLight(
        initialWorld.hemiSkyColor,
        initialWorld.hemiGroundColor,
        0.95
      );
      const targetHemiSky = new THREE.Color(initialWorld.hemiSkyColor);
      const targetHemiGround = new THREE.Color(initialWorld.hemiGroundColor);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(initialWorld.keyLightColor, 2.2);
      const targetKeyColor = new THREE.Color(initialWorld.keyLightColor);
      keyLight.position.set(-14, 24, -22);
      keyLight.castShadow = !isSoftwareGl && !isMobile && initialQuality === 'high';
      keyLight.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 90;
      const d = 18;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xf1f5f9, 1.05);
      fillLight.position.set(10, 12, 18);
      scene.add(fillLight);

      const maxAniso = isMobile ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : renderer.capabilities.getMaxAnisotropy();
      const glowTex = createGlowSpriteTexture();
      const silverTex = createBrushedSilverTexture(maxAniso);

      const applyTreeVisibility = (q: GraphicsQuality) => {
        const step = q === 'low' ? 3 : q === 'medium' ? 2 : 1;
        for (let i = 0; i < worldEnv.treePairs.length; i++) {
          worldEnv.treePairs[i].visible = i % step === 0;
        }
      };

      const worldEnv: WorldEnvironment = buildWorldEnvironment(
        initialWorld,
        glowTex,
        maxAniso,
        14,
        isMobile
      );
      applyTreeVisibility(initialQuality);
      scene.add(worldEnv.group);

      // Soft grounded contact shadow blob beneath the hovering silver disc (0ms mobile cost!)
      const contactShadowGeo = new THREE.PlaneGeometry(4.2, 4.2);
      contactShadowGeo.rotateX(-Math.PI / 2);
      const contactShadowMat = new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0x000000,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const contactShadowMesh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
      contactShadowMesh.position.set(0, 0.03, 0);
      scene.add(contactShadowMesh);

      // Persistent GPU-morph targets (ZERO texture rebuilds, ZERO cuts, ZERO stutter!)
      const wt = {
        skyTop: new THREE.Color(initialWorld.skyTop),
        skyBottom: new THREE.Color(initialWorld.skyBottom),
        nebulaA: new THREE.Color(initialWorld.nebulaPrimary),
        nebulaB: new THREE.Color(initialWorld.nebulaSecondary),
        moonColor: new THREE.Color(initialWorld.moonColor),
        moonGlow: new THREE.Color(initialWorld.moonGlow),
        moonScale: initialWorld.moonScale,
        planetColor: new THREE.Color(initialWorld.planetColorA).lerp(new THREE.Color(0xffffff), 0.52),
        planetAtmo: new THREE.Color(initialWorld.planetAtmosphere),
        planetRingOpacity: initialWorld.planetHasRing ? 0.32 : 0.0,
        roadColor: new THREE.Color(initialWorld.roadColor),
        roadStripe: new THREE.Color(initialWorld.roadStripe),
        roadRail: new THREE.Color(initialWorld.roadRail),
        foliageA: new THREE.Color(initialWorld.treeFoliageA),
        foliageB: new THREE.Color(initialWorld.treeFoliageB),
        trunk: new THREE.Color(initialWorld.treeTrunk),
        hand: new THREE.Color(initialWorld.handsColor).lerp(new THREE.Color(0xffffff), 0.25),
        ocean: new THREE.Color(initialWorld.oceanColor),
        oceanGlow: new THREE.Color(initialWorld.oceanGlow),
      };
      const initBiomeIdx = getBiomeForWorld(initialWorld.id);
      const curBiomeWeights: [number, number, number, number, number] = [0, 0, 0, 0, 0];
      const targetBiomeWeights: [number, number, number, number, number] = [0, 0, 0, 0, 0];
      curBiomeWeights[initBiomeIdx] = 1;
      targetBiomeWeights[initBiomeIdx] = 1;
      let activeBiomeIdx = initBiomeIdx;
      const _tmpWhite = new THREE.Color(0xffffff);

      // Pre-allocated expanding shockwave ring for double-jump feedback (zero-GC!)
      const jumpRingGeo = new THREE.RingGeometry(1.1, 1.55, 28);
      jumpRingGeo.rotateX(-Math.PI / 2);
      const jumpRingMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(getVehicleCustom(saveRef.current, saveRef.current.selectedVehicleId).auraColor),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const jumpRingMesh = new THREE.Mesh(jumpRingGeo, jumpRingMat);
      jumpRingMesh.visible = false;
      scene.add(jumpRingMesh);

      let activeWeaponRig: { group: THREE.Group; dispose: () => void } | null = null;
      const buildCurrentPlayer = (vehicleId: number): PlayerRig => {
        const s = saveRef.current;
        const vDef = getVehicle(vehicleId);
        const cDef = getCharacter(s.selectedCharacterId);
        const vCustom = getVehicleCustom(s, vehicleId);
        const rig = buildPlayerRig(vDef, vCustom, cDef, glowTex, silverTex, isMobile);
        if (activeWeaponRig) activeWeaponRig.dispose();
        activeWeaponRig = buildWeaponMesh(getWeapon(s.selectedWeaponId));
        activeWeaponRig.group.position.set(0.36, 0.56, -0.34);
        rig.riderGroup.add(activeWeaponRig.group);
        return rig;
      };
      let playerRig: PlayerRig = buildCurrentPlayer(saveRef.current.selectedVehicleId);
      playerRig.root.position.set(0, 0.72, 0);
      scene.add(playerRig.root);
      lastPlayerKeyRef.current = `${saveRef.current.selectedVehicleId}|${saveRef.current.selectedCharacterId}|${saveRef.current.selectedWeaponId}|${getVehicleCustom(saveRef.current, saveRef.current.selectedVehicleId).hullColor}|${getVehicleCustom(saveRef.current, saveRef.current.selectedVehicleId).auraColor}|${getVehicleCustom(saveRef.current, saveRef.current.selectedVehicleId).flameColor}|${getVehicleCustom(saveRef.current, saveRef.current.selectedVehicleId).rimStyle}`;

      const obstaclesGroup = new THREE.Group();
      scene.add(obstaclesGroup);
      const orbsGroup = new THREE.Group();
      scene.add(orbsGroup);
      const lizardsGroup = new THREE.Group();
      scene.add(lizardsGroup);
      const bulletsGroup = new THREE.Group();
      scene.add(bulletsGroup);
      const bossGroup = new THREE.Group();
      scene.add(bossGroup);
      const sparksGroup = new THREE.Group();
      scene.add(sparksGroup);

      const lizardAssets = createLizardSharedAssets();
      const lizards: ActiveLizard[] = [];
      let bossRig: FatBossRig | null = null;
      let dropRocketRig: DropRocketRig | null = null;

      // Expanding white-orange fireball dome for dramatic rocket impact explosion
      const rocketFlashGeo = new THREE.SphereGeometry(1, isMobile ? 12 : 18, isMobile ? 10 : 14);
      const rocketFlashMat = new THREE.MeshBasicMaterial({
        color: '#ffedd5',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const rocketFlashMesh = new THREE.Mesh(rocketFlashGeo, rocketFlashMat);
      rocketFlashMesh.visible = false;
      bossGroup.add(rocketFlashMesh);

      // Pre-allocated zero-GC Bullet Pool for all 30 weapon archetypes
      const BULLET_POOL_SIZE = 44;
      const bulletGeo = new THREE.SphereGeometry(0.22, 8, 6);
      const bulletPool: ActiveBullet[] = [];
      for (let i = 0; i < BULLET_POOL_SIZE; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
        const mesh = new THREE.Mesh(bulletGeo, mat);
        mesh.visible = false;
        bulletsGroup.add(mesh);
        bulletPool.push({
          mesh,
          x: 0,
          y: 0,
          z: 0,
          vx: 0,
          vz: 0,
          damage: 10,
          blastRadius: 0,
          travelled: 0,
          maxRange: 60,
          isFlame: false,
          isExplosive: false,
          color: new THREE.Color(0x7dd3fc),
          active: false,
        });
      }
      let bulletCursor = 0;

      // Pre-allocated zero-GC Boss Attack Pool (dodgeable orbs & jumpable low shockwaves)
      const BOSS_SHOT_POOL_SIZE = 18;
      const bossOrbGeo = new THREE.SphereGeometry(0.68, 10, 8);
      const bossWaveGeo = new THREE.BoxGeometry(15.2, 0.72, 0.95);
      const bossOrbMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
      const bossWaveMat = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.92,
      });
      const bossShotPool: ActiveBossShot[] = [];
      for (let i = 0; i < BOSS_SHOT_POOL_SIZE; i++) {
        const isWaveSlot = i >= 12;
        const mesh = new THREE.Mesh(isWaveSlot ? bossWaveGeo : bossOrbGeo, isWaveSlot ? bossWaveMat : bossOrbMat);
        mesh.visible = false;
        bulletsGroup.add(mesh);
        bossShotPool.push({ mesh, x: 0, y: 0, z: 0, vx: 0, vz: 0, isWave: isWaveSlot, active: false });
      }

      // Pre-allocated expanding Explosion Shock Ring (for explosive weapons & boss blasts)
      const blastRingGeo = new THREE.RingGeometry(0.8, 1.4, 24);
      blastRingGeo.rotateX(-Math.PI / 2);
      const blastRingMat = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const blastRingMesh = new THREE.Mesh(blastRingGeo, blastRingMat);
      blastRingMesh.visible = false;
      scene.add(blastRingMesh);
      let blastMaxScale = 5;

      const speedLinesGroup = new THREE.Group();
      const speedLineGeo = new THREE.BoxGeometry(0.06, 0.06, 12);
      const speedLineMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const speedLines: THREE.Mesh[] = [];
      for (let i = 0; i < 24; i++) {
        const m = new THREE.Mesh(speedLineGeo, speedLineMat);
        m.position.set((Math.random() - 0.5) * 26, 1 + Math.random() * 11, -Math.random() * 120);
        speedLinesGroup.add(m);
        speedLines.push(m);
      }
      scene.add(speedLinesGroup);

      const orbGeo = new THREE.OctahedronGeometry(0.58, 0);
      const orbMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
        roughness: 0.18,
        metalness: 0.7,
      });
      const sparkGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);

      const obstacles: ActiveObstacle[] = [];
      const orbs: ActiveOrb[] = [];

      // Pre-allocated zero-GC Spark Pool (eliminates Android hit/pickup stutter!)
      const SPARK_POOL_SIZE = 36;
      const sparkPool: Array<Spark & { active: boolean }> = [];
      for (let i = 0; i < SPARK_POOL_SIZE; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(sparkGeo, mat);
        mesh.visible = false;
        sparksGroup.add(mesh);
        sparkPool.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.5, active: false });
      }
      let sparkCursor = 0;

      const obsBaseMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(initialWorld.obstacleColor),
        roughness: 0.42,
        metalness: 0.65,
      });
      const obsGlowMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(initialWorld.obstacleEmissive),
        emissive: new THREE.Color(initialWorld.obstacleEmissive),
        emissiveIntensity: 1.6,
        roughness: 0.25,
        metalness: 0.3,
      });
      const targetObsBase = new THREE.Color(initialWorld.obstacleColor);
      const targetObsGlow = new THREE.Color(initialWorld.obstacleEmissive);

      const sharedObsGeos = {
        // Low / Jump-1 barriers
        barrierBody: new THREE.BoxGeometry(4.0, 1.15, 0.9),
        barrierStrip: new THREE.BoxGeometry(4.1, 0.22, 0.98),
        barrierPyramid: new THREE.CylinderGeometry(1.2, 2.25, 1.2, 4),
        // Tall / Double-Jump monoliths across biomes
        monolithBody: new THREE.BoxGeometry(2.8, 3.65, 1.45),
        monolithTrim: new THREE.BoxGeometry(2.94, 0.22, 1.58),
        obeliskShaft: new THREE.CylinderGeometry(0.65, 1.45, 3.8, 4),
        obeliskCap: new THREE.OctahedronGeometry(0.85, 0),
        pillarBody: new THREE.CylinderGeometry(1.08, 1.38, 3.9, 8),
        pillarRing: new THREE.TorusGeometry(1.32, 0.12, 7, 16),
        crystalBody: new THREE.OctahedronGeometry(1.45, 0),
        crystalSub: new THREE.ConeGeometry(0.68, 2.6, 5),
        gatePost: new THREE.BoxGeometry(0.56, 3.7, 0.56),
        gateBeam: new THREE.BoxGeometry(4.3, 0.48, 0.65),
        // Hovering drone
        droneBody: new THREE.SphereGeometry(0.92, 12, 8),
        droneRing: new THREE.TorusGeometry(1.42, 0.14, 6, 16),
        // Void tilted asteroid
        voidRock: new THREE.DodecahedronGeometry(1.45, 0),
      };

      const clearEntities = () => {
        for (const o of obstacles) obstaclesGroup.remove(o.mesh);
        obstacles.length = 0;
        for (const c of orbs) orbsGroup.remove(c.mesh);
        orbs.length = 0;
        for (const lz of lizards) lizardsGroup.remove(lz.rig.group);
        lizards.length = 0;
        for (const b of bulletPool) {
          b.active = false;
          b.mesh.visible = false;
        }
        for (const bs of bossShotPool) {
          bs.active = false;
          bs.mesh.visible = false;
        }
        for (const s of sparkPool) {
          s.active = false;
          s.mesh.visible = false;
        }
        blastRingMesh.visible = false;
      };

      const spawnBlastRing = (x: number, y: number, z: number, radius: number, colorHex: string | number) => {
        blastRingMat.color.set(colorHex as string);
        blastRingMesh.position.set(x, Math.max(0.2, y), z);
        blastRingMesh.scale.setScalar(0.5);
        blastMaxScale = Math.max(2.2, radius);
        blastRingMat.opacity = 0.92;
        blastRingMesh.visible = true;
        simRef.current.blastTimer = 0.32;
      };

      const spawnPlayerShot = () => {
        const sim = simRef.current;
        const s = saveRef.current;
        const w = getWeapon(s.selectedWeaponId);
        const lv = s.weaponLevels[w.id] ?? 0;
        const st = getWeaponStatsAtLevel(w, lv);
        const isFlame = w.category === 'flame';
        const isLong = w.category === 'long';
        const isExplosive = w.category === 'explosive';

        for (let p = 0; p < w.pellets; p++) {
          const b = bulletPool[bulletCursor];
          bulletCursor = (bulletCursor + 1) % BULLET_POOL_SIZE;
          const spreadFrac = w.pellets > 1 ? p / (w.pellets - 1) - 0.5 : Math.random() - 0.5;
          const vx = spreadFrac * w.spread * 28 + (w.spread > 0 ? (Math.random() - 0.5) * w.spread * 6 : 0);

          b.active = true;
          b.x = sim.playerX + 0.32;
          b.y = sim.playerY + (sim.phase === 'running' ? 0.85 : 0.72);
          b.z = -1.1;
          b.vx = vx;
          b.vz = -st.projectileSpeed;
          b.damage = st.damage;
          b.blastRadius = st.blastRadius;
          b.travelled = 0;
          b.maxRange = w.range;
          b.isFlame = isFlame;
          b.isExplosive = isExplosive;
          b.color.set(w.projectileColor);
          (b.mesh.material as THREE.MeshBasicMaterial).color.copy(b.color);
          b.mesh.position.set(b.x, b.y, b.z);
          if (isLong) b.mesh.scale.set(0.65, 0.65, 5.2);
          else if (isFlame) b.mesh.scale.set(1.6, 1.4, 2.2);
          else if (isExplosive) b.mesh.scale.set(1.75, 1.75, 2.4);
          else b.mesh.scale.set(0.75, 0.75, 2.3);
          b.mesh.visible = true;
        }
        sim.weaponRecoil = 0.24;
        audio.playWeaponShot(w.category);
        spawnBurst(sim.playerX + 0.32, sim.playerY + 0.75, -1.2, w.projectileColor, isFlame ? 4 : 3);
      };

      const spawnWingedLizard = (_worldId: number, _distance: number) => {
        const rig = lizardAssets.spawnMesh();
        const lane = Math.floor(Math.random() * 3);
        const x = LANE_POSITIONS[lane];
        const y = 2.1 + Math.random() * 1.1;
        const z = -126;
        rig.group.position.set(x, y, z);
        lizardsGroup.add(rig.group);
        const maxHp = 1;
        lizards.push({
          rig,
          x,
          baseX: x,
          y,
          z,
          hp: maxHp,
          maxHp,
          phase: Math.random() * Math.PI * 2,
          flashTimer: 0,
          active: true,
        });
      };

      const spawnBossOrb = (ox: number, oy: number, oz: number, vx: number, vz: number, isWave = false) => {
        const startIdx = isWave ? 12 : 0;
        const endIdx = isWave ? BOSS_SHOT_POOL_SIZE : 12;
        for (let i = startIdx; i < endIdx; i++) {
          const bs = bossShotPool[i];
          if (bs.active) continue;
          bs.active = true;
          bs.isWave = isWave;
          bs.x = ox;
          bs.y = oy;
          bs.z = oz;
          bs.vx = vx;
          bs.vz = vz;
          bs.mesh.position.set(ox, oy, oz);
          bs.mesh.visible = true;
          return;
        }
      };

      const spawnBurst = (x: number, y: number, z: number, colorHex: string | number, count: number) => {
        const col = new THREE.Color(colorHex);
        const burstCount = isMobile ? Math.min(count, 10) : count;
        for (let i = 0; i < burstCount; i++) {
          const sp = sparkPool[sparkCursor];
          sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
          sp.active = true;
          sp.life = 0;
          sp.maxLife = 0.42 + Math.random() * 0.28;
          sp.vx = (Math.random() - 0.5) * 12;
          sp.vy = 2 + Math.random() * 8;
          sp.vz = (Math.random() - 0.5) * 10;
          sp.mesh.position.set(x, y, z);
          const m = sp.mesh.material as THREE.MeshBasicMaterial;
          m.color.copy(col);
          m.opacity = 1;
          sp.mesh.visible = true;
        }
      };

      const createObstacleMesh = (
        kind: ObstacleKind,
        biomeIdx: number
      ): { group: THREE.Group; halfW: number; height: number } => {
        const g = new THREE.Group();

        // Low single-jump barrier (morphs silhouette by biome!)
        if (kind === 'barrier') {
          if (biomeIdx === 1) {
            const pyr = new THREE.Mesh(sharedObsGeos.barrierPyramid, obsBaseMat);
            pyr.position.y = 0.6;
            pyr.rotation.y = Math.PI / 4;
            g.add(pyr);
            const strip = new THREE.Mesh(sharedObsGeos.barrierStrip, obsGlowMat);
            strip.scale.set(0.68, 0.85, 0.85);
            strip.position.y = 1.15;
            g.add(strip);
          } else if (biomeIdx === 2) {
            for (const ox of [-1.2, 0, 1.2]) {
              const shard = new THREE.Mesh(sharedObsGeos.crystalSub, ox === 0 ? obsGlowMat : obsBaseMat);
              shard.scale.set(0.95, 0.58, 0.95);
              shard.position.set(ox, 0.72, 0);
              shard.rotation.z = ox * 0.18;
              g.add(shard);
            }
          } else if (biomeIdx === 3) {
            const l = new THREE.Mesh(sharedObsGeos.gatePost, obsBaseMat);
            l.scale.set(0.9, 0.36, 0.9);
            l.position.set(-1.7, 0.66, 0);
            g.add(l);
            const r = new THREE.Mesh(sharedObsGeos.gatePost, obsBaseMat);
            r.scale.set(0.9, 0.36, 0.9);
            r.position.set(1.7, 0.66, 0);
            g.add(r);
            const beam = new THREE.Mesh(sharedObsGeos.barrierStrip, obsGlowMat);
            beam.position.y = 1.12;
            g.add(beam);
          } else if (biomeIdx === 4) {
            const rock = new THREE.Mesh(sharedObsGeos.voidRock, obsBaseMat);
            rock.scale.set(1.45, 0.58, 0.78);
            rock.position.y = 0.78;
            g.add(rock);
            const ring = new THREE.Mesh(sharedObsGeos.pillarRing, obsGlowMat);
            ring.rotation.x = Math.PI / 2;
            ring.scale.set(1.35, 0.7, 1);
            ring.position.y = 0.92;
            g.add(ring);
          } else {
            const body = new THREE.Mesh(sharedObsGeos.barrierBody, obsBaseMat);
            body.position.y = 0.6;
            body.castShadow = !isMobile;
            g.add(body);
            const strip = new THREE.Mesh(sharedObsGeos.barrierStrip, obsGlowMat);
            strip.position.y = 1.15;
            g.add(strip);
          }
          return { group: g, halfW: 1.88, height: 1.38 };
        }

        // Hovering oscillating energy drone (jump-1 clearable!)
        if (kind === 'drone') {
          const core = new THREE.Mesh(
            biomeIdx === 2 ? sharedObsGeos.crystalBody : sharedObsGeos.droneBody,
            obsBaseMat
          );
          if (biomeIdx === 2) core.scale.setScalar(0.62);
          core.position.y = 1.28;
          g.add(core);
          const ring = new THREE.Mesh(sharedObsGeos.droneRing, obsGlowMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 1.28;
          g.add(ring);
          return { group: g, halfW: 1.32, height: 2.05 };
        }

        // High portal gate with horizontal glowing double-jump crossbar (height ~3.65m)
        if (kind === 'gate') {
          const postL = new THREE.Mesh(sharedObsGeos.gatePost, obsBaseMat);
          postL.position.set(-1.85, 1.85, 0);
          g.add(postL);
          const postR = new THREE.Mesh(sharedObsGeos.gatePost, obsBaseMat);
          postR.position.set(1.85, 1.85, 0);
          g.add(postR);
          const topBeam = new THREE.Mesh(sharedObsGeos.gateBeam, obsGlowMat);
          topBeam.position.y = 3.5;
          g.add(topBeam);
          const midBeam = new THREE.Mesh(sharedObsGeos.barrierStrip, obsGlowMat);
          midBeam.scale.set(0.92, 0.72, 0.65);
          midBeam.position.y = 1.7;
          g.add(midBeam);
          return { group: g, halfW: 1.92, height: 3.75 };
        }

        // Tall double-jump pillar with dual glowing rings
        if (kind === 'pillar') {
          const body = new THREE.Mesh(sharedObsGeos.pillarBody, obsBaseMat);
          body.position.y = 1.95;
          body.castShadow = !isMobile;
          g.add(body);
          const r1 = new THREE.Mesh(sharedObsGeos.pillarRing, obsGlowMat);
          r1.rotation.x = Math.PI / 2;
          r1.position.y = 1.15;
          g.add(r1);
          const r2 = new THREE.Mesh(sharedObsGeos.pillarRing, obsGlowMat);
          r2.rotation.x = Math.PI / 2;
          r2.position.y = 3.15;
          g.add(r2);
          return { group: g, halfW: 1.32, height: 3.92 };
        }

        // Towering crystal / prism spire (height ~3.95m — requires double jump or dodge!)
        if (kind === 'crystal') {
          const body = new THREE.Mesh(sharedObsGeos.crystalBody, obsGlowMat);
          body.scale.set(0.86, 1.48, 0.86);
          body.position.y = 2.05;
          g.add(body);
          const sub = new THREE.Mesh(sharedObsGeos.crystalSub, obsBaseMat);
          sub.position.set(0.75, 1.25, 0.3);
          sub.rotation.z = -0.26;
          g.add(sub);
          const base = new THREE.Mesh(sharedObsGeos.monolithTrim, obsBaseMat);
          base.position.y = 0.2;
          g.add(base);
          return { group: g, halfW: 1.28, height: 4.0 };
        }

        // Monolith — transforms physical silhouette per biome (height ~3.75–4.0m)
        if (biomeIdx === 1) {
          const shaft = new THREE.Mesh(sharedObsGeos.obeliskShaft, obsBaseMat);
          shaft.position.y = 1.9;
          shaft.rotation.y = Math.PI / 4;
          g.add(shaft);
          const cap = new THREE.Mesh(sharedObsGeos.obeliskCap, obsGlowMat);
          cap.position.y = 3.7;
          cap.scale.set(0.8, 0.85, 0.8);
          g.add(cap);
          return { group: g, halfW: 1.35, height: 3.95 };
        }
        if (biomeIdx === 4) {
          const rock = new THREE.Mesh(sharedObsGeos.voidRock, obsBaseMat);
          rock.scale.set(1.0, 1.45, 0.85);
          rock.position.y = 2.05;
          g.add(rock);
          const ring = new THREE.Mesh(sharedObsGeos.pillarRing, obsGlowMat);
          ring.rotation.x = Math.PI * 0.42;
          ring.position.y = 2.15;
          g.add(ring);
          return { group: g, halfW: 1.35, height: 3.9 };
        }
        const body = new THREE.Mesh(sharedObsGeos.monolithBody, obsBaseMat);
        body.position.y = 1.85;
        body.castShadow = !isMobile;
        g.add(body);
        const t1 = new THREE.Mesh(sharedObsGeos.monolithTrim, obsGlowMat);
        t1.position.y = 1.1;
        g.add(t1);
        const t2 = new THREE.Mesh(sharedObsGeos.monolithTrim, obsGlowMat);
        t2.position.y = 3.35;
        g.add(t2);
        return { group: g, halfW: 1.36, height: 3.78 };
      };

      const spawnObstacleWave = (worldId: number, distance: number) => {
        const biomeIdx = getBiomeForWorld(worldId);
        const lanes = [0, 1, 2];
        for (let i = lanes.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
        }
        const difficulty = Math.min(0.92, 0.38 + (distance / (WORLD_LENGTH_METERS * 18)) * 0.54);
        const maxCount = Math.random() < difficulty * 0.65 ? 2 : 1;
        const spawnZ = -138;
        const kinds: ObstacleKind[] =
          biomeIdx === 3
            ? ['gate', 'barrier', 'pillar', 'drone', 'gate']
            : biomeIdx === 2
              ? ['crystal', 'barrier', 'crystal', 'drone', 'pillar']
              : biomeIdx === 1
                ? ['monolith', 'barrier', 'pillar', 'gate', 'barrier']
                : biomeIdx === 4
                  ? ['monolith', 'drone', 'gate', 'crystal', 'barrier']
                  : ['monolith', 'barrier', 'pillar', 'barrier', 'gate'];

        for (let k = 0; k < maxCount; k++) {
          const lane = lanes[k];
          const kind = kinds[Math.floor(Math.random() * kinds.length)];
          const { group, halfW, height } = createObstacleMesh(kind, biomeIdx);
          const x = LANE_POSITIONS[lane];
          group.position.set(x, 0, spawnZ - k * 2.5);
          obstaclesGroup.add(group);
          obstacles.push({
            mesh: group,
            kind,
            x,
            baseX: x,
            z: spawnZ - k * 2.5,
            halfW,
            height,
            oscPhase: Math.random() * Math.PI * 2,
            oscAmp: kind === 'drone' ? 1.8 : 0,
            active: true,
          });
        }
      };

      const spawnOrbRow = () => {
        const lane = Math.floor(Math.random() * 3);
        const x = LANE_POSITIONS[lane];
        for (let i = 0; i < 3; i++) {
          const mesh = new THREE.Mesh(orbGeo, orbMat);
          const z = -125 - i * 4.5;
          mesh.position.set(x, 1.45, z);
          orbsGroup.add(mesh);
          orbs.push({ mesh, x, y: 1.45, z, phase: Math.random() * Math.PI * 2, active: true });
        }
      };

      sceneApiRef.current = {
        applyWorldTarget(worldId: number, instant = false) {
          const w = getWorld(worldId);
          targetBgColor.set(w.skyTop);
          targetFogColor.set(w.fogColor);
          targetFogDensity = w.fogDensity;
          targetHemiSky.set(w.hemiSkyColor);
          targetHemiGround.set(w.hemiGroundColor);
          targetKeyColor.set(w.keyLightColor);
          targetObsBase.set(w.obstacleColor);
          targetObsGlow.set(w.obstacleEmissive);

          wt.skyTop.set(w.skyTop);
          wt.skyBottom.set(w.skyBottom);
          wt.nebulaA.set(w.nebulaPrimary);
          wt.nebulaB.set(w.nebulaSecondary);
          wt.moonColor.set(w.moonColor);
          wt.moonGlow.set(w.moonGlow);
          wt.moonScale = w.moonScale;
          wt.planetColor.set(w.planetColorA).lerp(_tmpWhite, 0.52);
          wt.planetAtmo.set(w.planetAtmosphere);
          wt.planetRingOpacity = w.planetHasRing ? 0.32 : 0.0;
          wt.roadColor.set(w.roadColor);
          wt.roadStripe.set(w.roadStripe);
          wt.roadRail.set(w.roadRail);
          wt.foliageA.set(w.treeFoliageA);
          wt.foliageB.set(w.treeFoliageB);
          wt.trunk.set(w.treeTrunk);
          wt.hand.set(w.handsColor).lerp(_tmpWhite, 0.25);
          wt.ocean.set(w.oceanColor);
          wt.oceanGlow.set(w.oceanGlow);

          activeBiomeIdx = getBiomeForWorld(worldId);
          for (let b = 0; b < 5; b++) {
            targetBiomeWeights[b] = b === activeBiomeIdx ? 1 : 0;
          }

          if (instant) {
            curBgColor.copy(targetBgColor);
            fogObj.color.copy(targetFogColor);
            fogObj.density = targetFogDensity;
            hemiLight.color.copy(targetHemiSky);
            hemiLight.groundColor.copy(targetHemiGround);
            keyLight.color.copy(targetKeyColor);
            obsBaseMat.color.copy(targetObsBase);
            obsGlowMat.color.copy(targetObsGlow);
            obsGlowMat.emissive.copy(targetObsGlow);
            worldEnv.skyUniforms.uSkyTop.value.copy(wt.skyTop);
            worldEnv.skyUniforms.uSkyBottom.value.copy(wt.skyBottom);
            worldEnv.skyUniforms.uNebulaA.value.copy(wt.nebulaA);
            worldEnv.skyUniforms.uNebulaB.value.copy(wt.nebulaB);
            worldEnv.moonMat.color.copy(wt.moonColor);
            worldEnv.moonHaloMat.color.copy(wt.moonGlow);
            worldEnv.moonRingMat.color.copy(wt.moonGlow);
            worldEnv.moonGroup.scale.setScalar(wt.moonScale);
            worldEnv.planetMat.color.copy(wt.planetColor);
            worldEnv.planetAtmoMat.color.copy(wt.planetAtmo);
            worldEnv.planetRingMat.color.copy(wt.planetAtmo);
            worldEnv.planetRingMat.opacity = wt.planetRingOpacity;
            worldEnv.roadMat.color.copy(wt.roadColor);
            worldEnv.stripeMat.color.copy(wt.roadStripe);
            worldEnv.railMat.color.copy(wt.roadRail);
            worldEnv.railGlowMat.color.copy(wt.moonGlow);
            worldEnv.foliageMatA.color.copy(wt.foliageA);
            worldEnv.foliageMatB.color.copy(wt.foliageB);
            worldEnv.trunkMat.color.copy(wt.trunk);
            worldEnv.handMat.color.copy(wt.hand);
            worldEnv.biomeBodyMat.color.copy(wt.hand);
            worldEnv.biomeGlowMat.color.copy(wt.moonGlow);
            worldEnv.oceanMat.color.copy(wt.ocean);
            worldEnv.oceanGlowMat.color.copy(wt.oceanGlow);
            for (let b = 0; b < 5; b++) {
              curBiomeWeights[b] = targetBiomeWeights[b];
            }
            worldEnv.applyBiomeWeights(curBiomeWeights, 0, 1);
          }
        },
        rebuildPlayer(vehicleId: number) {
          scene.remove(playerRig.root);
          playerRig.dispose();
          playerRig = buildCurrentPlayer(vehicleId);
          playerRig.root.position.set(simRef.current.playerX, simRef.current.playerY, 0);
          scene.add(playerRig.root);
          jumpRingMat.color.set(getVehicleCustom(saveRef.current, vehicleId).auraColor);
        },
        applyQuality(quality: GraphicsQuality) {
          adaptiveScale = 1.0;
          renderer.setPixelRatio(pixelRatioFor(quality, isSoftwareGl, isMobile, adaptiveScale));
          renderer.shadowMap.enabled = !isSoftwareGl && !isMobile && quality === 'high';
          keyLight.castShadow = !isSoftwareGl && !isMobile && quality === 'high';
          applyTreeVisibility(quality);
        },
        clearEntities,
        emitJumpBurst(level: 1 | 2) {
          const sim = simRef.current;
          const auraHex = getVehicleCustom(saveRef.current, saveRef.current.selectedVehicleId).auraColor;
          spawnBurst(sim.playerX, sim.playerY - 0.1, 0, level === 2 ? '#ffffff' : auraHex, level === 2 ? 16 : 8);
          if (level === 2) {
            jumpRingMat.color.set(auraHex);
            jumpRingMesh.position.set(sim.playerX, sim.jumpRingY, 0);
            jumpRingMesh.scale.setScalar(0.8);
            jumpRingMat.opacity = 0.92;
            jumpRingMesh.visible = true;
          }
        },
        startBossEncounter(worldId: number, loopCount: number) {
          clearEntities();
          if (bossRig) {
            bossGroup.remove(bossRig.root);
            bossRig.dispose();
            bossRig = null;
          }
          if (dropRocketRig) {
            bossGroup.remove(dropRocketRig.group);
            dropRocketRig.dispose();
            dropRocketRig = null;
          }
          const bossDef = getBossForWorld(worldId);
          bossRig = buildFatBossMesh(bossDef, isMobile);
          bossRig.root.position.set(0, 0, BOSS_ARENA_Z);
          bossRig.root.scale.setScalar(0.01);
          bossRig.root.visible = false;
          bossGroup.add(bossRig.root);

          // Spawn heavy falling rocket pod high in the sky straight ahead of the player
          dropRocketRig = buildDropRocketMesh(bossDef.accentColor, isMobile);
          dropRocketRig.group.position.set(0, 50, BOSS_ARENA_Z - 14);
          dropRocketRig.group.rotation.x = 0.24;
          bossGroup.add(dropRocketRig.group);
          rocketFlashMesh.visible = false;

          const maxHp = getBossMaxHp(bossDef, worldId, loopCount);
          const sim = simRef.current;
          sim.activeBossDef = bossDef;
          sim.bossHp = maxHp;
          sim.bossMaxHp = maxHp;
          sim.phase = 'bossIntro';
          sim.bossIntroTimer = BOSS_INTRO_TOTAL;
          sim.bossRocketExploded = false;
          sim.rocketTrailTimer = 0;
          sim.rocketFlashTimer = 0;
          sim.bossAttackTimer = 1.35;
          sim.bossFlashTimer = 0;
          sim.boostActive = false;
          sim.laneIndex = 1;
          sim.targetX = 0;
          const chapter = getStoryChapter(worldId, loopCount);
          sim.storySpeakerText = 'เตือนภัยขีปนาวุธ!';
          sim.storyLineText = chapter.bossLineTh;
          sim.storyLineTimer = 5.4;
          sim.zoneBannerText = `จรวดบอสกำลังตก: ${bossDef.nameTh}`;
          sim.zoneBannerTimer = 2.4;
          audio.playRocketFall();
          callbacksRef.current.onHUDUpdate(buildHUDPayload());
        },
        clearBoss() {
          if (bossRig) {
            bossGroup.remove(bossRig.root);
            bossRig.dispose();
            bossRig = null;
          }
          if (dropRocketRig) {
            bossGroup.remove(dropRocketRig.group);
            dropRocketRig.dispose();
            dropRocketRig = null;
          }
          rocketFlashMesh.visible = false;
        },
      };

      const getPortraitFovOffset = () => {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const aspect = w / Math.max(1, h);
        return aspect < 1.0 ? Math.min(20, (1.0 - aspect) * 32) : 0;
      };
      let portraitFovOffset = getPortraitFovOffset();

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        portraitFovOffset = getPortraitFovOffset();
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.setPixelRatio(pixelRatioFor(saveRef.current.graphicsQuality, isSoftwareGl, isMobile, adaptiveScale));
      };
      window.addEventListener('resize', handleResize);

      const heldKeys = new Set<string>();
      const handleKeyDown = (e: KeyboardEvent) => {
        audio.unlock();
        if (modeRef.current === 'playing') {
          if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
            if (!heldKeys.has(e.code)) {
              simRef.current.laneIndex = Math.max(0, simRef.current.laneIndex - 1);
              simRef.current.targetX = LANE_POSITIONS[simRef.current.laneIndex];
            }
          } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
            if (!heldKeys.has(e.code)) {
              simRef.current.laneIndex = Math.min(2, simRef.current.laneIndex + 1);
              simRef.current.targetX = LANE_POSITIONS[simRef.current.laneIndex];
            }
          } else if (e.code === 'Space') {
            e.preventDefault();
            if (!heldKeys.has(e.code)) {
              performJump();
            }
          } else if (
            e.code === 'ShiftLeft' ||
            e.code === 'ShiftRight' ||
            e.code === 'ArrowUp' ||
            e.code === 'KeyW'
          ) {
            e.preventDefault();
            if (!simRef.current.boostCooldown && simRef.current.boostCharge > 0.35) {
              if (!simRef.current.boostActive) audio.playBoostStart();
              simRef.current.boostActive = true;
            }
          } else if (e.code === 'KeyZ' || e.code === 'KeyF' || e.code === 'KeyJ' || e.code === 'KeyE') {
            simRef.current.firing = true;
          } else if (e.code === 'KeyP' || e.code === 'Escape') {
            callbacksRef.current.onAutoPause();
          }
        }
        heldKeys.add(e.code);
      };
      const handleKeyUp = (e: KeyboardEvent) => {
        heldKeys.delete(e.code);
        if (
          e.code === 'ShiftLeft' ||
          e.code === 'ShiftRight' ||
          e.code === 'ArrowUp' ||
          e.code === 'KeyW'
        ) {
          simRef.current.boostActive = false;
        } else if (e.code === 'KeyZ' || e.code === 'KeyF' || e.code === 'KeyJ' || e.code === 'KeyE') {
          simRef.current.firing = false;
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);

      let pointerDown = false;
      let startX = 0;
      let startY = 0;
      let lastX = 0;
      let lastY = 0;
      let swipeCommitted = false;

      const onPointerDown = (e: PointerEvent) => {
        audio.unlock();
        pointerDown = true;
        startX = e.clientX;
        startY = e.clientY;
        lastX = e.clientX;
        lastY = e.clientY;
        swipeCommitted = false;
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!pointerDown) return;
        const dxTotal = e.clientX - startX;
        const dyTotal = e.clientY - startY;
        const dxStep = e.clientX - lastX;
        const dyStep = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;

        if (modeRef.current === 'hangar' || modeRef.current === 'characters' || modeRef.current === 'weapons') {
          simRef.current.hangarYaw -= dxStep * 0.008;
          simRef.current.hangarPitch = THREE.MathUtils.clamp(
            simRef.current.hangarPitch + dyStep * 0.006,
            0.06,
            0.65
          );
          return;
        }

        if (modeRef.current === 'playing') {
          if (dyTotal < -46 && Math.abs(dyTotal) > Math.abs(dxTotal)) {
            performJump();
            startY = e.clientY;
            return;
          }
          if (!swipeCommitted && Math.abs(dxTotal) > 36) {
            const dir = dxTotal > 0 ? 1 : -1;
            simRef.current.laneIndex = Math.max(0, Math.min(2, simRef.current.laneIndex + dir));
            simRef.current.targetX = LANE_POSITIONS[simRef.current.laneIndex];
            swipeCommitted = true;
            startX = e.clientX;
          }
        }
      };
      const onPointerUp = () => {
        pointerDown = false;
        swipeCommitted = false;
      };
      const canvasEl = renderer.domElement;
      canvasEl.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);

      const handleVisibility = () => {
        if (document.hidden && modeRef.current === 'playing') {
          emitAutoSaveNow();
          callbacksRef.current.onAutoPause();
        }
      };
      document.addEventListener('visibilitychange', handleVisibility);

      if (!isSoftwareGl) {
        try {
          renderer.compile(scene, camera);
        } catch {
          // Safe ignore
        }
      }

      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || !gl.fenceSync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const tick = () => {
        if (disposed) return;
        const rawDt = clock.getDelta();
        const dt = Math.min(rawDt, 0.05);
        const elapsed = clock.elapsedTime;
        const curMode = modeRef.current;
        const sim = simRef.current;
        const s = saveRef.current;
        const vDef = getVehicle(s.selectedVehicleId);
        const cDef = getCharacter(s.selectedCharacterId);
        const vCustom = getVehicleCustom(s, s.selectedVehicleId);

        // Adaptive Auto-FPS Resolution Scaler (keeps low-end Android & old iPhones silky-smooth!)
        if (!isSoftwareGl && rawDt > 0.001 && rawDt < 0.2) {
          avgFrameMs = avgFrameMs * 0.92 + rawDt * 1000 * 0.08;
          scaleCooldown = Math.max(0, scaleCooldown - dt);
          if (scaleCooldown <= 0) {
            if (avgFrameMs > 26 && adaptiveScale > 0.68) {
              adaptiveScale = Math.max(0.68, +(adaptiveScale - 0.12).toFixed(2));
              renderer.setPixelRatio(pixelRatioFor(s.graphicsQuality, isSoftwareGl, isMobile, adaptiveScale));
              scaleCooldown = 1.6;
            } else if (avgFrameMs < 17.5 && adaptiveScale < 1.0) {
              adaptiveScale = Math.min(1.0, +(adaptiveScale + 0.08).toFixed(2));
              renderer.setPixelRatio(pixelRatioFor(s.graphicsQuality, isSoftwareGl, isMobile, adaptiveScale));
              scaleCooldown = 2.4;
            }
          }
        }

        // Buttery-smooth frame-rate independent GPU crossfade across ALL world elements!
        const blend = 1 - Math.exp(-dt * 1.15);
        curBgColor.lerp(targetBgColor, blend);
        fogObj.color.lerp(targetFogColor, blend);
        fogObj.density = THREE.MathUtils.lerp(fogObj.density, targetFogDensity, blend);
        hemiLight.color.lerp(targetHemiSky, blend);
        hemiLight.groundColor.lerp(targetHemiGround, blend);
        keyLight.color.lerp(targetKeyColor, blend);
        obsBaseMat.color.lerp(targetObsBase, blend);
        obsGlowMat.color.lerp(targetObsGlow, blend);
        obsGlowMat.emissive.lerp(targetObsGlow, blend);

        worldEnv.skyUniforms.uTime.value = elapsed;
        worldEnv.skyUniforms.uSkyTop.value.lerp(wt.skyTop, blend);
        worldEnv.skyUniforms.uSkyBottom.value.lerp(wt.skyBottom, blend);
        worldEnv.skyUniforms.uNebulaA.value.lerp(wt.nebulaA, blend);
        worldEnv.skyUniforms.uNebulaB.value.lerp(wt.nebulaB, blend);
        worldEnv.moonMat.color.lerp(wt.moonColor, blend);
        worldEnv.moonHaloMat.color.lerp(wt.moonGlow, blend);
        worldEnv.moonRingMat.color.lerp(wt.moonGlow, blend);
        const curMoonS = THREE.MathUtils.lerp(worldEnv.moonGroup.scale.x, wt.moonScale, blend);
        worldEnv.moonGroup.scale.setScalar(curMoonS);
        worldEnv.planetMat.color.lerp(wt.planetColor, blend);
        worldEnv.planetAtmoMat.color.lerp(wt.planetAtmo, blend);
        worldEnv.planetRingMat.color.lerp(wt.planetAtmo, blend);
        worldEnv.planetRingMat.opacity = THREE.MathUtils.lerp(
          worldEnv.planetRingMat.opacity,
          wt.planetRingOpacity,
          blend
        );
        worldEnv.roadMat.color.lerp(wt.roadColor, blend);
        worldEnv.stripeMat.color.lerp(wt.roadStripe, blend);
        worldEnv.railMat.color.lerp(wt.roadRail, blend);
        worldEnv.railGlowMat.color.lerp(wt.moonGlow, blend);
        worldEnv.foliageMatA.color.lerp(wt.foliageA, blend);
        worldEnv.foliageMatB.color.lerp(wt.foliageB, blend);
        worldEnv.trunkMat.color.lerp(wt.trunk, blend);
        worldEnv.handMat.color.lerp(wt.hand, blend);
        worldEnv.biomeBodyMat.color.lerp(wt.hand, blend);
        worldEnv.biomeGlowMat.color.lerp(wt.moonGlow, blend);
        worldEnv.oceanMat.color.lerp(wt.ocean, blend);
        worldEnv.oceanGlowMat.color.lerp(wt.oceanGlow, blend);

        // Smoothly cross-morph physical 3D biome shapes, sky shader pattern, moon ring & planet position
        const shapeBlend = 1 - Math.exp(-dt * 0.92);
        for (let b = 0; b < 5; b++) {
          curBiomeWeights[b] = THREE.MathUtils.lerp(curBiomeWeights[b], targetBiomeWeights[b], shapeBlend);
        }
        worldEnv.applyBiomeWeights(curBiomeWeights, elapsed, shapeBlend);

        worldEnv.planetMesh.rotation.y += dt * 0.025;
        worldEnv.starsPoints.rotation.y += dt * 0.004;
        worldEnv.planetRingMesh.rotation.z += dt * 0.012;

        let scrollSpeed = curMode === 'title' ? 12 : curMode === 'hangar' || curMode === 'characters' ? 3 : 0;

        if (curMode === 'playing' && sim.running) {
          // Weapon Firing & Recoil (available during BOTH highway run AND boss fight!)
          const curWeapon = getWeapon(s.selectedWeaponId);
          const curWStats = getWeaponStatsAtLevel(curWeapon, s.weaponLevels[curWeapon.id] ?? 0);
          sim.fireCooldown = Math.max(0, sim.fireCooldown - dt);
          sim.weaponRecoil = THREE.MathUtils.damp(sim.weaponRecoil, 0, 16, dt);
          if (sim.firing && sim.fireCooldown <= 0 && (sim.phase === 'running' || sim.phase === 'bossFight')) {
            spawnPlayerShot();
            sim.fireCooldown = 1 / Math.max(0.5, curWStats.fireRate);
          }

          if (sim.blastTimer > 0) {
            sim.blastTimer = Math.max(0, sim.blastTimer - dt);
            const prog = 1 - sim.blastTimer / 0.32;
            blastRingMesh.scale.setScalar(0.5 + prog * blastMaxScale);
            blastRingMat.opacity = (1 - prog) * 0.92;
            if (sim.blastTimer <= 0) blastRingMesh.visible = false;
          }

          if (sim.phase === 'running') {
            // 10-second speed boost & gradual recharge
            if (sim.boostActive) {
              sim.boostCharge = Math.max(0, sim.boostCharge - dt);
              if (sim.boostCharge <= 0) {
                sim.boostActive = false;
                sim.boostCooldown = true;
              }
            } else {
              const rechargeRate =
                0.71 + s.characterUpgrades.boostEfficiency * 0.06 + vCustom.reactorLv * 0.04;
              sim.boostCharge = Math.min(BOOST_MAX_SECONDS, sim.boostCharge + dt * rechargeRate);
              if (sim.boostCooldown && sim.boostCharge >= 2.2) {
                sim.boostCooldown = false;
              }
            }

            sim.boostVisual = THREE.MathUtils.damp(sim.boostVisual, sim.boostActive ? 1 : 0, 6.5, dt);

            const speedBonus =
              (vDef.baseStats.speed - 50) * 0.16 +
              s.characterUpgrades.thrusterForce * 0.75 +
              vCustom.engineLv * 0.65 +
              cDef.bonusSpeed;
            const distRamp = Math.min(26, (sim.distance / WORLD_LENGTH_METERS) * 2.2);
            const baseSpd = 34 + distRamp + speedBonus;
            const boostMult = 1 + sim.boostVisual * (0.72 + (vDef.baseStats.boost / 100) * 0.2);
            sim.speed = THREE.MathUtils.damp(sim.speed, baseSpd * boostMult, 3.2, dt);
            scrollSpeed = sim.speed;

            // Continuous 10,000 KM chapter odometer & score
            sim.distance += sim.speed * dt * KM_PER_WORLD_UNIT;
            const auraMult = 1 + s.characterUpgrades.auraPower * 0.08 + cDef.bonusAuraPct / 100;
            sim.score += sim.speed * dt * (1 + sim.boostVisual * 0.8) * auraMult;

            // Progressive story beats inside each 10,000 KM chapter (2,500 / 5,000 / 7,500 km)
            const prevThreshold = sim.nextBossDistance - WORLD_LENGTH_METERS;
            const segPct = (sim.distance - prevThreshold) / WORLD_LENGTH_METERS;
            const chapter = getStoryChapter(sim.worldId, sim.loopCount);
            if (segPct >= 0.25 && (sim.storyBeatMask & 1) === 0) {
              sim.storyBeatMask |= 1;
              sim.storySpeakerText = 'บันทึกการเดินทาง';
              sim.storyLineText = chapter.beats[0];
              sim.storyLineTimer = 5.0;
            } else if (segPct >= 0.5 && (sim.storyBeatMask & 2) === 0) {
              sim.storyBeatMask |= 2;
              sim.storySpeakerText = 'สัญญาณกลางทาง';
              sim.storyLineText = chapter.beats[1];
              sim.storyLineTimer = 5.0;
            } else if (segPct >= 0.75 && (sim.storyBeatMask & 4) === 0) {
              sim.storyBeatMask |= 4;
              sim.storySpeakerText = 'เตือนภัยเรดาร์';
              sim.storyLineText = chapter.beats[2];
              sim.storyLineTimer = 5.2;
            }

            // === TRIGGER FAT BOSS ENCOUNTER BEFORE CHANGING CHAPTER (EVERY 10,000 KM) ===
            if (sim.distance >= sim.nextBossDistance) {
              sim.distance = sim.nextBossDistance;
              sceneApiRef.current?.startBossEncounter(sim.worldId, sim.loopCount);
              emitAutoSaveNow();
            }
          } else {
            // Boss arena: slow highway smoothly to a dramatic stop & dismount character!
            sim.speed = THREE.MathUtils.damp(sim.speed, 0, 3.5, dt);
            sim.boostVisual = THREE.MathUtils.damp(sim.boostVisual, 0, 6, dt);
            scrollSpeed = sim.speed;

            // Smooth continuous auto-continue after defeating boss
            if (sim.phase === 'bossVictory') {
              sim.bossVictoryTimer = Math.max(0, sim.bossVictoryTimer - dt);
              if (sim.bossVictoryTimer <= 0) {
                advanceAfterBoss();
              }
            }
          }

          sim.dismountBlend = THREE.MathUtils.damp(
            sim.dismountBlend,
            sim.phase === 'running' ? 0 : 1,
            4.5,
            dt
          );

          if (sim.zoneBannerTimer > 0) {
            sim.zoneBannerTimer = Math.max(0, sim.zoneBannerTimer - dt);
          }
          if (sim.storyLineTimer > 0) {
            sim.storyLineTimer = Math.max(0, sim.storyLineTimer - dt);
          }

          // Continuous background Auto-Save every 2.5s
          sim.autoSaveTimer += dt;
          if (sim.autoSaveTimer >= 2.5) {
            sim.autoSaveTimer = 0;
            emitAutoSaveNow();
          }

          if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
          if (sim.hitFlash > 0) sim.hitFlash = Math.max(0, sim.hitFlash - dt * 2.8);
          if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
          if (sim.comboTimer > 0) {
            sim.comboTimer -= dt;
            if (sim.comboTimer <= 0) sim.combo = 0;
          }

          const handlingFactor =
            8.5 + s.characterUpgrades.reflexAgility * 0.75 + vCustom.stabilityLv * 0.65 + cDef.bonusHandling;
          const prevX = sim.playerX;
          sim.playerX = THREE.MathUtils.damp(sim.playerX, sim.targetX, handlingFactor, dt);
          const vx = (sim.playerX - prevX) / Math.max(dt, 0.001);
          sim.bankAngle = THREE.MathUtils.damp(
            sim.bankAngle,
            THREE.MathUtils.clamp(-vx * 0.042, -0.45, 0.45),
            10,
            dt
          );
          sim.jumpKickPitch = THREE.MathUtils.damp(sim.jumpKickPitch, 0, 6.5, dt);
          sim.pitchAngle = THREE.MathUtils.damp(
            sim.pitchAngle,
            (sim.boostActive ? -0.14 : 0.02) + sim.jumpKickPitch,
            8,
            dt
          );

          if (!sim.grounded) {
            sim.vy -= 36 * dt;
            sim.playerY += sim.vy * dt;
            if (sim.playerY <= 0.72) {
              sim.playerY = 0.72;
              sim.vy = 0;
              sim.grounded = true;
              sim.jumpsUsed = 0;
              callbacksRef.current.onHUDUpdate(buildHUDPayload());
            }
          } else {
            sim.playerY = 0.72 + Math.sin(elapsed * 4.2) * 0.09;
          }

          if (sim.jumpRingTimer > 0) {
            sim.jumpRingTimer = Math.max(0, sim.jumpRingTimer - dt);
            const prog = 1 - sim.jumpRingTimer / 0.48;
            jumpRingMesh.scale.setScalar(0.85 + prog * 3.2);
            jumpRingMat.opacity = (1 - prog) * 0.9;
            if (sim.jumpRingTimer <= 0) jumpRingMesh.visible = false;
          }

          audio.setJetIntensity(sim.boostVisual, Math.min(1, sim.speed / 65));

          // Spawn obstacles, orbs & Winged Lizard Bots only while racing down the highway
          if (sim.phase === 'running') {
            const spawnInterval = Math.max(0.56, 1.24 - (sim.distance / WORLD_LENGTH_METERS) * 0.06);
            sim.spawnTimer -= dt * (1 + sim.boostVisual * 0.4);
            if (sim.spawnTimer <= 0) {
              spawnObstacleWave(sim.worldId, sim.distance);
              sim.spawnTimer = spawnInterval * (0.85 + Math.random() * 0.35);
            }

            sim.lizardSpawnTimer -= dt;
            if (sim.lizardSpawnTimer <= 0) {
              spawnWingedLizard(sim.worldId, sim.distance);
              sim.lizardSpawnTimer = Math.max(2.4, 4.4 - sim.worldId * 0.05) + Math.random() * 1.4;
            }

            sim.orbSpawnTimer -= dt;
            if (sim.orbSpawnTimer <= 0) {
              spawnOrbRow();
              sim.orbSpawnTimer = 1.45 + Math.random() * 0.9;
            }
          }

          // Obstacles update & collision
          for (let i = obstacles.length - 1; i >= 0; i--) {
            const obs = obstacles[i];
            obs.z += sim.speed * dt;
            if (obs.oscAmp > 0) {
              obs.x = THREE.MathUtils.clamp(
                obs.baseX + Math.sin(elapsed * 2.4 + obs.oscPhase) * obs.oscAmp,
                -5.6,
                5.6
              );
            }
            obs.mesh.position.set(obs.x, 0, obs.z);
            if (obs.kind === 'crystal') obs.mesh.rotation.y += dt * 1.4;
            else if (obs.kind === 'drone' && obs.mesh.children[1]) obs.mesh.children[1].rotation.z += dt * 3.5;
            else if (obs.kind === 'monolith' && activeBiomeIdx === 4 && obs.mesh.children[1]) {
              obs.mesh.children[1].rotation.z += dt * 1.8;
            }

            if (
              obs.active &&
              Math.abs(obs.z) < 1.35 &&
              Math.abs(obs.x - sim.playerX) < obs.halfW + 0.72
            ) {
              const clearedJump = sim.playerY > obs.height + 0.05;
              if (!clearedJump) {
                obs.active = false;
                if (sim.invulnTimer <= 0) {
                  sim.shields -= 1;
                  sim.combo = 0;
                  sim.hitFlash = 1.0;
                  sim.shakeTimer = 0.35;
                  sim.invulnTimer = 1.6;
                  spawnBurst(sim.playerX, sim.playerY + 0.6, 0, 0xef4444, 18);

                  if (sim.shields <= 0) {
                    sim.running = false;
                    sim.boostActive = false;
                    audio.playCrash();
                    audio.setGameActive(false);
                    emitAutoSaveNow();
                    callbacksRef.current.onGameOver(buildHUDPayload());
                  } else {
                    audio.playShieldHit();
                  }
                }
              }
            }

            if (obs.z > 24) {
              obstaclesGroup.remove(obs.mesh);
              obstacles.splice(i, 1);
            }
          }

          // Collect star orbs with Star Magnet
          const magnetRadius = 2.6 + s.characterUpgrades.starMagnet * 0.75 + s.characterUpgrades.auraPower * 0.2;
          for (let i = orbs.length - 1; i >= 0; i--) {
            const orb = orbs[i];
            orb.z += sim.speed * dt;
            const dx = sim.playerX - orb.x;
            const dz = -orb.z;
            const dist = Math.hypot(dx, dz);
            if (dist < magnetRadius && orb.z > -16 && orb.z < 3) {
              orb.x += dx * Math.min(1, dt * 11);
              orb.z += dz * Math.min(1, dt * 8);
              orb.y = THREE.MathUtils.damp(orb.y, sim.playerY + 0.5, 10, dt);
            } else {
              orb.y = 1.45 + Math.sin(elapsed * 4 + orb.phase) * 0.25;
            }
            orb.mesh.position.set(orb.x, orb.y, orb.z);
            orb.mesh.rotation.y += dt * 2.6;
            orb.mesh.rotation.x += dt * 1.4;

            if (Math.abs(orb.z) < 1.8 && Math.abs(orb.x - sim.playerX) < 1.95) {
              sim.starsCollected += 1;
              sim.pendingStarBank += 12;
              sim.combo += 1;
              sim.comboTimer = 3.2;
              sim.score += 35 * Math.min(6, 1 + Math.floor(sim.combo / 4));
              spawnBurst(orb.x, orb.y, orb.z, 0xfde047, 7);
              audio.playPickup(sim.combo - 1);
              orbsGroup.remove(orb.mesh);
              orbs.splice(i, 1);
              continue;
            }

            if (orb.z > 22) {
              orbsGroup.remove(orb.mesh);
              orbs.splice(i, 1);
            }
          }

          // Update Winged Lizard Bots (flapping wings, swaying flight, shootable!)
          for (let i = lizards.length - 1; i >= 0; i--) {
            const lz = lizards[i];
            lz.z += (sim.speed * 0.62) * dt;
            lz.x = THREE.MathUtils.clamp(lz.baseX + Math.sin(elapsed * 2.1 + lz.phase) * 2.1, -5.8, 5.8);
            lz.y = 2.0 + Math.sin(elapsed * 3.8 + lz.phase) * 0.45;
            lz.rig.group.position.set(lz.x, lz.y, lz.z);
            const flap = Math.sin(elapsed * 18 + lz.phase) * 0.65;
            lz.rig.wingL.rotation.z = flap;
            lz.rig.wingR.rotation.z = -flap;
            lz.rig.tail.rotation.y = Math.sin(elapsed * 9 + lz.phase) * 0.35;
            const hpRatio = Math.max(0.01, lz.hp / lz.maxHp);
            lz.rig.hpBarFill.scale.x = hpRatio;

            if (
              lz.active &&
              Math.abs(lz.z) < 1.8 &&
              Math.abs(lz.x - sim.playerX) < 1.85 &&
              Math.abs(lz.y - (sim.playerY + 0.5)) < 1.75
            ) {
              lz.active = false;
              if (sim.invulnTimer <= 0) {
                sim.shields -= 1;
                sim.combo = 0;
                sim.hitFlash = 1.0;
                sim.shakeTimer = 0.35;
                sim.invulnTimer = 1.6;
                spawnBurst(sim.playerX, sim.playerY + 0.6, 0, 0x4ade80, 14);
                if (sim.shields <= 0) {
                  sim.running = false;
                  sim.firing = false;
                  audio.playCrash();
                  audio.setGameActive(false);
                  emitAutoSaveNow();
                  callbacksRef.current.onGameOver(buildHUDPayload());
                } else {
                  audio.playShieldHit();
                }
              }
              lizardsGroup.remove(lz.rig.group);
              lizards.splice(i, 1);
              continue;
            }

            if (lz.z > 20 || !lz.active) {
              lizardsGroup.remove(lz.rig.group);
              lizards.splice(i, 1);
            }
          }

          // Update rocket impact fireball dome decay
          if (sim.rocketFlashTimer > 0) {
            sim.rocketFlashTimer = Math.max(0, sim.rocketFlashTimer - dt);
            const prog = 1 - sim.rocketFlashTimer / 0.55;
            rocketFlashMesh.position.set(0, 2.2, BOSS_ARENA_Z);
            rocketFlashMesh.scale.setScalar(1.8 + prog * 11.5);
            rocketFlashMat.opacity = Math.max(0, (1 - prog) * (1 - prog) * 0.92);
            if (sim.rocketFlashTimer <= 0) rocketFlashMesh.visible = false;
          }

          // Update Boss Bot animation, attacks & collision
          if (bossRig && sim.activeBossDef && (sim.phase === 'bossIntro' || sim.phase === 'bossFight')) {
            if (sim.phase === 'bossIntro') {
              sim.bossIntroTimer = Math.max(0, sim.bossIntroTimer - dt);
              const elapsedIntro = BOSS_INTRO_TOTAL - sim.bossIntroTimer;

              if (elapsedIntro < BOSS_ROCKET_FALL_TIME) {
                // Stage 1: Heavy rocket plunges straight down onto the highway in front of the player!
                const t = Math.min(1, elapsedIntro / BOSS_ROCKET_FALL_TIME);
                const ease = t * t * (0.35 + 0.65 * t); // Accelerating gravity plunge
                if (dropRocketRig) {
                  const ry = THREE.MathUtils.lerp(50, 0, ease);
                  const rz = THREE.MathUtils.lerp(BOSS_ARENA_Z - 14, BOSS_ARENA_Z, ease);
                  dropRocketRig.group.position.set(0, ry, rz);
                  dropRocketRig.group.rotation.x = THREE.MathUtils.lerp(0.24, 0, ease);
                  dropRocketRig.group.rotation.y += dt * 4.5;
                  const flk = 0.85 + Math.sin(elapsed * 55) * 0.28;
                  dropRocketRig.flameOuter.scale.set(1, flk, 1);
                  dropRocketRig.flameInner.scale.set(1, 0.9 + Math.cos(elapsed * 62) * 0.22, 1);

                  sim.rocketTrailTimer -= dt;
                  if (sim.rocketTrailTimer <= 0) {
                    sim.rocketTrailTimer = 0.032;
                    spawnBurst(
                      (Math.random() - 0.5) * 0.8,
                      ry + 8.5,
                      rz,
                      Math.random() < 0.5 ? 0xf97316 : 0xfef08a,
                      4
                    );
                  }
                }
              } else {
                // Stage 2: One-shot massive impact explosion!
                if (!sim.bossRocketExploded) {
                  sim.bossRocketExploded = true;
                  if (dropRocketRig) {
                    bossGroup.remove(dropRocketRig.group);
                    dropRocketRig.dispose();
                    dropRocketRig = null;
                  }
                  rocketFlashMesh.visible = true;
                  rocketFlashMesh.position.set(0, 2.2, BOSS_ARENA_Z);
                  rocketFlashMesh.scale.setScalar(2.0);
                  rocketFlashMat.opacity = 0.95;
                  sim.rocketFlashTimer = 0.55;
                  sim.shakeTimer = 0.72;
                  sim.storySpeakerText = sim.activeBossDef.nameTh;

                  // Massive triple shockwave + multi-color debris sparks
                  spawnBlastRing(0, 0.6, BOSS_ARENA_Z, 12.5, 0xffffff);
                  spawnBlastRing(0, 1.8, BOSS_ARENA_Z, 10.5, 0xf97316);
                  spawnBlastRing(0, 3.0, BOSS_ARENA_Z, 8.8, sim.activeBossDef.accentColor);
                  spawnBurst(0, 3.0, BOSS_ARENA_Z, 0xfef08a, 24);
                  spawnBurst(0, 2.0, BOSS_ARENA_Z, 0xf97316, 20);
                  spawnBurst(0, 4.2, BOSS_ARENA_Z, sim.activeBossDef.accentColor, 16);

                  audio.playRocketImpact();
                  audio.playBossIntro();

                  // Reveal the Boss Bot inside the explosion smoke!
                  bossRig.root.visible = true;
                  bossRig.root.position.set(0, 0.2, BOSS_ARENA_Z);
                }

                // Stage 3: Boss Bot bursts upward out of the blast with springy overshoot!
                const rt = Math.min(1, (elapsedIntro - BOSS_ROCKET_FALL_TIME) / BOSS_REVEAL_TIME);
                // Smooth pop-out scale curve: 0.1 -> 1.18 -> 1.0
                const popScale =
                  rt < 0.55
                    ? THREE.MathUtils.lerp(0.12, 1.18, Math.sin((rt / 0.55) * (Math.PI / 2)))
                    : THREE.MathUtils.lerp(1.18, 1.0, (rt - 0.55) / 0.45);
                const hopY = Math.sin(rt * Math.PI) * 3.8 * (1 - rt * 0.35);
                bossRig.root.scale.setScalar(popScale);
                bossRig.root.position.set(0, hopY, BOSS_ARENA_Z);
                bossRig.root.rotation.y = (1 - rt) * 0.55 * Math.sin(rt * Math.PI * 2);
                bossRig.leftArm.rotation.x = -0.9 * (1 - rt);
                bossRig.rightArm.rotation.x = -0.9 * (1 - rt);
              }

              if (sim.bossIntroTimer <= 0) {
                sim.phase = 'bossFight';
                bossRig.root.visible = true;
                bossRig.root.scale.setScalar(1);
                bossRig.root.rotation.y = 0;
                bossRig.root.position.set(0, 0, BOSS_ARENA_Z);
                sim.shakeTimer = 0.26;
              }
            } else {
              sim.bossMovePhase += dt * (0.75 + Math.min(0.65, sim.loopCount * 0.1));
              const bx = Math.sin(sim.bossMovePhase) * 4.4;
              bossRig.root.position.set(bx, Math.abs(Math.sin(elapsed * 5.2)) * 0.25, BOSS_ARENA_Z);
              bossRig.bodyGroup.rotation.z = Math.cos(sim.bossMovePhase) * 0.08;
              bossRig.leftArm.rotation.x = Math.sin(elapsed * 4.2) * 0.28;
              bossRig.rightArm.rotation.x = -0.35 + Math.sin(elapsed * 3.0) * 0.14;
              bossRig.leftLeg.rotation.x = Math.sin(elapsed * 5.2) * 0.22;
              bossRig.rightLeg.rotation.x = -Math.sin(elapsed * 5.2) * 0.22;
              if (bossRig.wingGroup) {
                bossRig.wingGroup.rotation.x = Math.sin(elapsed * 8) * 0.2;
              }

              // Hit flash decay
              if (sim.bossFlashTimer > 0) {
                sim.bossFlashTimer = Math.max(0, sim.bossFlashTimer - dt);
                const f = sim.bossFlashTimer > 0 ? 0.85 : 0;
                for (const m of bossRig.flashMaterials) {
                  m.emissiveIntensity = f > 0 ? 1.5 : 0.22;
                }
              }

              // Boss attack patterns scaling gently with distance
              sim.bossAttackTimer -= dt;
              if (sim.bossAttackTimer <= 0) {
                const pat = sim.activeBossDef.attackPattern;
                const diffBoost = Math.min(1.8, 1 + sim.worldId * 0.02 + (sim.loopCount - 1) * 0.35);
                const shotSpd = 23 * diffBoost;
                const shotSpawnZ = BOSS_ARENA_Z + 3;
                if (pat === 'wave') {
                  spawnBossOrb(0, 0.72, shotSpawnZ, 0, shotSpd * 0.78, true);
                } else if (pat === 'spread') {
                  [-0.18, 0, 0.18].forEach((a) => {
                    spawnBossOrb(bx, 1.35, shotSpawnZ, Math.sin(a) * shotSpd, shotSpd, false);
                  });
                } else if (pat === 'barrage') {
                  const aim = THREE.MathUtils.clamp((sim.playerX - bx) * 0.45, -7, 7);
                  spawnBossOrb(bx - 1.4, 1.45, shotSpawnZ, aim * 0.8, shotSpd * 1.05, false);
                  spawnBossOrb(bx + 1.4, 1.45, shotSpawnZ, aim * 1.1, shotSpd * 0.96, false);
                  if (Math.random() < 0.35) spawnBossOrb(0, 0.72, shotSpawnZ, 0, shotSpd * 0.74, true);
                } else {
                  const aim = THREE.MathUtils.clamp((sim.playerX - bx) * 0.52, -7.5, 7.5);
                  spawnBossOrb(bx, 1.45, shotSpawnZ, aim, shotSpd, false);
                }
                sim.bossAttackTimer = Math.max(0.9, 2.05 - sim.worldId * 0.028 - (sim.loopCount - 1) * 0.18);
              }
            }
          }

          // Update Boss Projectiles
          for (let i = 0; i < BOSS_SHOT_POOL_SIZE; i++) {
            const bs = bossShotPool[i];
            if (!bs.active) continue;
            bs.x += bs.vx * dt;
            bs.z += bs.vz * dt;
            bs.mesh.position.set(bs.x, bs.y, bs.z);

            const hitZ = Math.abs(bs.z) < 1.25;
            const hitX = bs.isWave ? true : Math.abs(bs.x - sim.playerX) < 1.35;
            const clearedWave = bs.isWave ? sim.playerY > 1.45 : sim.playerY > 2.55;
            if (hitZ && hitX && !clearedWave) {
              bs.active = false;
              bs.mesh.visible = false;
              if (sim.invulnTimer <= 0 && sim.phase === 'bossFight') {
                sim.shields -= 1;
                sim.hitFlash = 1.0;
                sim.shakeTimer = 0.38;
                sim.invulnTimer = 1.5;
                spawnBurst(sim.playerX, sim.playerY + 0.6, 0, 0xf43f5e, 14);
                if (sim.shields <= 0) {
                  sim.running = false;
                  sim.firing = false;
                  audio.playCrash();
                  audio.setGameActive(false);
                  emitAutoSaveNow();
                  callbacksRef.current.onGameOver(buildHUDPayload());
                } else {
                  audio.playShieldHit();
                }
              }
              continue;
            }
            if (bs.z > 14) {
              bs.active = false;
              bs.mesh.visible = false;
            }
          }

          // Update Player Bullets (hit Winged Lizards AND Fat Boss Bots!)
          const handleBossDefeated = () => {
            if (!sim.activeBossDef || sim.phase === 'bossVictory') return;
            sim.phase = 'bossVictory';
            sim.firing = false;
            sim.shakeTimer = 0.65;
            const bx = bossRig ? bossRig.root.position.x : 0;
            spawnBurst(bx, 3.2, BOSS_ARENA_Z, 0xfde047, 28);
            spawnBlastRing(bx, 1.2, BOSS_ARENA_Z, 9.5, 0xf97316);
            audio.playBossDefeat();
            if (bossRig) {
              bossGroup.remove(bossRig.root);
              bossRig.dispose();
              bossRig = null;
            }
            for (const bs of bossShotPool) {
              bs.active = false;
              bs.mesh.visible = false;
            }
            const nextInfo = getWorldIdForDistance(sim.nextBossDistance + 2);
            const nextWorld = getWorld(nextInfo.worldId);
            const currentChapter = getStoryChapter(sim.worldId, sim.loopCount);
            const bounty = 240 + sim.worldId * 30;
            const newDefeated = saveRef.current.bossesDefeated + 1;
            const newRankLv = Math.min(20, Math.max(saveRef.current.astronautRank, 1 + newDefeated));
            const isNewRank = newRankLv > saveRef.current.astronautRank;
            sim.pendingStarBank += bounty;
            sim.score += 1200 + sim.worldId * 180;
            sim.bossVictoryTimer = BOSS_VICTORY_DURATION;
            sim.storySpeakerText = 'จบบทที่ ' + sim.worldId;
            sim.storyLineText = currentChapter.victoryLineTh;
            sim.storyLineTimer = BOSS_VICTORY_DURATION + 0.5;
            sceneApiRef.current?.applyWorldTarget(nextInfo.worldId, false);
            callbacksRef.current.onBossDefeated({
              boss: sim.activeBossDef,
              worldId: sim.worldId,
              nextWorldId: nextInfo.worldId,
              nextWorldNameTh: nextWorld.nameTh,
              starReward: bounty,
              rank: getAstronautRank(newRankLv),
              isNewRank,
              bossesDefeated: newDefeated,
              storyVictoryLine: currentChapter.victoryLineTh,
            });
            emitAutoSaveNow();
          };

          for (let i = 0; i < BULLET_POOL_SIZE; i++) {
            const b = bulletPool[i];
            if (!b.active) continue;
            const stepX = b.vx * dt;
            const stepZ = b.vz * dt;
            b.x += stepX;
            b.z += stepZ;
            b.travelled += Math.hypot(stepX, stepZ);
            b.mesh.position.set(b.x, b.y, b.z);
            if (b.isFlame) {
              const sF = 1.4 + (b.travelled / b.maxRange) * 2.2;
              b.mesh.scale.set(sF, sF, sF * 1.2);
            }

            let consumed = false;

            // 1. Check hit against Winged Lizard Bots
            for (let j = lizards.length - 1; j >= 0; j--) {
              const lz = lizards[j];
              if (!lz.active) continue;
              if (Math.abs(b.z - lz.z) < 2.8 && Math.abs(b.x - lz.x) < 2.6 + (b.isExplosive ? 1.5 : 0)) {
                lz.hp = 0;
                consumed = true;
                spawnBurst(b.x, b.y, b.z, b.color.getHex(), 6);
                if (b.blastRadius > 0) {
                  spawnBlastRing(b.x, b.y, b.z, b.blastRadius * 0.7, b.color.getHex());
                  if (b.isExplosive) audio.playExplosion();
                }
                lz.active = false;
                sim.lizardsKilled += 1;
                sim.pendingStarBank += 25;
                sim.starsCollected += 1;
                sim.score += 140;
                spawnBurst(lz.x, lz.y, lz.z, 0x4ade80, 14);
                audio.playLizardKill();
                break;
              }
            }

            // 2. Check hit against Fat Boss Bot
            if (!consumed && bossRig && sim.phase === 'bossFight') {
              const bx = bossRig.root.position.x;
              if (b.z < BOSS_ARENA_Z + 3.5 && b.z > BOSS_ARENA_Z - 4.5 && Math.abs(b.x - bx) < 3.6 + (b.isExplosive ? 1.2 : 0)) {
                sim.bossHp -= b.damage;
                sim.bossFlashTimer = 0.09;
                consumed = true;
                spawnBurst(b.x, Math.max(1.8, b.y + 1.1), BOSS_ARENA_Z + 1.8, b.color.getHex(), b.isExplosive ? 14 : 6);
                if (b.blastRadius > 0) {
                  spawnBlastRing(b.x, 1.8, BOSS_ARENA_Z + 1.5, b.blastRadius * 0.8, b.color.getHex());
                  if (b.isExplosive) audio.playExplosion();
                }
                if (sim.bossHp <= 0) {
                  sim.bossHp = 0;
                  handleBossDefeated();
                }
              }
            }

            if (consumed || b.travelled >= b.maxRange || b.z < -145) {
              b.active = false;
              b.mesh.visible = false;
            }
          }

          sim.hudEmitTimer += dt;
          if (sim.hudEmitTimer >= 0.066) {
            sim.hudEmitTimer = 0;
            callbacksRef.current.onHUDUpdate(buildHUDPayload());
          }
        } else {
          sim.playerX = THREE.MathUtils.damp(sim.playerX, 0, 5, dt);
          sim.playerY = 0.72 + Math.sin(elapsed * 2.1) * 0.14;
          sim.bankAngle = THREE.MathUtils.damp(sim.bankAngle, Math.sin(elapsed * 0.9) * 0.05, 4, dt);
          sim.pitchAngle = THREE.MathUtils.damp(sim.pitchAngle, 0, 4, dt);
          sim.boostVisual = THREE.MathUtils.damp(sim.boostVisual, 0.15, 3, dt);
        }

        // Scroll road texture, lane stripe mask & roadside trees smoothly toward the player (+Z)
        if (scrollSpeed > 0.01) {
          const roadStep = (scrollSpeed * dt) / (ROAD_LENGTH / 14);
          worldEnv.roadTexture.offset.y += roadStep;
          worldEnv.stripeTexture.offset.y += roadStep;
          for (let i = 0; i < worldEnv.treePairs.length; i++) {
            const t = worldEnv.treePairs[i];
            t.position.z += scrollSpeed * dt;
            if (t.position.z > 28) {
              t.position.z -= ROAD_LENGTH;
            }
          }
        }

        speedLineMat.opacity = sim.boostVisual * 0.65;
        if (sim.boostVisual > 0.05) {
          for (const sl of speedLines) {
            sl.position.z += scrollSpeed * 1.9 * dt;
            if (sl.position.z > 18) {
              sl.position.z = -110 - Math.random() * 40;
              sl.position.x = (Math.random() - 0.5) * 26;
            }
          }
        }

        // Update zero-GC Spark Pool
        for (let i = 0; i < SPARK_POOL_SIZE; i++) {
          const sp = sparkPool[i];
          if (!sp.active) continue;
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sp.active = false;
            sp.mesh.visible = false;
            continue;
          }
          sp.vy -= 18 * dt;
          sp.mesh.position.x += sp.vx * dt;
          sp.mesh.position.y += sp.vy * dt;
          sp.mesh.position.z += sp.vz * dt;
          sp.mesh.rotation.x += dt * 7;
          sp.mesh.rotation.y += dt * 7;
          (sp.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - sp.life / sp.maxLife;
        }

        // Track grounded contact shadow blob beneath hovering silver disc
        contactShadowMesh.position.x = sim.playerX;
        const heightScale = Math.max(0.55, 1 - (sim.playerY - 0.72) * 0.08);
        contactShadowMesh.scale.setScalar(heightScale);
        contactShadowMat.opacity = 0.44 * heightScale;

        // Animate player rig (supports smooth dismount onto asphalt during Boss Battles!)
        const dm = sim.dismountBlend;
        playerRig.root.position.set(sim.playerX, sim.playerY - dm * 0.56, 0);
        if (curMode === 'hangar' || curMode === 'characters' || curMode === 'weapons') {
          sim.hangarYaw += dt * (curMode === 'characters' || curMode === 'weapons' ? 0.3 : 0.38);
          playerRig.root.rotation.y = sim.hangarYaw;
        } else if (curMode === 'title') {
          playerRig.root.rotation.y = Math.sin(elapsed * 0.52) * 0.48 + Math.PI;
        } else {
          playerRig.root.rotation.y = THREE.MathUtils.damp(playerRig.root.rotation.y, 0, 6, dt);
        }
        playerRig.tiltGroup.rotation.z = sim.bankAngle * (1 - dm * 0.6);
        playerRig.tiltGroup.rotation.x = sim.pitchAngle * (1 - dm * 0.7);
        playerRig.discSpinGroup.rotation.y += dt * (1.2 + sim.boostVisual * 4.5);

        // Smoothly glide the silver hover disc aside when hero dismounts to fight the boss on foot!
        playerRig.discSpinGroup.position.set(dm * 3.1, dm * 0.25, dm * 1.9);
        playerRig.auraRingOuter.position.set(dm * 3.1, 0.05 + dm * 0.25, dm * 1.9);
        playerRig.auraRingInner.position.set(dm * 3.1, -0.02 + dm * 0.25, dm * 1.9);
        playerRig.auraGlowSprite.position.set(dm * 3.1, -0.1 + dm * 0.25, dm * 1.9);
        if (activeWeaponRig) {
          activeWeaponRig.group.position.z = -0.34 + sim.weaponRecoil;
        }

        if (playerRig.capeMesh) {
          playerRig.capeMesh.rotation.x =
            0.35 + sim.boostVisual * 0.55 + Math.sin(elapsed * (curMode === 'playing' ? 14 : 4)) * 0.12;
        }
        if (playerRig.haloMesh) {
          playerRig.haloMesh.rotation.z += dt * 1.4;
          playerRig.haloMesh.position.y = 1.05 + Math.sin(elapsed * 3.0) * 0.04;
        }

        const auraScaleBase = 1 + s.characterUpgrades.auraPower * 0.045;
        const auraPulse = 1 + Math.sin(elapsed * 5.2) * 0.07 + sim.boostVisual * 0.25;
        playerRig.auraRingOuter.scale.setScalar(auraScaleBase * auraPulse);
        playerRig.auraRingInner.rotation.z += dt * (0.9 + sim.boostVisual * 2.5);
        playerRig.auraGlowSprite.scale.set(
          (5.2 + sim.boostVisual * 2.4) * auraScaleBase,
          2.2 + sim.boostVisual * 1.1,
          1
        );
        (playerRig.auraGlowSprite.material as THREE.SpriteMaterial).opacity =
          0.5 + Math.sin(elapsed * 6) * 0.08 + sim.boostVisual * 0.35;

        const domeMat = playerRig.shieldDome.material as THREE.MeshBasicMaterial;
        if (sim.invulnTimer > 0 && curMode === 'playing') {
          domeMat.opacity = 0.22 + Math.abs(Math.sin(elapsed * 18)) * 0.25;
        } else {
          domeMat.opacity = THREE.MathUtils.damp(domeMat.opacity, sim.boostVisual * 0.14, 5, dt);
        }

        const flameFlicker = 0.88 + Math.sin(elapsed * 42) * 0.14 + Math.cos(elapsed * 67) * 0.08;
        const flameLen = (0.58 + sim.boostVisual * 1.95 + s.characterUpgrades.thrusterForce * 0.05) * flameFlicker;
        const flameWid = 0.82 + sim.boostVisual * 0.48;
        for (const f of playerRig.flames) {
          f.scale.set(flameWid * (1 - dm), flameWid * (1 - dm), flameLen * (1 - dm));
        }
        for (const fi of playerRig.flameInner) {
          fi.scale.set(flameWid * 0.9 * (1 - dm), flameWid * 0.9 * (1 - dm), flameLen * 0.88 * (1 - dm));
        }
        if (!isMobile) {
          playerRig.flameLights.intensity = (2.4 + sim.boostVisual * 6.5 * flameFlicker) * (1 - dm);
        }

        if (curMode === 'title') {
          _targetCamPos.set(Math.sin(elapsed * 0.28) * 0.9, 3.35, 7.6);
          _targetLookAt.set(0, 1.55, -24);
          camera.fov = THREE.MathUtils.damp(camera.fov, 58 + portraitFovOffset * 0.7, 4, dt);
        } else if (curMode === 'characters' || curMode === 'weapons') {
          const dist = curMode === 'weapons' ? 4.35 : 4.65;
          _targetCamPos.set(0, 1.45 + Math.sin(sim.hangarPitch) * dist * 0.65, Math.cos(sim.hangarPitch) * dist);
          _targetLookAt.set(0, 1.1, 0);
          camera.fov = THREE.MathUtils.damp(camera.fov, 44 + portraitFovOffset * 0.5, 5, dt);
        } else if (curMode === 'hangar') {
          const dist = 6.2;
          _targetCamPos.set(0, 1.6 + Math.sin(sim.hangarPitch) * dist, Math.cos(sim.hangarPitch) * dist);
          _targetLookAt.set(0, 0.85, 0);
          camera.fov = THREE.MathUtils.damp(camera.fov, 48 + portraitFovOffset * 0.5, 5, dt);
        } else if (sim.phase === 'bossIntro' || sim.phase === 'bossFight' || sim.phase === 'bossVictory') {
          const shakeX = sim.shakeTimer > 0 ? (Math.random() - 0.5) * 0.78 : 0;
          const shakeY = sim.shakeTimer > 0 ? (Math.random() - 0.5) * 0.56 : 0;
          let lookY = 3.1;
          if (sim.phase === 'bossIntro' && !sim.bossRocketExploded) {
            const tFall = Math.min(1, (BOSS_INTRO_TOTAL - sim.bossIntroTimer) / BOSS_ROCKET_FALL_TIME);
            lookY = THREE.MathUtils.lerp(13.5, 3.1, tFall * tFall);
          }
          _targetCamPos.set(sim.playerX * 0.35 + shakeX, 5.15 + shakeY, 11.4);
          _targetLookAt.set(0, lookY, BOSS_ARENA_Z + 4);
          camera.fov = THREE.MathUtils.damp(camera.fov, 56 + portraitFovOffset * 0.9, 5, dt);
        } else {
          const shakeX = sim.shakeTimer > 0 ? (Math.random() - 0.5) * 0.65 : 0;
          const shakeY = sim.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;
          _targetCamPos.set(
            sim.playerX * 0.62 + shakeX,
            4.9 + (sim.playerY - 0.72) * 0.45 + shakeY,
            9.2 + sim.boostVisual * 1.25
          );
          _targetLookAt.set(sim.playerX * 0.4, 2.0, -28);
          camera.fov = THREE.MathUtils.damp(camera.fov, 62 + portraitFovOffset + sim.boostVisual * 16, 5, dt);
        }

        camera.position.lerp(_targetCamPos, Math.min(1, dt * 6.5));
        _vec3.copy(_targetLookAt);
        camera.lookAt(_vec3);
        if (Math.abs(camera.fov - lastFov) > 0.04) {
          lastFov = camera.fov;
          camera.updateProjectionMatrix();
        }

        renderer.render(scene, camera);

        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        canvasEl.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        document.removeEventListener('visibilitychange', handleVisibility);
        canvasEl.removeEventListener('webglcontextlost', handleContextLost);
        canvasEl.removeEventListener('webglcontextrestored', handleContextRestored);

        clearEntities();
        for (const sp of sparkPool) {
          (sp.mesh.material as THREE.Material).dispose();
        }
        contactShadowGeo.dispose();
        contactShadowMat.dispose();
        jumpRingGeo.dispose();
        jumpRingMat.dispose();
        Object.values(sharedObsGeos).forEach((g) => g.dispose());
        obsBaseMat.dispose();
        obsGlowMat.dispose();
        orbGeo.dispose();
        orbMat.dispose();
        sparkGeo.dispose();
        speedLineGeo.dispose();
        speedLineMat.dispose();
        glowTex.dispose();
        silverTex.dispose();
        envTex.dispose();
        if (bossRig) {
          bossGroup.remove(bossRig.root);
          bossRig.dispose();
        }
        if (dropRocketRig) {
          bossGroup.remove(dropRocketRig.group);
          dropRocketRig.dispose();
        }
        rocketFlashGeo.dispose();
        rocketFlashMat.dispose();
        if (activeWeaponRig) {
          activeWeaponRig.dispose();
        }
        lizardAssets.dispose();
        bulletGeo.dispose();
        for (const b of bulletPool) {
          (b.mesh.material as THREE.Material).dispose();
        }
        bossOrbGeo.dispose();
        bossWaveGeo.dispose();
        bossOrbMat.dispose();
        bossWaveMat.dispose();
        blastRingGeo.dispose();
        blastRingMat.dispose();
        playerRig.dispose();
        worldEnv.dispose();
        renderer.dispose();
        sceneApiRef.current = null;
      };
    }, [audio]);

    return (
      <div className="relative h-full w-full touch-game overflow-hidden bg-[#050811]">
        <div ref={mountRef} className="h-full w-full" />
        {contextLost && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050811]/95 px-6 text-center">
            <p className="font-display text-lg font-semibold text-slate-100">
              กำลังกู้คืนกราฟิก 3D...
            </p>
            <p className="mt-2 text-sm text-slate-400">
              กรุณารอสักครู่ หรือแตะรีเฟรชหน้าจอหากระบบยังไม่กลับมา
            </p>
          </div>
        )}
      </div>
    );
  }
);
