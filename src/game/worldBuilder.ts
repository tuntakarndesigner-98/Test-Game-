import * as THREE from 'three';
import { WorldConfig } from '../types/game';
import {
  createMoonTexture,
  createPlanetTexture,
  createRoadStripeTexture,
  createRoadTexture,
  createStoneTexture,
} from './textures';

export const ROAD_WIDTH = 15.6;
export const ROAD_LENGTH = 260;
export const LANE_POSITIONS = [-4.6, 0, 4.6];

export type BiomeArchetypeIndex = 0 | 1 | 2 | 3 | 4;

export function getBiomeForWorld(worldId: number): BiomeArchetypeIndex {
  return ((Math.max(1, worldId) - 1) % 5) as BiomeArchetypeIndex;
}

export interface SkyUniforms {
  uSkyTop: { value: THREE.Color };
  uSkyBottom: { value: THREE.Color };
  uNebulaA: { value: THREE.Color };
  uNebulaB: { value: THREE.Color };
  uTime: { value: number };
  // Smoothly interpolated weights for sky pattern geometry:
  // x = Milky Way Nebula (0), y = Solar Corona Bands (1), z = Aurora Curtains (2), w = Cyber/Void Vortex Rings (3+4)
  uSkyPattern: { value: THREE.Vector4 };
}

export interface MorphPropPair {
  root: THREE.Group;
  trees: THREE.Group; // biome 0: Moonlit forest trees
  obelisks: THREE.Group; // biome 1: Stepped solar relic obelisks
  crystals: THREE.Group; // biome 2: Faceted glowing crystal spires
  pylons: THREE.Group; // biome 3: Cyber neon pylon towers
  asteroids: THREE.Group; // biome 4: Floating astral void monoliths
  archSolar: THREE.Mesh; // overhead ring/portal for biome 1
  archCyber: THREE.Mesh; // overhead hex/torus gate for biome 3
  archVoid: THREE.Mesh; // overhead skewed ring portal for biome 4
  basePhase: number;
}

export interface WorldEnvironment {
  group: THREE.Group;
  skyUniforms: SkyUniforms;
  roadTexture: THREE.CanvasTexture;
  stripeTexture: THREE.CanvasTexture;
  roadMat: THREE.MeshStandardMaterial;
  stripeMat: THREE.MeshBasicMaterial;
  railMat: THREE.MeshStandardMaterial;
  railGlowMat: THREE.MeshBasicMaterial;
  moonGroup: THREE.Group;
  moonMat: THREE.MeshBasicMaterial;
  moonHaloMat: THREE.SpriteMaterial;
  moonRingMesh: THREE.Mesh;
  moonRingMat: THREE.MeshBasicMaterial;
  planetGroup: THREE.Group;
  planetMesh: THREE.Mesh;
  planetMat: THREE.MeshStandardMaterial;
  planetAtmoMat: THREE.SpriteMaterial;
  planetRingMat: THREE.MeshBasicMaterial;
  planetRingMesh: THREE.Mesh;
  handsGroup: THREE.Group;
  foliageMatA: THREE.MeshStandardMaterial;
  foliageMatB: THREE.MeshStandardMaterial;
  trunkMat: THREE.MeshStandardMaterial;
  handMat: THREE.MeshStandardMaterial;
  biomeGlowMat: THREE.MeshBasicMaterial;
  biomeBodyMat: THREE.MeshStandardMaterial;
  oceanMat: THREE.MeshStandardMaterial;
  oceanGlowMat: THREE.MeshBasicMaterial;
  treesGroup: THREE.Group;
  treePairs: THREE.Group[];
  morphPairs: MorphPropPair[];
  starsPoints: THREE.Points;
  applyBiomeWeights: (
    weights: [number, number, number, number, number],
    elapsed: number,
    blendFactor?: number
  ) => void;
  dispose: () => void;
}

/**
 * Mobile-optimized single-build GPU-morphing 3D cosmic environment.
 * Smoothly transforms BOTH colors AND physical geometry shapes across
 * 5 distinct cosmic biome families (sky pattern shapes, moon eclipse rings,
 * giant planet position/rings, carved stone hands, roadside landmarks,
 * and overhead road arches) with zero texture rebuilds and zero popping.
 */
