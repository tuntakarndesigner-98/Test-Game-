import { WeaponCategory, WeaponDef } from '../types/game';

export const WEAPON_CATEGORIES: Array<{ key: 'all' | WeaponCategory; labelTh: string }> = [
  { key: 'all', labelTh: 'ทั้งหมด' },
  { key: 'short', labelTh: 'ปืนสั้น' },
  { key: 'long', labelTh: 'ปืนยาว' },
  { key: 'flame', labelTh: 'ยิงไฟ' },
  { key: 'rapid', labelTh: 'ยิงรัว' },
  { key: 'explosive', labelTh: 'ยิงระเบิด' },
];

/**
 * 30 unique upgradeable cosmic weapons across 5 distinct combat styles:
 * - short (1..6): compact sidearms & burst blasters
 * - long (7..12): precision rifles, railguns & star lances
 * - flame (13..18): plasma torches & scorching flamethrowers
 * - rapid (19..24): high-ROF pulse repeaters & miniguns
 * - explosive (25..30): rockets, mortars & AoE supernova launchers
 */
export const WEAPONS: WeaponDef[] = [
  // === SHORT / COMPACT (1..6) ===
  { id: 1, nameTh: 'ปืนพกแสงจันทร์', nameEn: 'Lunar Pistol', category: 'short', categoryTh: 'ปืนสั้น', tier: 'Standard', bodyColor: '#cbd5e1', accentColor: '#38bdf8', projectileColor: '#7dd3fc', damage: 20, fireRate: 3.4, projectileSpeed: 88, spread: 0, pellets: 1, blastRadius: 0, range: 64, cost: 0 },
  { id: 2, nameTh: 'บลาสเตอร์เงินคู่', nameEn: 'Twin Silver Shot', category: 'short', categoryTh: 'ปืนสั้น', tier: 'Standard', bodyColor: '#e2e8f0', accentColor: '#f43f5e', projectileColor: '#fb7185', damage: 15, fireRate: 3.2, projectileSpeed: 86, spread: 0.75, pellets: 2, blastRadius: 0, range: 58, cost: 220 },
  { id: 3, nameTh: 'ช็อตกันดาวกระจาย', nameEn: 'Star Scatter', category: 'short', categoryTh: 'ปืนสั้น', tier: 'Tactical', bodyColor: '#475569', accentColor: '#f59e0b', projectileColor: '#fcd34d', damage: 13, fireRate: 2.3, projectileSpeed: 76, spread: 1.5, pellets: 3, blastRadius: 0, range: 48, cost: 420 },
  { id: 4, nameTh: 'ปืนพกพลาสมาแดง', nameEn: 'Crimson Spark', category: 'short', categoryTh: 'ปืนสั้น', tier: 'Tactical', bodyColor: '#7f1d1d', accentColor: '#ef4444', projectileColor: '#fca5a5', damage: 30, fireRate: 3.8, projectileSpeed: 94, spread: 0.2, pellets: 1, blastRadius: 0, range: 66, cost: 680 },
  { id: 5, nameTh: 'ปืนลูกซองควอนตัม', nameEn: 'Quantum Buckshot', category: 'short', categoryTh: 'ปืนสั้น', tier: 'Plasma', bodyColor: '#1e1b4b', accentColor: '#a78bfa', projectileColor: '#c4b5fd', damage: 16, fireRate: 2.6, projectileSpeed: 84, spread: 1.9, pellets: 4, blastRadius: 0, range: 54, cost: 1150 },
  { id: 6, nameTh: 'ปืนสั้นโอเมก้า', nameEn: 'Omega Sidearm', category: 'short', categoryTh: 'ปืนสั้น', tier: 'Cosmic', bodyColor: '#f8fafc', accentColor: '#fbbf24', projectileColor: '#fef08a', damage: 38, fireRate: 4.5, projectileSpeed: 105, spread: 0.65, pellets: 2, blastRadius: 0, range: 74, cost: 1850 },

  // === LONG / RAIL & SNIPER (7..12) ===
  { id: 7, nameTh: 'ไรเฟิลเลเซอร์ขาว', nameEn: 'Pulse Carbine', category: 'long', categoryTh: 'ปืนยาว', tier: 'Standard', bodyColor: '#94a3b8', accentColor: '#22d3ee', projectileColor: '#67e8f9', damage: 42, fireRate: 2.1, projectileSpeed: 128, spread: 0, pellets: 1, blastRadius: 0, range: 96, cost: 260 },
  { id: 8, nameTh: 'ปืนซุ่มยิงมรกต', nameEn: 'Emerald Marksman', category: 'long', categoryTh: 'ปืนยาว', tier: 'Tactical', bodyColor: '#064e3b', accentColor: '#34d399', projectileColor: '#6ee7b7', damage: 58, fireRate: 1.85, projectileSpeed: 140, spread: 0, pellets: 1, blastRadius: 0, range: 108, cost: 520 },
  { id: 9, nameTh: 'เรลกันสุริยะ', nameEn: 'Solar Railgun', category: 'long', categoryTh: 'ปืนยาว', tier: 'Heavy', bodyColor: '#451a03', accentColor: '#f59e0b', projectileColor: '#fde047', damage: 76, fireRate: 1.65, projectileSpeed: 155, spread: 0, pellets: 1, blastRadius: 0, range: 118, cost: 860 },
  { id: 10, nameTh: 'หอกแสงโคบอลต์', nameEn: 'Cobalt Lance', category: 'long', categoryTh: 'ปืนยาว', tier: 'Plasma', bodyColor: '#1e3a8a', accentColor: '#60a5fa', projectileColor: '#bfdbfe', damage: 94, fireRate: 1.75, projectileSpeed: 165, spread: 0, pellets: 1, blastRadius: 0, range: 126, cost: 1320 },
  { id: 11, nameTh: 'สไนเปอร์เนบิวลา', nameEn: 'Nebula Longshot', category: 'long', categoryTh: 'ปืนยาว', tier: 'Plasma', bodyColor: '#3b0764', accentColor: '#e879f9', projectileColor: '#f5d0fe', damage: 118, fireRate: 1.6, projectileSpeed: 175, spread: 0, pellets: 1, blastRadius: 0, range: 132, cost: 1950 },
  { id: 12, nameTh: 'ปืนยาวแสงเอกภพ', nameEn: 'Astral Hyper-Rail', category: 'long', categoryTh: 'ปืนยาว', tier: 'Cosmic', bodyColor: '#f1f5f9', accentColor: '#38bdf8', projectileColor: '#ffffff', damage: 148, fireRate: 1.85, projectileSpeed: 190, spread: 0, pellets: 1, blastRadius: 1.6, range: 140, cost: 2650 },

  // === FLAME / PLASMA TORCH (13..18) ===
  { id: 13, nameTh: 'ปืนพ่นไฟส้ม', nameEn: 'Ember Torch', category: 'flame', categoryTh: 'ยิงไฟ', tier: 'Standard', bodyColor: '#7c2d12', accentColor: '#fb923c', projectileColor: '#f97316', damage: 11, fireRate: 9.0, projectileSpeed: 48, spread: 0.75, pellets: 1, blastRadius: 1.4, range: 44, cost: 320 },
  { id: 14, nameTh: 'เครื่องพ่นลาวา', nameEn: 'Magma Streamer', category: 'flame', categoryTh: 'ยิงไฟ', tier: 'Tactical', bodyColor: '#450a0a', accentColor: '#ef4444', projectileColor: '#fb923c', damage: 14, fireRate: 9.5, projectileSpeed: 52, spread: 0.9, pellets: 1, blastRadius: 1.8, range: 48, cost: 610 },
  { id: 15, nameTh: 'ไฟสีน้ำเงินอวกาศ', nameEn: 'Blueflare Jet', category: 'flame', categoryTh: 'ยิงไฟ', tier: 'Heavy', bodyColor: '#0c4a6e', accentColor: '#38bdf8', projectileColor: '#7dd3fc', damage: 18, fireRate: 10.0, projectileSpeed: 56, spread: 0.8, pellets: 1, blastRadius: 2.0, range: 52, cost: 980 },
  { id: 16, nameTh: 'มังกรเพลิงมรกต', nameEn: 'Jade Dragon Flame', category: 'flame', categoryTh: 'ยิงไฟ', tier: 'Plasma', bodyColor: '#022c22', accentColor: '#10b981', projectileColor: '#34d399', damage: 22, fireRate: 10.5, projectileSpeed: 58, spread: 1.0, pellets: 1, blastRadius: 2.2, range: 56, cost: 1480 },
  { id: 17, nameTh: 'เพลิงม่วงซุปเปอร์', nameEn: 'Void Inferno', category: 'flame', categoryTh: 'ยิงไฟ', tier: 'Plasma', bodyColor: '#2e1065', accentColor: '#c084fc', projectileColor: '#e879f9', damage: 26, fireRate: 11.0, projectileSpeed: 62, spread: 1.05, pellets: 2, blastRadius: 2.4, range: 58, cost: 2100 },
  { id: 18, nameTh: 'สุริยันต์เผาจักรวาล', nameEn: 'Helios Hellfire', category: 'flame', categoryTh: 'ยิงไฟ', tier: 'Cosmic', bodyColor: '#fef3c7', accentColor: '#f59e0b', projectileColor: '#fde047', damage: 32, fireRate: 12.0, projectileSpeed: 66, spread: 1.15, pellets: 2, blastRadius: 2.8, range: 64, cost: 2850 },

  // === RAPID-FIRE / MINIGUN (19..24) ===
  { id: 19, nameTh: 'กลเบาพัลส์', nameEn: 'Pulse SMG', category: 'rapid', categoryTh: 'ยิงรัว', tier: 'Standard', bodyColor: '#334155', accentColor: '#0ea5e9', projectileColor: '#38bdf8', damage: 9, fireRate: 8.5, projectileSpeed: 98, spread: 0.45, pellets: 1, blastRadius: 0, range: 72, cost: 280 },
  { id: 20, nameTh: 'มินิกันไทเทเนียม', nameEn: 'Titan Repeater', category: 'rapid', categoryTh: 'ยิงรัว', tier: 'Tactical', bodyColor: '#64748b', accentColor: '#facc15', projectileColor: '#fde047', damage: 11, fireRate: 10.5, projectileSpeed: 104, spread: 0.65, pellets: 1, blastRadius: 0, range: 76, cost: 580 },
  { id: 21, nameTh: 'กลคู่สตรอว์เบอร์รี', nameEn: 'Twin Viper', category: 'rapid', categoryTh: 'ยิงรัว', tier: 'Heavy', bodyColor: '#881337', accentColor: '#fb7185', projectileColor: '#fda4af', damage: 10, fireRate: 10.0, projectileSpeed: 106, spread: 0.85, pellets: 2, blastRadius: 0, range: 78, cost: 1020 },
  { id: 22, nameTh: 'แกตลิงแสงไซเบอร์', nameEn: 'Cyber Gatling', category: 'rapid', categoryTh: 'ยิงรัว', tier: 'Plasma', bodyColor: '#0f172a', accentColor: '#22d3ee', projectileColor: '#a5f3fc', damage: 14, fireRate: 12.2, projectileSpeed: 114, spread: 0.72, pellets: 1, blastRadius: 0, range: 82, cost: 1580 },
  { id: 23, nameTh: 'พายุกระสุนดารา', nameEn: 'Meteor Storm', category: 'rapid', categoryTh: 'ยิงรัว', tier: 'Plasma', bodyColor: '#4c1d95', accentColor: '#f472b6', projectileColor: '#fbcfe8', damage: 13, fireRate: 11.8, projectileSpeed: 118, spread: 0.95, pellets: 2, blastRadius: 0, range: 86, cost: 2220 },
  { id: 24, nameTh: 'ไฮเปอร์แกตลิง∞', nameEn: 'Infinity Rotary', category: 'rapid', categoryTh: 'ยิงรัว', tier: 'Cosmic', bodyColor: '#e2e8f0', accentColor: '#10b981', projectileColor: '#a7f3d0', damage: 17, fireRate: 13.5, projectileSpeed: 125, spread: 0.88, pellets: 2, blastRadius: 0, range: 94, cost: 3000 },

  // === EXPLOSIVE / ROCKET & MORTAR (25..30) ===
  { id: 25, nameTh: 'บาซูก้าจันทรา', nameEn: 'Lunar Bazooka', category: 'explosive', categoryTh: 'ยิงระเบิด', tier: 'Standard', bodyColor: '#3f3f46', accentColor: '#f97316', projectileColor: '#fb923c', damage: 55, fireRate: 1.35, projectileSpeed: 62, spread: 0, pellets: 1, blastRadius: 4.0, range: 82, cost: 380 },
  { id: 26, nameTh: 'ปืนครกพลาสมา', nameEn: 'Plasma Mortar', category: 'explosive', categoryTh: 'ยิงระเบิด', tier: 'Tactical', bodyColor: '#1f2937', accentColor: '#ef4444', projectileColor: '#f87171', damage: 72, fireRate: 1.3, projectileSpeed: 66, spread: 0, pellets: 1, blastRadius: 4.8, range: 88, cost: 740 },
  { id: 27, nameTh: 'มิสไซล์คู่ทองคำ', nameEn: 'Twin Gold Missile', category: 'explosive', categoryTh: 'ยิงระเบิด', tier: 'Heavy', bodyColor: '#713f12', accentColor: '#fbbf24', projectileColor: '#fde047', damage: 54, fireRate: 1.45, projectileSpeed: 72, spread: 1.1, pellets: 2, blastRadius: 4.2, range: 92, cost: 1180 },
  { id: 28, nameTh: 'ลูกระเบิดนิวตรอน', nameEn: 'Neutron Cannon', category: 'explosive', categoryTh: 'ยิงระเบิด', tier: 'Plasma', bodyColor: '#172554', accentColor: '#3b82f6', projectileColor: '#93c5fd', damage: 112, fireRate: 1.25, projectileSpeed: 68, spread: 0, pellets: 1, blastRadius: 5.8, range: 96, cost: 1740 },
  { id: 29, nameTh: 'ปืนใหญ่หลุมดำ', nameEn: 'Gravity Bomb', category: 'explosive', categoryTh: 'ยิงระเบิด', tier: 'Plasma', bodyColor: '#1e1b4b', accentColor: '#a855f7', projectileColor: '#d8b4fe', damage: 142, fireRate: 1.22, projectileSpeed: 74, spread: 0, pellets: 1, blastRadius: 6.4, range: 102, cost: 2420 },
  { id: 30, nameTh: 'ซุปเปอร์โนวาไททัน', nameEn: 'Supernova Titan', category: 'explosive', categoryTh: 'ยิงระเบิด', tier: 'Cosmic', bodyColor: '#fef9c3', accentColor: '#ef4444', projectileColor: '#fde047', damage: 115, fireRate: 1.55, projectileSpeed: 82, spread: 1.25, pellets: 2, blastRadius: 6.8, range: 112, cost: 3400 },
];

export function getWeapon(id: number): WeaponDef {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}

export function getWeaponStatsAtLevel(w: WeaponDef, level: number) {
  const lv = Math.max(0, Math.min(10, level));
  return {
    damage: Math.round(w.damage * (1 + lv * 0.22)),
    fireRate: +(w.fireRate * (1 + lv * 0.055)).toFixed(2),
    projectileSpeed: Math.round(w.projectileSpeed * (1 + lv * 0.03)),
    blastRadius: w.blastRadius > 0 ? +(w.blastRadius * (1 + lv * 0.045)).toFixed(1) : 0,
    dps: Math.round(w.damage * (1 + lv * 0.22) * w.pellets * w.fireRate * (1 + lv * 0.055)),
  };
}

export function getWeaponUpgradeCost(currentLevel: number): number {
  return Math.round(90 + currentLevel * 75 + currentLevel * currentLevel * 30);
}
