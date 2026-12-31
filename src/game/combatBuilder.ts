import * as THREE from 'three';
import { BossBotDef, WeaponDef } from '../types/game';

/**
 * Builds a distinct 3D weapon model matching each of the 5 weapon categories
 * (short pistol/scatter, long rail rifle, flame torch, rapid minigun, explosive bazooka).
 */
export function buildWeaponMesh(weapon: WeaponDef): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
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

  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(weapon.bodyColor),
      metalness: 0.72,
      roughness: 0.28,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(weapon.accentColor),
      emissive: new THREE.Color(weapon.accentColor),
      emissiveIntensity: 0.95,
      metalness: 0.35,
      roughness: 0.22,
    })
  );
  const muzzleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(weapon.projectileColor),
    })
  );

  // Grip oriented forward toward -Z
  const grip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.19, 0.1)), bodyMat);
  grip.position.set(0, -0.09, 0.04);
  grip.rotation.x = 0.28;
  group.add(grip);

  if (weapon.category === 'short') {
    const slide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.13, 0.42)), bodyMat);
    slide.position.set(0, 0.03, -0.1);
    group.add(slide);
    const tip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 8)), muzzleMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0, 0.03, -0.34);
    group.add(tip);
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.125, 0.03, 0.26)), accentMat);
    strip.position.set(0, 0.07, -0.12);
    group.add(strip);
  } else if (weapon.category === 'long') {
    const receiver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.15, 0.56)), bodyMat);
    receiver.position.set(0, 0.03, -0.08);
    group.add(receiver);
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 0.85, 8)), bodyMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, -0.68);
    group.add(barrel);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.04, 0.72)), accentMat);
    rail.position.set(0, 0.1, -0.58);
    group.add(rail);
    const scope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8)), accentMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.16, -0.16);
    group.add(scope);
    const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), muzzleMat);
    tip.position.set(0, 0.04, -1.1);
    group.add(tip);
  } else if (weapon.category === 'flame') {
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.18, 0.5)), bodyMat);
    body.position.set(0, 0.03, -0.12);
    group.add(body);
    const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.34, 10)), accentMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, -0.12, -0.2);
    group.add(tank);
    const nozzle = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.3, 8)), bodyMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.04, -0.5);
    group.add(nozzle);
    const pilotFlame = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 8, 6)), muzzleMat);
    pilotFlame.position.set(0, 0.04, -0.66);
    group.add(pilotFlame);
  } else if (weapon.category === 'rapid') {
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 10)), accentMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, -0.06, -0.18);
    group.add(drum);
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.42)), bodyMat);
    frame.position.set(0, 0.05, -0.16);
    group.add(frame);
    const bGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 6));
    bGeo.rotateX(Math.PI / 2);
    [
      [-0.055, 0.09],
      [0.055, 0.09],
      [0, 0.0],
    ].forEach(([bx, by]) => {
      const b = new THREE.Mesh(bGeo, bodyMat);
      b.position.set(bx, by, -0.56);
      group.add(b);
    });
    const muzzle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.085, 0.025, 6, 10)), muzzleMat);
    muzzle.position.set(0, 0.055, -0.84);
    group.add(muzzle);
  } else {
    // Explosive heavy rocket/bazooka launcher
    const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.15, 1.05, 10)), bodyMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.09, -0.35);
    group.add(tube);
    const band1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.03, 6, 12)), accentMat);
    band1.position.set(0, 0.09, -0.05);
    group.add(band1);
    const band2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.17, 0.03, 6, 12)), accentMat);
    band2.position.set(0, 0.09, -0.68);
    group.add(band2);
    const warhead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 8, 6)), muzzleMat);
    warhead.position.set(0, 0.09, -0.88);
    group.add(warhead);
  }

  return {
    group,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface FatBossRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  wingGroup: THREE.Group | null;
  flashMaterials: THREE.MeshStandardMaterial[];
  dispose: () => void;
}

/**
 * Builds any of the 20 completely unique chubby Boss Bots with distinct
 * belly silhouettes, faces/eyes, headwear, outfits, and accessories.
 */
