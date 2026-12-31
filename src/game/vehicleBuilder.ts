import * as THREE from 'three';
import { CharacterDef, VehicleCustom, VehicleDef } from '../types/game';

export interface PlayerRig {
  root: THREE.Group;
  tiltGroup: THREE.Group;
  discSpinGroup: THREE.Group;
  riderGroup: THREE.Group;
  capeMesh: THREE.Mesh | null;
  haloMesh: THREE.Mesh | null;
  auraRingOuter: THREE.Mesh;
  auraRingInner: THREE.Mesh;
  auraGlowSprite: THREE.Sprite;
  shieldDome: THREE.Mesh;
  flames: THREE.Mesh[];
  flameInner: THREE.Mesh[];
  flameLights: THREE.PointLight;
  dispose: () => void;
}

/**
 * Builds any of the 50 vehicles as a rich composite multi-part 3D model
 * plus any of the 12 selectable 3D characters (Red Hood default matches the
 * attached image), glowing aura ring, shield dome, and dynamic thruster jet flames.
 */
export function buildPlayerRig(
  vehicle: VehicleDef,
  custom: VehicleCustom,
  character: CharacterDef,
  glowTexture: THREE.Texture,
  brushedSilverTex: THREE.Texture,
  isMobile = false
): PlayerRig {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  const discSpinGroup = new THREE.Group();
  root.add(tiltGroup);
  tiltGroup.add(discSpinGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const hullColor = new THREE.Color(custom.hullColor);
  const secondaryColor = new THREE.Color(vehicle.secondaryColor);
  const trimColor = new THREE.Color(vehicle.trimColor);
  const auraColor = new THREE.Color(custom.auraColor);
  const flameColor = new THREE.Color(custom.flameColor);

  // Primary mirror-silver / metallic hull material (skip costly clearcoat pass on mobile)
  const hullMat = trackMat(
    isMobile
      ? new THREE.MeshStandardMaterial({
          color: hullColor,
          map: brushedSilverTex,
          metalness: vehicle.metalness,
          roughness: Math.max(0.14, vehicle.roughness - 0.05),
        })
      : new THREE.MeshPhysicalMaterial({
          color: hullColor,
          map: brushedSilverTex,
          metalness: vehicle.metalness,
          roughness: vehicle.roughness,
          clearcoat: 1.0,
          clearcoatRoughness: 0.12,
        })
  );

  // Contrasting dark anodized frame (roughness delta >= 0.25)
  const darkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: secondaryColor,
      metalness: 0.45,
      roughness: 0.58,
    })
  );

  // Glowing accent trim
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: trimColor,
      emissive: auraColor,
      emissiveIntensity: 1.25,
      metalness: 0.2,
      roughness: 0.25,
    })
  );

  const arch = vehicle.archetype;

  const makeRim = (radius: number, tube: number, y: number) => {
    const g = trackGeo(new THREE.TorusGeometry(radius, tube, isMobile ? 9 : 14, isMobile ? 28 : 48));
    g.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(g, hullMat);
    m.position.y = y;
    m.castShadow = !isMobile;
    m.receiveShadow = !isMobile;
    return m;
  };

  if (arch === 'disc' || arch === 'saucer') {
    const pts = [
      new THREE.Vector2(0, -0.14),
      new THREE.Vector2(0.85, -0.16),
      new THREE.Vector2(1.42, -0.06),
      new THREE.Vector2(1.56, 0.03),
      new THREE.Vector2(1.46, 0.12),
      new THREE.Vector2(0.92, 0.18),
      new THREE.Vector2(0, 0.2),
    ];
    const body = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(pts, isMobile ? 28 : 44)), hullMat);
    body.castShadow = !isMobile;
    body.receiveShadow = !isMobile;
    discSpinGroup.add(body);

    const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.18, 1.22, 0.05, isMobile ? 24 : 40)), darkMat);
    deck.position.y = 0.19;
    discSpinGroup.add(deck);

    discSpinGroup.add(makeRim(1.48, 0.11, 0.04));

    if (arch === 'saucer') {
      const belly = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.55, 0.22, 24)), darkMat);
      belly.position.y = -0.22;
      discSpinGroup.add(belly);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.08, 0.45)), trimMat);
        fin.position.set(Math.sin(a) * 1.18, 0.14, Math.cos(a) * 1.18);
        fin.rotation.y = a;
        discSpinGroup.add(fin);
      }
    }
  } else if (arch === 'ring') {
    discSpinGroup.add(makeRim(1.48, 0.24, 0.04));
    discSpinGroup.add(makeRim(1.14, 0.07, 0.09));
    const centerHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.85, 0.18, 32)), darkMat);
    centerHub.position.y = 0.05;
    discSpinGroup.add(centerHub);
    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.12, 2.7)), hullMat);
      spoke.rotation.y = (i / 4) * Math.PI;
      spoke.position.y = 0.04;
      discSpinGroup.add(spoke);
    }
  } else if (arch === 'hex') {
    const hexBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.58, 1.4, 0.24, 6)), hullMat);
    hexBody.position.y = 0.04;
    hexBody.castShadow = true;
    discSpinGroup.add(hexBody);
    const innerHex = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 0.07, 6)), darkMat);
    innerHex.position.y = 0.17;
    discSpinGroup.add(innerHex);
    const glowHex = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.44, 0.055, 8, 6)), trimMat);
    glowHex.rotation.x = Math.PI / 2;
    glowHex.rotation.z = Math.PI / 6;
    glowHex.position.y = 0.15;
    discSpinGroup.add(glowHex);
  } else if (arch === 'wing') {
    const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.0, 0.2, 28)), hullMat);
    core.position.y = 0.06;
    tiltGroup.add(core);
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, -1.0);
    wingShape.lineTo(2.15, 0.72);
    wingShape.lineTo(1.75, 1.08);
    wingShape.lineTo(0, 0.52);
    wingShape.lineTo(-1.75, 1.08);
    wingShape.lineTo(-2.15, 0.72);
    wingShape.closePath();
    const wingGeo = trackGeo(
      new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.04,
        bevelSegments: 2,
      })
    );
    wingGeo.rotateX(Math.PI / 2);
    const wingMesh = new THREE.Mesh(wingGeo, hullMat);
    wingMesh.position.y = 0.08;
    wingMesh.castShadow = true;
    tiltGroup.add(wingMesh);
    const seatPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.82, 0.9, 0.06, 20)), darkMat);
    seatPad.position.y = 0.18;
    tiltGroup.add(seatPad);
  } else if (arch === 'prism') {
    const tri = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.65, 1.35, 0.24, 3)), hullMat);
    tri.position.y = 0.05;
    tri.rotation.y = Math.PI;
    discSpinGroup.add(tri);
    const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.65, 0)), trimMat);
    core.scale.set(1.2, 0.35, 1.2);
    core.position.y = 0.2;
    discSpinGroup.add(core);
    discSpinGroup.add(makeRim(1.28, 0.05, 0.08));
  } else if (arch === 'lotus') {
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.8, 0.2, 24)), darkMat);
    hub.position.y = 0.07;
    discSpinGroup.add(hub);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const petal = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55, 12, 8)), i % 2 === 0 ? hullMat : trimMat);
      petal.scale.set(0.62, 0.16, 1.45);
      petal.position.set(Math.sin(a) * 1.15, 0.06 + (i % 2) * 0.05, Math.cos(a) * 1.15);
      petal.rotation.y = a;
      petal.rotation.x = -0.18;
      discSpinGroup.add(petal);
    }
    discSpinGroup.add(makeRim(1.42, 0.05, 0.04));
  } else if (arch === 'turbine') {
    discSpinGroup.add(makeRim(1.48, 0.2, 0.05));
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.65, 0.24, 24)), darkMat);
    hub.position.y = 0.08;
    discSpinGroup.add(hub);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.05, 0.9)), hullMat);
      blade.position.set(Math.sin(a) * 0.98, 0.04, Math.cos(a) * 0.98);
      blade.rotation.y = a + 0.35;
      blade.rotation.z = 0.25;
      discSpinGroup.add(blade);
    }
  } else if (arch === 'catamaran') {
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.14, 1.7)), darkMat);
    deck.position.y = 0.08;
    tiltGroup.add(deck);
    [-1.12, 1.12].forEach((sideX) => {
      const pod = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.28, 2.2, 8, 16)), hullMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(sideX, 0.04, 0.05);
      pod.castShadow = true;
      tiltGroup.add(pod);
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 2.1)), trimMat);
      rail.position.set(sideX, 0.32, 0.0);
      tiltGroup.add(rail);
    });
  } else {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.25, 0.22, 32)), hullMat);
    base.position.y = 0.05;
    discSpinGroup.add(base);
    discSpinGroup.add(makeRim(1.56, 0.1, 0.06));
    const darkCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.05, 1.05, 0.06, 28)), darkMat);
    darkCore.position.y = 0.18;
    discSpinGroup.add(darkCore);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.56, 4)), i % 2 === 0 ? hullMat : trimMat);
      spire.position.set(Math.sin(a) * 1.48, 0.3, Math.cos(a) * 1.48);
      spire.rotation.y = a;
      spire.rotation.x = 0.38;
      discSpinGroup.add(spire);
    }
  }

  // === RIM GLOW STYLE ===
  const auraRingOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.72, custom.rimStyle === 'dual' ? 0.055 : 0.038, isMobile ? 7 : 10, isMobile ? 32 : 56)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: auraColor,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  auraRingOuter.rotation.x = Math.PI / 2;
  auraRingOuter.position.y = 0.05;
  tiltGroup.add(auraRingOuter);

  const auraRingInner = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.98, 0.025, isMobile ? 6 : 8, custom.rimStyle === 'segmented' ? 12 : isMobile ? 28 : 48)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: auraColor,
        transparent: true,
        opacity: custom.rimStyle === 'minimal' ? 0.0 : 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  auraRingInner.rotation.x = Math.PI / 2;
  auraRingInner.position.y = -0.02;
  tiltGroup.add(auraRingInner);

  const auraGlowSprite = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: glowTexture,
        color: auraColor,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  auraGlowSprite.scale.set(5.4, 2.2, 1);
  auraGlowSprite.position.set(0, -0.1, 0);
  tiltGroup.add(auraGlowSprite);

  const shieldDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.15, isMobile ? 16 : 24, isMobile ? 12 : 16)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: auraColor,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    )
  );
  shieldDome.scale.set(1.05, 0.85, 1.05);
  shieldDome.position.y = 0.9;
  tiltGroup.add(shieldDome);

  // === THRUSTER JET NOZZLES & FLAMES (ไฟพ่น) ===
  const flames: THREE.Mesh[] = [];
  const flameInner: THREE.Mesh[] = [];
  const nozzleOffsets =
    arch === 'catamaran'
      ? [-1.12, 1.12]
      : arch === 'wing'
        ? [-0.95, 0, 0.95]
        : [-0.56, 0.56];

  const flameOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: flameColor,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const flameCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  for (const ox of nozzleOffsets) {
    const nozzle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.36, 16)),
      darkMat
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(ox, 0.06, 1.32);
    tiltGroup.add(nozzle);

    const nRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.17, 0.028, 8, 20)),
      trackMat(new THREE.MeshBasicMaterial({ color: flameColor }))
    );
    nRing.position.set(ox, 0.06, 1.5);
    tiltGroup.add(nRing);

    const outerConeGeo = trackGeo(new THREE.ConeGeometry(0.24, 2.2, 14));
    outerConeGeo.translate(0, -1.1, 0);
    outerConeGeo.rotateX(-Math.PI / 2);
    const outerCone = new THREE.Mesh(outerConeGeo, flameOuterMat);
    outerCone.position.set(ox, 0.06, 1.5);
    tiltGroup.add(outerCone);
    flames.push(outerCone);

    const coreConeGeo = trackGeo(new THREE.ConeGeometry(0.11, 1.25, 10));
    coreConeGeo.translate(0, -0.625, 0);
    coreConeGeo.rotateX(-Math.PI / 2);
    const coreCone = new THREE.Mesh(coreConeGeo, flameCoreMat);
    coreCone.position.set(ox, 0.06, 1.5);
    tiltGroup.add(coreCone);
    flameInner.push(coreCone);
  }

  // Skip adding the extra dynamic PointLight on mobile GPUs to eliminate per-pixel light loop overhead
  const flameLights = new THREE.PointLight(flameColor, isMobile ? 0 : 2.8, 12, 1.6);
  flameLights.position.set(0, 0.35, 2.4);
  if (!isMobile) {
    tiltGroup.add(flameLights);
  }

  // === DYNAMIC SELECTABLE 3D CHARACTER (12 unique designs!) ===
  const riderGroup = new THREE.Group();
  riderGroup.position.set(0, 0.22, -0.05);
  tiltGroup.add(riderGroup);

  const isMetallicSuit = character.style === 'astronaut' || character.style === 'android';
  const topMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(character.topColor),
      roughness: isMetallicSuit ? 0.3 : 0.76,
      metalness: isMetallicSuit ? 0.72 : 0.08,
    })
  );
  const bottomMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(character.bottomColor),
      roughness: isMetallicSuit ? 0.4 : 0.84,
      metalness: isMetallicSuit ? 0.55 : 0.05,
    })
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(character.shoeColor),
      roughness: 0.48,
      metalness: 0.2,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(character.accentColor),
      emissive: new THREE.Color(character.accentColor),
      emissiveIntensity: character.style === 'sovereign' || character.style === 'mystic' ? 0.9 : 0.45,
      roughness: 0.28,
      metalness: 0.65,
    })
  );
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(character.faceColor),
      roughness: 0.85,
      metalness: 0.15,
    })
  );
  const visorMat = trackMat(
    isMobile
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color(character.visorColor),
          emissive: new THREE.Color(character.visorColor),
          emissiveIntensity: 0.85,
          metalness: 0.9,
          roughness: 0.1,
        })
      : new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(character.visorColor),
          emissive: new THREE.Color(character.visorColor),
          emissiveIntensity: 0.85,
          metalness: 0.9,
          roughness: 0.08,
          clearcoat: 1.0,
        })
  );

  // Pelvis / seated hips
  const hips = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.2, 0.32)), bottomMat);
  hips.position.set(0, 0.12, 0);
  hips.castShadow = true;
  riderGroup.add(hips);

  // Legs seated forward balancing on the disc
  [-0.14, 0.14].forEach((lx) => {
    const thigh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.085, 0.34, 6, 10)), bottomMat);
    thigh.rotation.x = Math.PI / 2 - 0.15;
    thigh.position.set(lx, 0.18, -0.22);
    thigh.castShadow = true;
    riderGroup.add(thigh);

    const shin = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.072, 0.34, 6, 10)), bottomMat);
    shin.position.set(lx, 0.06, -0.44);
    shin.rotation.x = 0.25;
    shin.castShadow = true;
    riderGroup.add(shin);

    const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.09, 0.24)), shoeMat);
    shoe.position.set(lx, 0.0, -0.52);
    riderGroup.add(shoe);
  });

  // Torso
  const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.22, 0.42, 8, 14)), topMat);
  torso.position.set(0, 0.56, 0.02);
  torso.rotation.x = 0.22;
  torso.scale.set(1.12, 1.0, 0.85);
  torso.castShadow = true;
  riderGroup.add(torso);

  // Chest reactor / emblem for android, astronaut, pilot, sovereign
  if (character.style !== 'hoodie') {
    const chestCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 16)),
      visorMat
    );
    chestCore.rotation.x = Math.PI / 2 + 0.22;
    chestCore.position.set(0, 0.62, -0.18);
    riderGroup.add(chestCore);
  }

  // Arms leaning forward
  [-0.27, 0.27].forEach((ax) => {
    const arm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.075, 0.38, 6, 10)), topMat);
    arm.position.set(ax, 0.48, -0.14);
    arm.rotation.x = 0.72;
    arm.rotation.z = ax < 0 ? 0.16 : -0.16;
    arm.castShadow = true;
    riderGroup.add(arm);

    if (character.style === 'astronaut' || character.style === 'sovereign' || character.style === 'android') {
      const pauldron = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.125, 10, 8)), accentMat);
      pauldron.position.set(ax * 0.96, 0.72, -0.02);
      riderGroup.add(pauldron);
    }
  });

  // Head / Helmet / Hood
  const head = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(character.hasHelmet ? 0.235 : 0.22, 16, 14)),
    character.hasHelmet ? topMat : topMat
  );
  head.scale.set(1.0, 1.1, 1.06);
  head.position.set(0, 0.98, -0.05);
  head.castShadow = true;
  riderGroup.add(head);

  if (character.hasHelmet) {
    // Sleek reflective curved visor across front of helmet
    const visor = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.185, 16, 12, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.25, Math.PI * 0.45)),
      visorMat
    );
    visor.rotation.y = Math.PI;
    visor.position.set(0, 0.97, -0.12);
    riderGroup.add(visor);
  } else {
    // Shadowed inner face + glowing aura eyes inside hood
    const face = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 12, 10)), faceMat);
    face.position.set(0, 0.96, -0.15);
    riderGroup.add(face);

    const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(character.visorColor) }));
    [-0.048, 0.048].forEach((ex) => {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.02, 6, 6)), eyeMat);
      eye.position.set(ex, 0.97, -0.28);
      riderGroup.add(eye);
    });

    // Hood drape back
    const hoodBack = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.32, 10)), topMat);
    hoodBack.rotation.x = Math.PI * 0.6;
    hoodBack.position.set(0, 0.92, 0.16);
    riderGroup.add(hoodBack);
  }

  // Wide cosmic brim hat (Frost Ronin!)
  if (character.hasBrimHat) {
    const kasa = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.56, 0.22, 20)), accentMat);
    kasa.position.set(0, 1.18, -0.04);
    riderGroup.add(kasa);
  }

  // Floating sovereign crown
  if (character.hasCrown) {
    const crownRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.18, 0.026, 8, 16)),
      accentMat
    );
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.set(0, 1.24, -0.04);
    riderGroup.add(crownRing);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.04, 0.14, 4)), accentMat);
      spike.position.set(Math.sin(a) * 0.18, 1.32, -0.04 + Math.cos(a) * 0.18);
      riderGroup.add(spike);
    }
  }

  // Astronaut/Android backpack life-support unit
  if (character.hasBackpack) {
    const pack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.42, 0.18)), accentMat);
    pack.position.set(0, 0.6, 0.25);
    pack.rotation.x = 0.22;
    riderGroup.add(pack);
  }

  // Scarf collar & fluttering tail
  if (character.hasScarf) {
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.2, 0.055, 8, 18)), accentMat);
    collar.rotation.x = Math.PI / 2 + 0.2;
    collar.position.set(0, 0.8, -0.02);
    riderGroup.add(collar);
  }

  // Flowing cosmic cape (animated in render loop!)
  let capeMesh: THREE.Mesh | null = null;
  if (character.hasCape) {
    const capeGeo = trackGeo(new THREE.PlaneGeometry(0.68, 0.92, 4, 4));
    capeGeo.translate(0, -0.46, 0);
    capeMesh = new THREE.Mesh(
      capeGeo,
      trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(character.accentColor),
          roughness: 0.65,
          metalness: 0.15,
          side: THREE.DoubleSide,
        })
      )
    );
    capeMesh.position.set(0, 0.78, 0.18);
    capeMesh.rotation.x = 0.42;
    riderGroup.add(capeMesh);
  }

  // Floating radiant halo ring behind the character's head
  let haloMesh: THREE.Mesh | null = null;
  if (character.hasHalo) {
    haloMesh = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.42, 0.028, 8, 32)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(character.visorColor),
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    haloMesh.position.set(0, 1.05, 0.22);
    riderGroup.add(haloMesh);
  }

  return {
    root,
    tiltGroup,
    discSpinGroup,
    riderGroup,
    capeMesh,
    haloMesh,
    auraRingOuter,
    auraRingInner,
    auraGlowSprite,
    shieldDome,
    flames,
    flameInner,
    flameLights,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