export function buildWorldEnvironment(
  initialWorld: WorldConfig,
  glowTexture: THREE.Texture,
  maxAnisotropy: number,
  maxTreePairs = 14,
  isMobile = false
): WorldEnvironment {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const initBiome = getBiomeForWorld(initialWorld.id);
  const initSkyPat = new THREE.Vector4(
    initBiome === 0 ? 1 : 0,
    initBiome === 1 ? 1 : 0,
    initBiome === 2 ? 1 : 0,
    initBiome === 3 || initBiome === 4 ? 1 : 0
  );

  // 1. Lightweight GPU Multi-Pattern Sky Dome (seamless shape morphing across 4 procedural skies!)
  const skyUniforms: SkyUniforms = {
    uSkyTop: { value: new THREE.Color(initialWorld.skyTop) },
    uSkyBottom: { value: new THREE.Color(initialWorld.skyBottom) },
    uNebulaA: { value: new THREE.Color(initialWorld.nebulaPrimary) },
    uNebulaB: { value: new THREE.Color(initialWorld.nebulaSecondary) },
    uTime: { value: 0 },
    uSkyPattern: { value: initSkyPat },
  };

  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms as unknown as Record<string, THREE.IUniform>,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision mediump float;
        uniform vec3 uSkyTop;
        uniform vec3 uSkyBottom;
        uniform vec3 uNebulaA;
        uniform vec3 uNebulaB;
        uniform float uTime;
        uniform vec4 uSkyPattern;
        varying vec3 vDir;

        float fastCloud(vec2 p) {
          float a = sin(p.x * 1.15 + cos(p.y * 1.4)) * 0.5 + 0.5;
          float b = cos(p.y * 1.85 - sin(p.x * 1.65)) * 0.5 + 0.5;
          return a * 0.55 + b * 0.45;
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y * 0.85 + 0.25, 0.0, 1.0);
          vec3 col = mix(uSkyBottom, uSkyTop, h);

          vec2 uv = vec2(atan(d.z, d.x) * 2.0, d.y * 4.0);
          float c1 = fastCloud(uv + vec2(uTime * 0.025, 0.0));
          float c2 = fastCloud(uv * 2.1 - vec2(0.0, uTime * 0.018));
          float upMask = smoothstep(-0.15, 0.45, d.y + 0.2);

          // Pattern 0: Diagonal Milky Way Nebula band
          float bandCoord = d.x * 0.45 + d.y * 0.72 + d.z * 0.28;
          float band = exp(-bandCoord * bandCoord * 7.2);
          vec3 patNebula =
            uNebulaA * band * smoothstep(0.28, 0.9, c1) * 0.78 +
            uNebulaB * smoothstep(0.45, 0.94, c2) * (0.32 + band * 0.44) * upMask;

          // Pattern 1: Solar Relic Corona rings & warm horizon strata
          float rHorizon = abs(d.y - 0.14);
          float coronaBand = exp(-rHorizon * rHorizon * 18.0);
          float sunAlign = max(0.0, dot(d, vec3(0.0, 0.14, -0.99)));
          float ringWave = 0.5 + 0.5 * sin(sunAlign * 26.0 - uTime * 0.35);
          vec3 patSolar =
            uNebulaB * coronaBand * (0.48 + 0.36 * c1) +
            uNebulaA * pow(sunAlign, 4.0) * (0.35 + 0.45 * ringWave);

          // Pattern 2: Shimmering vertical Aurora curtains
          float curtainWave = sin(uv.x * 2.8 + sin(d.y * 3.0 + uTime * 0.22) * 1.4 + uTime * 0.18);
          float auroraCurtain = smoothstep(0.05, 0.95, curtainWave * 0.5 + 0.5) * exp(-pow(d.y - 0.28, 2.0) * 6.5);
          float ribbon = smoothstep(0.35, 0.92, sin(uv.x * 5.2 - uTime * 0.32) * 0.5 + 0.5);
          vec3 patAurora =
            uNebulaA * auroraCurtain * (0.42 + ribbon * 0.52) +
            uNebulaB * auroraCurtain * ribbon * 0.55;

          // Pattern 3 & 4: Concentric Cosmic Vortex / Portal Rings ahead
          float fwd = clamp(dot(d, vec3(0.0, 0.13, -0.99)), 0.0, 1.0);
          float ringDist = acos(fwd);
          float vortexRing = smoothstep(0.55, 0.98, sin(ringDist * 18.0 - uTime * 0.85) * 0.5 + 0.5);
          float swirl = 0.5 + 0.5 * sin(atan(d.y - 0.13, d.x) * 4.0 + ringDist * 5.0 - uTime * 0.4);
          vec3 patVortex =
            uNebulaA * vortexRing * (0.28 + 0.55 * fwd) * upMask +
            uNebulaB * swirl * smoothstep(0.25, 0.95, c1) * (0.25 + 0.5 * fwd);

          col += patNebula * uSkyPattern.x;
          col += patSolar * uSkyPattern.y;
          col += patAurora * uSkyPattern.z;
          col += patVortex * uSkyPattern.w;

          // Subtle lower-right cosmic glow accent
          float dustSpot = max(0.0, dot(d, vec3(0.62, 0.08, -0.78)));
          float d2 = dustSpot * dustSpot;
          col += uNebulaB * (d2 * d2 * dustSpot) * 0.28;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );

  const skyDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(285, isMobile ? 16 : 22, isMobile ? 10 : 14)),
    skyMat
  );
  group.add(skyDome);

  // 2. Crisp Starfield Points
  const starCount = isMobile ? 420 : 750;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 120 + Math.random() * 140;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) - 10;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starsPoints = new THREE.Points(
    starGeo,
    trackMat(
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: isMobile ? 2.2 : 1.8,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.88,
        fog: false,
      })
    )
  );
  group.add(starsPoints);

  // 3. Giant Full Moon + Morphing Eclipse/Portal Halo Ring at the horizon
  const moonGroup = new THREE.Group();
  moonGroup.position.set(0, 22, -165);
  moonGroup.scale.setScalar(initialWorld.moonScale);
  group.add(moonGroup);

  const moonTex = trackTex(createMoonTexture());
  const moonRadius = 21;
  const moonMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: moonTex,
      color: new THREE.Color(initialWorld.moonColor),
      fog: false,
    })
  );
  const moonMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(moonRadius, isMobile ? 22 : 30, isMobile ? 16 : 22)),
    moonMat
  );
  moonGroup.add(moonMesh);

  const moonHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: new THREE.Color(initialWorld.moonGlow),
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.scale.set(moonRadius * 4.3, moonRadius * 4.3, 1);
  moonHalo.position.z = -1;
  moonGroup.add(moonHalo);

  // Eclipse / Corona / Portal ring around the horizon moon (morphs smoothly per biome!)
  const moonRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialWorld.moonGlow),
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const moonRingMesh = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(moonRadius * 1.18, moonRadius * 1.48, isMobile ? 32 : 48)),
    moonRingMat
  );
  moonRingMesh.position.z = 0.5;
  moonGroup.add(moonRingMesh);

  // 4. Colossal Planet (smoothly glides across sky & tilts ring per biome!)
  const planetGroup = new THREE.Group();
  planetGroup.position.set(-76, 48, -142);
  group.add(planetGroup);

  const planetTex = trackTex(createPlanetTexture());
  const planetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: planetTex,
      color: new THREE.Color(initialWorld.planetColorA).lerp(new THREE.Color(0xffffff), 0.52),
      roughness: 0.72,
      metalness: 0.08,
      fog: false,
    })
  );
  const planetMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(48, isMobile ? 20 : 28, isMobile ? 14 : 20)),
    planetMat
  );
  planetMesh.rotation.z = 0.25;
  planetGroup.add(planetMesh);

  const planetAtmoMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: new THREE.Color(initialWorld.planetAtmosphere),
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const atmoSprite = new THREE.Sprite(planetAtmoMat);
  atmoSprite.scale.set(140, 140, 1);
  atmoSprite.position.set(2, -2, -6);
  planetGroup.add(atmoSprite);

  const planetRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialWorld.planetAtmosphere),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: initialWorld.planetHasRing ? 0.32 : 0.0,
      depthWrite: false,
      fog: false,
    })
  );
  const planetRingMesh = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(60, 84, isMobile ? 32 : 44)),
    planetRingMat
  );
  planetRingMesh.rotation.x = Math.PI * 0.42;
  planetRingMesh.rotation.y = 0.28;
  planetGroup.add(planetRingMesh);

  // 5. Asphalt Cosmic Highway Road + crisp separate stripe overlay
  const roadTexture = trackTex(createRoadTexture(maxAnisotropy));
  const roadGeo = trackGeo(new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_LENGTH));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: roadTexture,
      color: new THREE.Color(initialWorld.roadColor),
      roughness: 0.72,
      metalness: 0.16,
    })
  );
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(0, 0, -ROAD_LENGTH * 0.5 + 32);
  roadMesh.receiveShadow = !isMobile;
  group.add(roadMesh);

  const stripeTexture = trackTex(createRoadStripeTexture(maxAnisotropy));
  const stripeMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: stripeTexture,
      color: new THREE.Color(initialWorld.roadStripe),
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const stripeMesh = new THREE.Mesh(roadGeo, stripeMat);
  stripeMesh.position.set(0, 0.015, -ROAD_LENGTH * 0.5 + 32);
  group.add(stripeMesh);

  const deckMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(ROAD_WIDTH + 1.8, 0.8, ROAD_LENGTH)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0b0e16, roughness: 0.65, metalness: 0.25 }))
  );
  deckMesh.position.set(0, -0.45, -ROAD_LENGTH * 0.5 + 32);
  group.add(deckMesh);

  // Brushed Silver Metallic Side Rails
  const railMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialWorld.roadRail),
      metalness: 0.92,
      roughness: 0.18,
    })
  );
  const railGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialWorld.moonGlow),
      transparent: true,
      opacity: 0.72,
    })
  );
  [-1, 1].forEach((side) => {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.68, ROAD_LENGTH)), railMat);
    rail.position.set(side * (ROAD_WIDTH * 0.5 + 0.38), 0.1, -ROAD_LENGTH * 0.5 + 32);
    group.add(rail);

    const glowStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.14, ROAD_LENGTH)), railGlowMat);
    glowStrip.position.set(side * (ROAD_WIDTH * 0.5 + 0.04), 0.42, -ROAD_LENGTH * 0.5 + 32);
    group.add(glowStrip);
  });

  // 6. Monumental Sculpted Cosmic Stone Hands cradling the world-disc (subtly sink/rise per biome!)
  const handsGroup = new THREE.Group();
  group.add(handsGroup);
  const stoneTex = trackTex(createStoneTexture());
  const handMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: new THREE.Color(initialWorld.handsColor).lerp(new THREE.Color(0xffffff), 0.25),
      roughness: 0.88,
      metalness: 0.14,
    })
  );

  const buildHand = (side: -1 | 1) => {
    const hand = new THREE.Group();
    const wrist = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.2, 16, 8)), handMat);
    wrist.position.set(side * 10.2, -10.5, -14);
    wrist.rotation.z = side * 0.25;
    hand.add(wrist);

    const palm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 4.4, 7.6)), handMat);
    palm.position.set(side * 8.6, -2.5, -14);
    palm.rotation.z = side * 0.42;
    hand.add(palm);

    for (let f = 0; f < 4; f++) {
      const fz = -16.8 + f * 1.9;
      const seg1 = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.72, 3.0, 4, 6)), handMat);
      seg1.position.set(side * 10.6, 0.2, fz);
      seg1.rotation.z = -side * 0.52;
      hand.add(seg1);

      const seg2 = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.58, 2.2, 4, 6)), handMat);
      seg2.position.set(side * 11.4, 2.2, fz + 0.1);
      seg2.rotation.z = -side * 0.12;
      hand.add(seg2);
    }

    const thumb = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.8, 3.2, 4, 6)), handMat);
    thumb.position.set(side * 9.5, 0.7, -9.8);
    thumb.rotation.x = 0.55;
    thumb.rotation.z = -side * 0.28;
    hand.add(thumb);

    return hand;
  };
  handsGroup.add(buildHand(-1));
  handsGroup.add(buildHand(1));

  // 7. Dark Reflective Cosmic Ocean plane underneath with glowing horizon band
  const oceanGeo = trackGeo(new THREE.PlaneGeometry(420, 420));
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialWorld.oceanColor),
      roughness: 0.28,
      metalness: 0.58,
    })
  );
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(0, -16, -90);
  group.add(oceanMesh);

  const oceanGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialWorld.oceanGlow),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const oceanGlowMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(240, 26)), oceanGlowMat);
  oceanGlowMesh.rotation.x = -Math.PI / 2;
  oceanGlowMesh.position.set(0, -15.6, -135);
  group.add(oceanGlowMesh);

  // 8. Morphing Roadside Landmarks & Overhead Road Arches (5 distinct silhouettes!)
  const treesGroup = new THREE.Group();
  const treePairs: THREE.Group[] = [];
  const morphPairs: MorphPropPair[] = [];
  group.add(treesGroup);

  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialWorld.treeTrunk),
      roughness: 0.92,
      metalness: 0.04,
    })
  );
  const foliageMatA = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialWorld.treeFoliageA),
      roughness: 0.82,
      metalness: 0.05,
    })
  );
  const foliageMatB = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialWorld.treeFoliageB),
      roughness: 0.78,
      metalness: 0.05,
    })
  );
  const biomeBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialWorld.handsColor).lerp(new THREE.Color(0x94a3b8), 0.35),
      roughness: 0.45,
      metalness: 0.62,
    })
  );
  const biomeGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialWorld.moonGlow),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  // Shared lightweight geometries across all 5 biome landmark shapes
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 3.8, 6));
  const crownMainGeo = trackGeo(new THREE.DodecahedronGeometry(2.3, 0));
  const crownSubGeo = trackGeo(new THREE.DodecahedronGeometry(1.55, 0));

  const obeliskBaseGeo = trackGeo(new THREE.BoxGeometry(2.2, 2.0, 2.2));
  const obeliskShaftGeo = trackGeo(new THREE.CylinderGeometry(0.55, 1.05, 8.2, 4));
  const obeliskCapGeo = trackGeo(new THREE.OctahedronGeometry(0.85, 0));

  const crystalMainGeo = trackGeo(new THREE.ConeGeometry(1.45, 7.6, 5));
  const crystalSubGeo = trackGeo(new THREE.ConeGeometry(0.85, 4.4, 5));

  const pylonShaftGeo = trackGeo(new THREE.BoxGeometry(0.75, 9.5, 0.75));
  const pylonFinGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.25, 0.45));

  const asteroidGeo = trackGeo(new THREE.OctahedronGeometry(2.2, 0));
  const asteroidRingGeo = trackGeo(new THREE.TorusGeometry(2.8, 0.14, 6, 16));

  const solarArchGeo = trackGeo(new THREE.TorusGeometry(11.4, 0.32, 8, 28, Math.PI));
  const cyberArchGeo = trackGeo(new THREE.TorusGeometry(11.2, 0.28, 6, 6, Math.PI));
  const voidArchGeo = trackGeo(new THREE.TorusGeometry(11.8, 0.24, 6, 20));

  const spacing = ROAD_LENGTH / maxTreePairs;
  for (let i = 0; i < maxTreePairs; i++) {
    const pair = new THREE.Group();
    const z = -i * spacing + 22;
    pair.position.set(0, 0, z);

    const trees = new THREE.Group();
    const obelisks = new THREE.Group();
    const crystals = new THREE.Group();
    const pylons = new THREE.Group();
    const asteroids = new THREE.Group();

    [-1, 1].forEach((side, sIdx) => {
      const s = 0.86 + ((i * 37 + sIdx * 13) % 100) * 0.0045;
      const sideX = side * (ROAD_WIDTH * 0.5 + 2.7 + (i % 2) * 1.15);

      // Biome 0: Moonlit Forest Trees
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.9;
      tree.add(trunk);
      const c1 = new THREE.Mesh(crownMainGeo, foliageMatA);
      c1.position.set(0, 4.9, 0);
      c1.scale.set(1.18, 0.92, 1.05);
      tree.add(c1);
      const c2 = new THREE.Mesh(crownSubGeo, foliageMatB);
      c2.position.set(-side * 1.15, 5.4, 0.55);
      tree.add(c2);
      const c3 = new THREE.Mesh(crownSubGeo, foliageMatA);
      c3.position.set(side * 0.9, 4.2, -0.6);
      tree.add(c3);
      tree.position.set(sideX, 0, 0);
      tree.scale.setScalar(s);
      tree.rotation.y = i * 1.1 + sIdx * 0.7;
      trees.add(tree);

      // Biome 1: Stepped Golden Solar Obelisks
      const ob = new THREE.Group();
      const obBase = new THREE.Mesh(obeliskBaseGeo, biomeBodyMat);
      obBase.position.y = 1.0;
      ob.add(obBase);
      const obShaft = new THREE.Mesh(obeliskShaftGeo, biomeBodyMat);
      obShaft.position.y = 5.5;
      obShaft.rotation.y = Math.PI / 4;
      ob.add(obShaft);
      const obCap = new THREE.Mesh(obeliskCapGeo, biomeGlowMat);
      obCap.position.y = 10.6;
      obCap.scale.set(0.85, 1.4, 0.85);
      ob.add(obCap);
      ob.position.set(sideX, 0, 0);
      ob.scale.setScalar(s * 0.95);
      obelisks.add(ob);

      // Biome 2: Faceted Crystal Aurora Spires
      const cr = new THREE.Group();
      const crMain = new THREE.Mesh(crystalMainGeo, biomeGlowMat);
      crMain.position.y = 3.8;
      crMain.rotation.z = side * 0.14;
      cr.add(crMain);
      const crSubA = new THREE.Mesh(crystalSubGeo, biomeBodyMat);
      crSubA.position.set(-side * 1.15, 2.0, 0.45);
      crSubA.rotation.z = side * 0.34;
      cr.add(crSubA);
      const crSubB = new THREE.Mesh(crystalSubGeo, foliageMatB);
      crSubB.position.set(side * 0.95, 1.9, -0.5);
      crSubB.rotation.z = -side * 0.25;
      cr.add(crSubB);
      cr.position.set(sideX, 0, 0);
      cr.scale.setScalar(s);
      crystals.add(cr);

      // Biome 3: Cyber Neon Pylons
      const py = new THREE.Group();
      const shaft = new THREE.Mesh(pylonShaftGeo, biomeBodyMat);
      shaft.position.y = 4.75;
      py.add(shaft);
      for (let f = 0; f < 3; f++) {
        const fin = new THREE.Mesh(pylonFinGeo, biomeGlowMat);
        fin.position.set(-side * 0.65, 3.2 + f * 2.4, 0);
        py.add(fin);
      }
      py.position.set(sideX, 0, 0);
      py.scale.setScalar(s * 0.95);
      pylons.add(py);

      // Biome 4: Floating Astral Void Monoliths
      const ast = new THREE.Group();
      const rock = new THREE.Mesh(asteroidGeo, biomeBodyMat);
      rock.position.y = 5.4 + (i % 3) * 1.2;
      rock.scale.set(0.9, 1.6, 0.9);
      rock.rotation.set(i * 0.4, sIdx * 0.9, side * 0.28);
      ast.add(rock);
      const halo = new THREE.Mesh(asteroidRingGeo, biomeGlowMat);
      halo.position.y = rock.position.y;
      halo.rotation.x = Math.PI * 0.38;
      halo.rotation.y = side * 0.4;
      ast.add(halo);
      ast.position.set(sideX + side * 0.9, 0, 0);
      ast.scale.setScalar(s * 0.92);
      asteroids.add(ast);
    });

    // Overhead highway arches spaced every other pair for dramatic vista framing
    const showArchSlot = i % 2 === 0;
    const archSolar = new THREE.Mesh(solarArchGeo, biomeGlowMat);
    archSolar.position.y = 0.0;
    archSolar.visible = false;

    const archCyber = new THREE.Mesh(cyberArchGeo, biomeGlowMat);
    archCyber.position.y = 0.2;
    archCyber.visible = false;

    const archVoid = new THREE.Mesh(voidArchGeo, biomeGlowMat);
    archVoid.position.y = 5.2;
    archVoid.rotation.z = 0.22;
    archVoid.visible = false;

    if (showArchSlot) {
      pair.add(archSolar);
      pair.add(archCyber);
      pair.add(archVoid);
    }

    pair.add(trees);
    pair.add(obelisks);
    pair.add(crystals);
    pair.add(pylons);
    pair.add(asteroids);

    treesGroup.add(pair);
    treePairs.push(pair);
    morphPairs.push({
      root: pair,
      trees,
      obelisks,
      crystals,
      pylons,
      asteroids,
      archSolar,
      archCyber,
      archVoid,
      basePhase: i * 0.95,
    });
  }

  const applyBiomeWeights = (
    weights: [number, number, number, number, number],
    elapsed: number,
    blendFactor = 0.045
  ) => {
    const [w0, w1, w2, w3, w4] = weights;
    skyUniforms.uSkyPattern.value.set(w0, w1, w2, Math.min(1, w3 + w4));

    // Smooth moon eclipse / portal ring intensity
    moonRingMat.opacity = THREE.MathUtils.clamp(w1 * 0.65 + w3 * 0.42 + w4 * 0.72, 0, 0.8);
    moonRingMesh.rotation.z = elapsed * 0.14;
    const ringScale = 0.95 + w1 * 0.14 + w4 * 0.26;
    moonRingMesh.scale.setScalar(ringScale);

    // Smoothly glide planet position & tilt between biomes so the skyline transforms
    const targetPX = -76 + w1 * 42 + w2 * 138 + w3 * 16 - w4 * 12;
    const targetPY = 48 + w1 * 6 - w2 * 8 + w3 * 10 + w4 * 16;
    planetGroup.position.x = THREE.MathUtils.lerp(planetGroup.position.x, targetPX, blendFactor);
    planetGroup.position.y = THREE.MathUtils.lerp(planetGroup.position.y, targetPY, blendFactor);

    // Smoothly lower/raise the sculpted cosmic stone hands per biome (prominent in Lunar & Void)
    const targetHandsY = -12.0 * (1 - Math.min(1, w0 * 1.15 + w4 * 0.8 + w1 * 0.4));
    handsGroup.position.y = THREE.MathUtils.lerp(handsGroup.position.y, targetHandsY, blendFactor);

    const setGroupMorph = (grp: THREE.Group, w: number, floatAmp = 0, phase = 0) => {
      if (w < 0.025) {
        grp.visible = false;
        return;
      }
      grp.visible = true;
      const s = 0.25 + w * 0.75;
      grp.scale.set(s, Math.max(0.05, w), s);
      grp.position.y = -(1 - w) * 6.5 + (floatAmp > 0 ? Math.sin(elapsed * 1.7 + phase) * floatAmp * w : 0);
    };

    for (let i = 0; i < morphPairs.length; i++) {
      const mp = morphPairs[i];
      if (!mp.root.visible) continue;
      setGroupMorph(mp.trees, w0);
      setGroupMorph(mp.obelisks, w1);
      setGroupMorph(mp.crystals, w2, 0.25, mp.basePhase);
      setGroupMorph(mp.pylons, w3);
      setGroupMorph(mp.asteroids, w4, 0.95, mp.basePhase);

      if (i % 2 === 0) {
        mp.archSolar.visible = w1 > 0.03;
        if (mp.archSolar.visible) {
          mp.archSolar.scale.setScalar(0.55 + w1 * 0.45);
          mp.archSolar.position.y = -(1 - w1) * 5.0;
        }
        mp.archCyber.visible = w3 > 0.03;
        if (mp.archCyber.visible) {
          mp.archCyber.scale.setScalar(0.55 + w3 * 0.45);
          mp.archCyber.position.y = 0.2 - (1 - w3) * 5.0;
        }
        mp.archVoid.visible = w4 > 0.03;
        if (mp.archVoid.visible) {
          mp.archVoid.scale.setScalar(0.45 + w4 * 0.55);
          mp.archVoid.rotation.z = elapsed * 0.35 + mp.basePhase;
        }
      }
    }
  };

  // Apply initial biome visibility cleanly right at spawn
  const initWeights: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  initWeights[initBiome] = 1;
  applyBiomeWeights(initWeights, 0, 1);

  return {
    group,
    skyUniforms,
    roadTexture,
    stripeTexture,
    roadMat,
    stripeMat,
    railMat,
    railGlowMat,
    moonGroup,
    moonMat,
    moonHaloMat,
    moonRingMesh,
    moonRingMat,
    planetGroup,
    planetMesh,
    planetMat,
    planetAtmoMat,
    planetRingMat,
    planetRingMesh,
    handsGroup,
    foliageMatA,
    foliageMatB,
    trunkMat,
    handMat,
    biomeGlowMat,
    biomeBodyMat,
    oceanMat,
    oceanGlowMat,
    treesGroup,
    treePairs,
    morphPairs,
    starsPoints,
    applyBiomeWeights,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