export function buildFatBossMesh(boss: BossBotDef, isMobile = false): FatBossRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const flashMaterials: THREE.MeshStandardMaterial[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackStd = (hex: string, roughness = 0.45, metalness = 0.45, emissiveHex?: string, emInt = 0) => {
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      roughness,
      metalness,
      ...(emissiveHex ? { emissive: new THREE.Color(emissiveHex), emissiveIntensity: emInt } : {}),
    });
    mats.push(m);
    flashMaterials.push(m);
    return m;
  };

  const bodyMat = trackStd(boss.bodyColor, 0.38, 0.62);
  const bellyMat = trackStd(boss.bellyColor, 0.5, 0.35);
  const outfitMat = trackStd(boss.outfitColor, 0.62, 0.25);
  const accentMat = trackStd(boss.accentColor, 0.3, 0.7, boss.accentColor, 0.45);
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(boss.eyeColor) });
  mats.push(eyeMat);
  const darkMat = trackStd('#111827', 0.6, 0.5);

  const seg = isMobile ? 12 : 16;

  // Big chubby round belly torso
  const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.15, seg, seg - 2)), bodyMat);
  torso.scale.set(1.16, 1.05, 1.08);
  torso.position.y = 3.15;
  bodyGroup.add(torso);

  // Contrasting front belly plate / core
  const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.52, seg, seg - 4)), bellyMat);
  belly.scale.set(1.02, 0.96, 0.52);
  belly.position.set(0, 2.95, 1.72);
  bodyGroup.add(belly);

  // Core reactor emblem on belly
  const bellyCore = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.1, 6, 14)), accentMat);
  bellyCore.position.set(0, 3.05, 2.48);
  bodyGroup.add(bellyCore);

  // Outfit collar / shoulders
  const shoulder = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.65, 2.15, 0.85, 10)), outfitMat);
  shoulder.position.y = 4.5;
  bodyGroup.add(shoulder);

  // Chubby legs + chunky boots
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.62, 1.05, 5, 8));
  const leftLeg = new THREE.Mesh(legGeo, outfitMat);
  leftLeg.position.set(-1.12, 1.05, 0.1);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, outfitMat);
  rightLeg.position.set(1.12, 1.05, 0.1);
  bodyGroup.add(rightLeg);

  const bootGeo = trackGeo(new THREE.BoxGeometry(1.25, 0.58, 1.7));
  const bootL = new THREE.Mesh(bootGeo, darkMat);
  bootL.position.set(0, -0.82, 0.25);
  leftLeg.add(bootL);
  const bootR = new THREE.Mesh(bootGeo, darkMat);
  bootR.position.set(0, -0.82, 0.25);
  rightLeg.add(bootR);

  // Head
  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.26, seg, seg - 4)), bodyMat);
  head.scale.set(1.12, 0.96, 1.02);
  head.position.set(0, 5.55, 0.15);
  bodyGroup.add(head);

  // Distinct Face / Eye styles
  if (boss.eyeStyle === 'visor') {
    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.68, 0.42, 0.55)), eyeMat);
    visor.position.set(0, 5.65, 1.15);
    bodyGroup.add(visor);
  } else if (boss.eyeStyle === 'shades') {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.48, 0.35)), darkMat);
    frame.position.set(0, 5.65, 1.25);
    bodyGroup.add(frame);
    [-0.45, 0.45].forEach((ex) => {
      const lens = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.3, 0.12)), eyeMat);
      lens.position.set(ex, 5.65, 1.4);
      bodyGroup.add(lens);
    });
  } else if (boss.eyeStyle === 'cyclops') {
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.1, 6, 12)), darkMat);
    ring.position.set(0, 5.65, 1.26);
    bodyGroup.add(ring);
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 10, 8)), eyeMat);
    eye.position.set(0, 5.65, 1.22);
    bodyGroup.add(eye);
  } else {
    [-0.44, 0.44].forEach((ex, i) => {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 8, 8)), eyeMat);
      eye.position.set(ex, 5.68, 1.26);
      bodyGroup.add(eye);
      if (boss.eyeStyle === 'angry') {
        const brow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.16, 0.25)), darkMat);
        brow.position.set(ex, 5.96, 1.3);
        brow.rotation.z = i === 0 ? -0.35 : 0.35;
        bodyGroup.add(brow);
      }
    });
  }

  // Mustache for distinguished chubby bosses
  if (boss.hasMustache) {
    [-0.36, 0.36].forEach((mx, i) => {
      const m = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.14, 0.56, 4, 6)), accentMat);
      m.position.set(mx, 5.18, 1.28);
      m.rotation.z = i === 0 ? 1.22 : -1.22;
      bodyGroup.add(m);
    });
  }

  // === UNIQUE HEADWEAR (20 styles!) ===
  const hw = boss.headwear;
  if (hw === 'chef') {
    const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.05, 1.05, 0.55, 12)), bellyMat);
    band.position.set(0, 6.75, 0.15);
    bodyGroup.add(band);
    const puff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.18, 10, 8)), bellyMat);
    puff.scale.set(1.08, 0.72, 1.08);
    puff.position.set(0, 7.35, 0.15);
    bodyGroup.add(puff);
  } else if (hw === 'crown') {
    const ring = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.12, 0.98, 0.65, 8)), accentMat);
    ring.position.set(0, 6.78, 0.15);
    bodyGroup.add(ring);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.72, 4)), accentMat);
      tip.position.set(Math.sin(a) * 0.95, 7.38, 0.15 + Math.cos(a) * 0.95);
      bodyGroup.add(tip);
    }
  } else if (hw === 'horns' || hw === 'viking') {
    const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.22, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), darkMat);
    cap.position.set(0, 5.78, 0.15);
    bodyGroup.add(cap);
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 1.45, 6)), accentMat);
      horn.position.set(side * 1.28, 6.6, 0.15);
      horn.rotation.z = -side * (hw === 'viking' ? 1.05 : 0.48);
      bodyGroup.add(horn);
    });
  } else if (hw === 'kabuto') {
    const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.65, 0.3, 8)), outfitMat);
    brim.position.set(0, 6.35, 0.15);
    bodyGroup.add(brim);
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.18, 10, 8)), outfitMat);
    dome.position.set(0, 6.55, 0.15);
    bodyGroup.add(dome);
    const crest = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.14, 6, 12, Math.PI)), accentMat);
    crest.rotation.z = Math.PI;
    crest.position.set(0, 7.15, 0.72);
    bodyGroup.add(crest);
  } else if (hw === 'pirate') {
    const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.9, 1.9, 0.2, 3)), darkMat);
    brim.position.set(0, 6.55, 0.2);
    brim.rotation.y = Math.PI / 6;
    bodyGroup.add(brim);
    const emblem = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 8, 6)), accentMat);
    emblem.position.set(0, 6.85, 1.0);
    bodyGroup.add(emblem);
  } else if (hw === 'wizard') {
    const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.95, 1.95, 0.18, 12)), outfitMat);
    brim.position.set(0, 6.5, 0.15);
    bodyGroup.add(brim);
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.18, 2.3, 10)), outfitMat);
    cone.position.set(0, 7.75, 0.05);
    cone.rotation.x = -0.18;
    bodyGroup.add(cone);
  } else if (hw === 'tophat') {
    const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 0.16, 12)), darkMat);
    brim.position.set(0, 6.52, 0.15);
    bodyGroup.add(brim);
    const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.02, 0.96, 1.75, 12)), darkMat);
    cyl.position.set(0, 7.4, 0.15);
    bodyGroup.add(cyl);
    const ribbon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.04, 1.04, 0.24, 12)), accentMat);
    ribbon.position.set(0, 6.72, 0.15);
    bodyGroup.add(ribbon);
  } else if (hw === 'headphones') {
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.38, 0.14, 6, 14, Math.PI)), accentMat);
    band.position.set(0, 5.95, 0.15);
    bodyGroup.add(band);
    [-1.4, 1.4].forEach((hx) => {
      const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.38, 10)), outfitMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 5.65, 0.15);
      bodyGroup.add(cup);
    });
  } else if (hw === 'mohawk') {
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 1.25, 4)), accentMat);
      fin.position.set(0, 6.85 + (i === 1 || i === 2 ? 0.22 : 0), 0.72 - i * 0.45);
      fin.rotation.x = -0.25;
      bodyGroup.add(fin);
    }
  } else if (hw === 'halo') {
    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.25, 0.14, 6, 20)), eyeMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 7.25, 0.15);
    bodyGroup.add(halo);
  } else if (hw === 'antenna') {
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.45, 6)), darkMat);
    rod.position.set(0, 7.15, 0.15);
    bodyGroup.add(rod);
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 8, 8)), eyeMat);
    bulb.position.set(0, 7.95, 0.15);
    bodyGroup.add(bulb);
  } else if (hw === 'jester') {
    [-1, 1].forEach((side) => {
      const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 1.65, 6)), side < 0 ? outfitMat : accentMat);
      tip.position.set(side * 0.9, 6.95, 0.15);
      tip.rotation.z = -side * 0.72;
      bodyGroup.add(tip);
      const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 6, 6)), eyeMat);
      bell.position.set(side * 1.48, 7.38, 0.15);
      bodyGroup.add(bell);
    });
  } else if (hw === 'pharaoh') {
    const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 1.9, 1.15)), accentMat);
    hood.position.set(0, 6.2, -0.15);
    bodyGroup.add(hood);
    const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.36, 0)), eyeMat);
    gem.position.set(0, 6.95, 0.92);
    bodyGroup.add(gem);
  } else if (hw === 'turban') {
    const wrap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.38, 12, 8)), outfitMat);
    wrap.scale.set(1.12, 0.78, 1.08);
    wrap.position.set(0, 6.72, 0.15);
    bodyGroup.add(wrap);
    const jewel = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.34, 0)), accentMat);
    jewel.position.set(0, 6.82, 1.32);
    bodyGroup.add(jewel);
  } else if (hw === 'beret' || hw === 'cap') {
    const flat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.35, 1.2, 0.42, 10)), outfitMat);
    flat.position.set(hw === 'beret' ? -0.15 : 0, 6.55, 0.15);
    flat.rotation.z = hw === 'beret' ? 0.18 : 0;
    bodyGroup.add(flat);
    if (hw === 'cap') {
      const brim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 0.14, 1.15)), accentMat);
      brim.position.set(0, 6.38, 1.05);
      bodyGroup.add(brim);
    }
  } else if (hw === 'astronaut') {
    const bubble = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.52, 12, 10)),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(boss.accentColor),
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    );
    bubble.position.set(0, 5.6, 0.15);
    bodyGroup.add(bubble);
    mats.push(bubble.material as THREE.Material);
  } else if (hw === 'cactus') {
    const hat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.95, 1.95, 0.18, 10)), outfitMat);
    hat.position.set(0, 6.5, 0.15);
    bodyGroup.add(hat);
    const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.75, 1.35, 6)), outfitMat);
    spike.position.set(0, 7.2, 0.15);
    bodyGroup.add(spike);
  } else {
    // UFO hovering saucer crown
    const saucer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.7, 1.95, 0.52, 14)), accentMat);
    saucer.position.set(0, 7.2, 0.15);
    bodyGroup.add(saucer);
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.72, 10, 8)), eyeMat);
    dome.position.set(0, 7.45, 0.15);
    bodyGroup.add(dome);
  }

  // === UNIQUE ACCESSORIES ===
  let wingGroup: THREE.Group | null = null;
  if (boss.accessory === 'apron') {
    const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 2.35, 0.25)), bellyMat);
    apron.position.set(0, 2.65, 2.28);
    bodyGroup.add(apron);
  } else if (boss.accessory === 'cape') {
    const cape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 3.85, 0.28)), outfitMat);
    cape.position.set(0, 2.7, -2.05);
    cape.rotation.x = 0.22;
    bodyGroup.add(cape);
  } else if (boss.accessory === 'jetpack') {
    [-0.9, 0.9].forEach((jx) => {
      const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.5, 2.4, 8)), accentMat);
      tank.position.set(jx, 3.3, -2.15);
      bodyGroup.add(tank);
    });
  } else if (boss.accessory === 'wings') {
    wingGroup = new THREE.Group();
    wingGroup.position.set(0, 3.9, -1.65);
    [-1, 1].forEach((side) => {
      const w = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.45, 0.22)), accentMat);
      w.position.set(side * 2.4, 0.4, 0);
      w.rotation.z = side * 0.28;
      wingGroup!.add(w);
    });
    bodyGroup.add(wingGroup);
  } else if (boss.accessory === 'belt') {
    const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.22, 0.26, 6, 16)), darkMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 2.4;
    bodyGroup.add(belt);
    const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.65, 0.38)), accentMat);
    buckle.position.set(0, 2.4, 2.42);
    bodyGroup.add(buckle);
  } else if (boss.accessory === 'rings') {
    const orbRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.15, 0.16, 6, 20)), eyeMat);
    orbRing.rotation.x = Math.PI * 0.42;
    orbRing.position.y = 3.25;
    bodyGroup.add(orbRing);
  } else if (boss.accessory === 'tie') {
    const tie = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.48, 1.8, 4)), accentMat);
    tie.rotation.x = Math.PI;
    tie.position.set(0, 3.65, 2.38);
    bodyGroup.add(tie);
  } else if (boss.accessory === 'scarf') {
    const scarf = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.52, 0.32, 6, 14)), accentMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 4.65;
    bodyGroup.add(scarf);
  } else if (boss.accessory === 'spikes') {
    [-1.9, 1.9].forEach((sx) => {
      const sp = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.42, 1.2, 5)), accentMat);
      sp.position.set(sx, 5.1, 0);
      sp.rotation.z = sx < 0 ? 0.55 : -0.55;
      bodyGroup.add(sp);
    });
  } else {
    // Shield emblem
    const sh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 0.25, 6)), accentMat);
    sh.rotation.x = Math.PI / 2;
    sh.position.set(-2.55, 3.1, 1.5);
    bodyGroup.add(sh);
  }

  // Chubby articulated arms (left has heavy claw, right has boss plasma cannon)
  const leftArm = new THREE.Group();
  leftArm.position.set(-2.55, 3.85, 0.15);
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.56, 1.35, 5, 8));
  const lMesh = new THREE.Mesh(armGeo, bodyMat);
  lMesh.position.y = -0.8;
  lMesh.rotation.z = 0.28;
  leftArm.add(lMesh);
  const lFist = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.68, 8, 8)), accentMat);
  lFist.position.set(-0.35, -1.65, 0.35);
  leftArm.add(lFist);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(2.55, 3.85, 0.15);
  const rMesh = new THREE.Mesh(armGeo, bodyMat);
  rMesh.position.y = -0.6;
  rMesh.rotation.x = 0.65;
  rightArm.add(rMesh);
  const cannon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 1.75, 10)), darkMat);
  cannon.rotation.x = Math.PI / 2;
  cannon.position.set(0.15, -1.0, 1.35);
  rightArm.add(cannon);
  const muzzle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.4, 0.09, 6, 12)), eyeMat);
  muzzle.position.set(0.15, -1.0, 2.22);
  rightArm.add(muzzle);
  bodyGroup.add(rightArm);

  root.scale.setScalar(boss.scaleFactor);

  return {
    root,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    wingGroup,
    flashMaterials,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface WingedLizardRig {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  tail: THREE.Mesh;
  hpBarFill: THREE.Mesh;
}

/**
 * Builds a flying mechanical Winged Lizard Bot blocking the road.
 * Shares cached geometries/materials across all active lizards for zero GC stutter on mobile.
 */
export function createLizardSharedAssets() {
  const bodyGeo = new THREE.CapsuleGeometry(0.55, 1.55, 5, 8);
  bodyGeo.rotateX(Math.PI / 2);
  const headGeo = new THREE.ConeGeometry(0.48, 1.05, 6);
  headGeo.rotateX(Math.PI / 2);
  const tailGeo = new THREE.ConeGeometry(0.28, 1.45, 5);
  tailGeo.rotateX(-Math.PI / 2);
  const wingGeo = new THREE.BoxGeometry(2.15, 0.1, 0.92);
  const eyeGeo = new THREE.SphereGeometry(0.13, 6, 6);
  const crestGeo = new THREE.ConeGeometry(0.14, 0.45, 4);
  const hpBgGeo = new THREE.PlaneGeometry(2.0, 0.2);
  const hpFillGeo = new THREE.PlaneGeometry(1.9, 0.13);

  const scaleMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.38,
    metalness: 0.52,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x16a34a,
    emissiveIntensity: 0.42,
    roughness: 0.42,
    metalness: 0.3,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const hpBgMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide });
  const hpFillMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });

  return {
    geos: { bodyGeo, headGeo, tailGeo, wingGeo, eyeGeo, crestGeo, hpBgGeo, hpFillGeo },
    mats: { scaleMat, wingMat, eyeMat, hpBgMat, hpFillMat },
    spawnMesh(): WingedLizardRig {
      const group = new THREE.Group();

      const body = new THREE.Mesh(bodyGeo, scaleMat);
      group.add(body);

      const head = new THREE.Mesh(headGeo, scaleMat);
      head.position.set(0, 0.14, 1.38);
      group.add(head);

      [-0.24, 0.24].forEach((ex) => {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(ex, 0.3, 1.25);
        group.add(eye);
        const horn = new THREE.Mesh(crestGeo, eyeMat);
        horn.position.set(ex, 0.52, 0.85);
        horn.rotation.x = -0.5;
        group.add(horn);
      });

      const tail = new THREE.Mesh(tailGeo, scaleMat);
      tail.position.set(0, 0.0, -1.55);
      group.add(tail);

      const wingLPivot = new THREE.Mesh(wingGeo, wingMat);
      wingLPivot.position.set(-1.35, 0.28, 0.15);
      group.add(wingLPivot);

      const wingRPivot = new THREE.Mesh(wingGeo, wingMat);
      wingRPivot.position.set(1.35, 0.28, 0.15);
      group.add(wingRPivot);

      const hpBg = new THREE.Mesh(hpBgGeo, hpBgMat);
      hpBg.position.set(0, 1.28, 0);
      group.add(hpBg);

      const hpBarFill = new THREE.Mesh(hpFillGeo, hpFillMat);
      hpBarFill.position.set(0, 1.28, 0.02);
      group.add(hpBarFill);

      return { group, wingL: wingLPivot, wingR: wingRPivot, tail, hpBarFill };
    },
    dispose() {
      Object.values(this.geos).forEach((g) => g.dispose());
      Object.values(this.mats).forEach((m) => m.dispose());
    },
  };
}

export interface DropRocketRig {
  group: THREE.Group;
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  dispose: () => void;
}

/** Heavy sci-fi drop-pod rocket that plunges from orbit and explodes open into the Boss Bot */
export function buildDropRocketMesh(accentHex: string, isMobile: boolean): DropRocketRig {
  const group = new THREE.Group();
  const seg = isMobile ? 10 : 16;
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

  const hullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.72,
      roughness: 0.28,
    })
  );
  const darkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.58,
      roughness: 0.42,
    })
  );
  const noseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#7f1d1d',
      emissiveIntensity: 0.4,
      metalness: 0.45,
      roughness: 0.35,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.15,
      metalness: 0.3,
      roughness: 0.28,
    })
  );
  const flameOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#f97316',
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const flameInnerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  // Downward-pointing warhead nose cone (y = 0 at tip so it slams flush into asphalt)
  const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.45, 2.8, seg)), noseMat);
  nose.rotation.x = Math.PI;
  nose.position.y = 1.4;
  group.add(nose);

  // Main drop-pod fuselage
  const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.38, 1.45, 4.6, seg)), hullMat);
  body.position.y = 5.1;
  group.add(body);

  // Glowing boss-colored containment rings
  [3.4, 5.2, 6.9].forEach((ry, i) => {
    const band = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.46 - i * 0.02, 0.14, 6, seg)),
      accentMat
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = ry;
    group.add(band);
  });

  // Top thruster collar
  const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.02, 1.38, 1.0, seg)), darkMat);
  collar.position.y = 7.9;
  group.add(collar);

  // 4 heavy stabilizer tail fins
  const finGeo = trackGeo(new THREE.BoxGeometry(0.24, 2.4, 1.45));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const fin = new THREE.Mesh(finGeo, darkMat);
    fin.position.set(Math.sin(a) * 1.65, 6.55, Math.cos(a) * 1.65);
    fin.rotation.y = a;
    group.add(fin);
  }

  // Roaring retro-exhaust flames shooting out the top
  const flameOuter = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.2, 6.2, seg)), flameOuterMat);
  flameOuter.position.y = 11.4;
  group.add(flameOuter);

  const flameInner = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.68, 4.2, seg)), flameInnerMat);
  flameInner.position.y = 10.3;
  group.add(flameInner);

  return {
    group,
    flameOuter,
    flameInner,
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

