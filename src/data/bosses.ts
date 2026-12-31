import { AstronautRank, BossBotDef } from '../types/game';

/**
 * 20 completely unique chubby Boss Bots — each with distinct face, eyes,
 * headwear, outfit palette, accessory, and attack style.
 * Difficulty scales smoothly with worldId and distance loopCount.
 */
export const BOSS_BOTS: BossBotDef[] = [
  { id: 1, nameTh: 'เชฟพุงเหล็ก', titleTh: 'จอมกระทะอวกาศ', bodyColor: '#d1d5db', bellyColor: '#f8fafc', outfitColor: '#ef4444', accentColor: '#fbbf24', eyeColor: '#38bdf8', headwear: 'chef', accessory: 'apron', eyeStyle: 'round', hasMustache: true, scaleFactor: 1.0, baseHp: 320, attackPattern: 'bolts' },
  { id: 2, nameTh: 'กัปตันเคราทอง', titleTh: 'โจรสลัดพุงโต', bodyColor: '#475569', bellyColor: '#78350f', outfitColor: '#991b1b', accentColor: '#facc15', eyeColor: '#fbbf24', headwear: 'pirate', accessory: 'cape', eyeStyle: 'angry', hasMustache: true, scaleFactor: 1.04, baseHp: 420, attackPattern: 'spread' },
  { id: 3, nameTh: 'ราชันมรกต', titleTh: 'เจ้าป่าจักรกล', bodyColor: '#065f46', bellyColor: '#6ee7b7', outfitColor: '#047857', accentColor: '#fde047', eyeColor: '#a7f3d0', headwear: 'crown', accessory: 'cape', eyeStyle: 'visor', hasMustache: false, scaleFactor: 1.06, baseHp: 530, attackPattern: 'wave' },
  { id: 4, nameTh: 'ดีเจนีออนเบส', titleTh: 'เจ้าพ่อคลื่นเสียง', bodyColor: '#1e1b4b', bellyColor: '#4f46e5', outfitColor: '#ec4899', accentColor: '#22d3ee', eyeColor: '#f472b6', headwear: 'headphones', accessory: 'rings', eyeStyle: 'shades', hasMustache: false, scaleFactor: 1.02, baseHp: 640, attackPattern: 'barrage' },
  { id: 5, nameTh: 'ขุนศึกไททันแดง', titleTh: 'ซามูไรพุงใหญ่', bodyColor: '#7f1d1d', bellyColor: '#1f2937', outfitColor: '#b91c1c', accentColor: '#f59e0b', eyeColor: '#fef08a', headwear: 'kabuto', accessory: 'spikes', eyeStyle: 'angry', hasMustache: true, scaleFactor: 1.08, baseHp: 760, attackPattern: 'spread' },
  { id: 6, nameTh: 'จอมเวทดาวเหนือ', titleTh: 'ผู้เฒ่าอ้วนเวทมนตร์', bodyColor: '#1e3a8a', bellyColor: '#93c5fd', outfitColor: '#312e81', accentColor: '#fcd34d', eyeColor: '#38bdf8', headwear: 'wizard', accessory: 'cape', eyeStyle: 'round', hasMustache: true, scaleFactor: 1.05, baseHp: 880, attackPattern: 'wave' },
  { id: 7, nameTh: 'ไวกิ้งเหล็กกล้า', titleTh: 'นักรบขวานคู่', bodyColor: '#57534e', bellyColor: '#d6d3d1', outfitColor: '#7c2d12', accentColor: '#fb923c', eyeColor: '#fca5a5', headwear: 'viking', accessory: 'belt', eyeStyle: 'angry', hasMustache: true, scaleFactor: 1.12, baseHp: 1020, attackPattern: 'bolts' },
  { id: 8, nameTh: 'ดร.ไซเบอร์พุงป่อง', titleTh: 'นักวิทยาศาสตร์บ้า', bodyColor: '#f1f5f9', bellyColor: '#94a3b8', outfitColor: '#0284c7', accentColor: '#10b981', eyeColor: '#22d3ee', headwear: 'antenna', accessory: 'jetpack', eyeStyle: 'cyclops', hasMustache: false, scaleFactor: 1.0, baseHp: 1160, attackPattern: 'barrage' },
  { id: 9, nameTh: 'ฟาโรห์สุริยะ', titleTh: 'เทพพีระมิดทอง', bodyColor: '#b45309', bellyColor: '#fde68a', outfitColor: '#92400e', accentColor: '#38bdf8', eyeColor: '#fef08a', headwear: 'pharaoh', accessory: 'rings', eyeStyle: 'visor', hasMustache: false, scaleFactor: 1.09, baseHp: 1320, attackPattern: 'spread' },
  { id: 10, nameTh: 'พังค์ร็อกเกอร์พุงโต', titleTh: 'นักซิ่งอวกาศ', bodyColor: '#18181b', bellyColor: '#e4e4e7', outfitColor: '#a21caf', accentColor: '#f43f5e', eyeColor: '#4ade80', headwear: 'mohawk', accessory: 'spikes', eyeStyle: 'shades', hasMustache: false, scaleFactor: 1.03, baseHp: 1480, attackPattern: 'barrage' },
  { id: 11, nameTh: 'ท่านลอร์ดน้ำแข็ง', titleTh: 'สุภาพบุรุษเยือกแข็ง', bodyColor: '#e0f2fe', bellyColor: '#38bdf8', outfitColor: '#0f172a', accentColor: '#7dd3fc', eyeColor: '#ffffff', headwear: 'tophat', accessory: 'tie', eyeStyle: 'round', hasMustache: true, scaleFactor: 1.06, baseHp: 1650, attackPattern: 'wave' },
  { id: 12, nameTh: 'เทวดาบวมทอง', titleTh: 'ผู้พิทักษ์สวรรค์', bodyColor: '#fef3c7', bellyColor: '#f59e0b', outfitColor: '#ffffff', accentColor: '#fbbf24', eyeColor: '#60a5fa', headwear: 'halo', accessory: 'wings', eyeStyle: 'round', hasMustache: false, scaleFactor: 1.1, baseHp: 1840, attackPattern: 'spread' },
  { id: 13, nameTh: 'ผู้กองเบเรต์แดง', titleTh: 'มือปราบดารา', bodyColor: '#3f6212', bellyColor: '#bef264', outfitColor: '#14532d', accentColor: '#ef4444', eyeColor: '#fef08a', headwear: 'beret', accessory: 'belt', eyeStyle: 'angry', hasMustache: true, scaleFactor: 1.05, baseHp: 2040, attackPattern: 'bolts' },
  { id: 14, nameTh: 'ตัวตลกจักรวาล', titleTh: 'จอมป่วนกาแล็กซี', bodyColor: '#f8fafc', bellyColor: '#f43f5e', outfitColor: '#7e22ce', accentColor: '#facc15', eyeColor: '#22d3ee', headwear: 'jester', accessory: 'scarf', eyeStyle: 'round', hasMustache: false, scaleFactor: 1.04, baseHp: 2260, attackPattern: 'barrage' },
  { id: 15, nameTh: 'สุลต่านพรมดาว', titleTh: 'พ่อค้าทองหมื่นโลก', bodyColor: '#78350f', bellyColor: '#fbbf24', outfitColor: '#0f766e', accentColor: '#f472b6', eyeColor: '#fde047', headwear: 'turban', accessory: 'belt', eyeStyle: 'shades', hasMustache: true, scaleFactor: 1.12, baseHp: 2480, attackPattern: 'spread' },
  { id: 16, nameTh: 'นักบินบับเบิ้ล', titleTh: 'ยอดนักบินพุงลอย', bodyColor: '#cbd5e1', bellyColor: '#38bdf8', outfitColor: '#ea580c', accentColor: '#f8fafc', eyeColor: '#67e8f9', headwear: 'astronaut', accessory: 'jetpack', eyeStyle: 'visor', hasMustache: false, scaleFactor: 1.08, baseHp: 2720, attackPattern: 'wave' },
  { id: 17, nameTh: 'ปีศาจเขาเหล็ก', titleTh: 'ราชาหลุมดำ', bodyColor: '#3b0764', bellyColor: '#c026d3', outfitColor: '#1e1b4b', accentColor: '#ef4444', eyeColor: '#f43f5e', headwear: 'horns', accessory: 'wings', eyeStyle: 'angry', hasMustache: false, scaleFactor: 1.14, baseHp: 2980, attackPattern: 'barrage' },
  { id: 18, nameTh: 'คาวบอยกระบองเพชร', titleTh: 'นายอำเภอทะเลทราย', bodyColor: '#15803d', bellyColor: '#86efac', outfitColor: '#92400e', accentColor: '#facc15', eyeColor: '#fef08a', headwear: 'cactus', accessory: 'scarf', eyeStyle: 'cyclops', hasMustache: true, scaleFactor: 1.06, baseHp: 3250, attackPattern: 'spread' },
  { id: 19, nameTh: 'กัปตันฮิปฮอป', titleTh: 'แชมป์บาสวงโคจร', bodyColor: '#1f2937', bellyColor: '#fb923c', outfitColor: '#2563eb', accentColor: '#fde047', eyeColor: '#f472b6', headwear: 'cap', accessory: 'shield', eyeStyle: 'shades', hasMustache: false, scaleFactor: 1.07, baseHp: 3560, attackPattern: 'bolts' },
  { id: 20, nameTh: 'จักรพรรดิยูเอฟโอ', titleTh: 'เจ้าแห่งจักรวาล', bodyColor: '#e2e8f0', bellyColor: '#a855f7', outfitColor: '#09090b', accentColor: '#38bdf8', eyeColor: '#fde047', headwear: 'ufo', accessory: 'rings', eyeStyle: 'visor', hasMustache: false, scaleFactor: 1.18, baseHp: 4000, attackPattern: 'barrage' },
];

export const ASTRONAUT_RANKS: AstronautRank[] = [
  { level: 1, titleTh: 'นักเรียนนักบิน', titleEn: 'Space Cadet', tierColor: '#64748b', accentColor: '#cbd5e1', stars: 1, chevrons: 0, hasWings: false, hasCrown: false },
  { level: 2, titleTh: 'นักบินฝึกหัด', titleEn: 'Flight Trainee', tierColor: '#475569', accentColor: '#e2e8f0', stars: 1, chevrons: 1, hasWings: false, hasCrown: false },
  { level: 3, titleTh: 'พลขับอวกาศ', titleEn: 'Orbit Pilot', tierColor: '#0284c7', accentColor: '#7dd3fc', stars: 1, chevrons: 2, hasWings: false, hasCrown: false },
  { level: 4, titleTh: 'นักบินจานเงิน', titleEn: 'Silver Flyer', tierColor: '#0369a1', accentColor: '#bae6fd', stars: 2, chevrons: 1, hasWings: false, hasCrown: false },
  { level: 5, titleTh: 'นักบินอวกาศ', titleEn: 'Astronaut', tierColor: '#0d9488', accentColor: '#5eead4', stars: 2, chevrons: 2, hasWings: true, hasCrown: false },
  { level: 6, titleTh: 'นักบินชั้นเอก', titleEn: 'Senior Astronaut', tierColor: '#059669', accentColor: '#6ee7b7', stars: 2, chevrons: 3, hasWings: true, hasCrown: false },
  { level: 7, titleTh: 'จ่าอากาศดารา', titleEn: 'Star Sergeant', tierColor: '#65a30d', accentColor: '#bef264', stars: 3, chevrons: 1, hasWings: true, hasCrown: false },
  { level: 8, titleTh: 'หัวหน้าฝูงบิน', titleEn: 'Squadron Lead', tierColor: '#ca8a04', accentColor: '#fde047', stars: 3, chevrons: 2, hasWings: true, hasCrown: false },
  { level: 9, titleTh: 'ผู้บังคับหมวด', titleEn: 'Wing Commander', tierColor: '#d97706', accentColor: '#fcd34d', stars: 3, chevrons: 3, hasWings: true, hasCrown: false },
  { level: 10, titleTh: 'เรืออากาศเอก', titleEn: 'Flight Captain', tierColor: '#ea580c', accentColor: '#fdba74', stars: 4, chevrons: 1, hasWings: true, hasCrown: false },
  { level: 11, titleTh: 'รองผู้การยาน', titleEn: 'Lt. Commander', tierColor: '#dc2626', accentColor: '#fca5a5', stars: 4, chevrons: 2, hasWings: true, hasCrown: false },
  { level: 12, titleTh: 'ผู้การยานดารา', titleEn: 'Star Commander', tierColor: '#e11d48', accentColor: '#fda4af', stars: 4, chevrons: 3, hasWings: true, hasCrown: false },
  { level: 13, titleTh: 'นาวาโทอวกาศ', titleEn: 'Space Colonel', tierColor: '#c026d3', accentColor: '#f0abfc', stars: 5, chevrons: 1, hasWings: true, hasCrown: false },
  { level: 14, titleTh: 'นาวาเอกเนบิวลา', titleEn: 'Nebula Captain', tierColor: '#9333ea', accentColor: '#d8b4fe', stars: 5, chevrons: 2, hasWings: true, hasCrown: false },
  { level: 15, titleTh: 'พลอากาศดารา', titleEn: 'Star Commodore', tierColor: '#6366f1', accentColor: '#a5b4fc', stars: 5, chevrons: 3, hasWings: true, hasCrown: true },
  { level: 16, titleTh: 'รองแม่ทัพจักรวาล', titleEn: 'Rear Admiral', tierColor: '#2563eb', accentColor: '#93c5fd', stars: 5, chevrons: 3, hasWings: true, hasCrown: true },
  { level: 17, titleTh: 'แม่ทัพกาแล็กซี', titleEn: 'Galaxy Admiral', tierColor: '#0891b2', accentColor: '#67e8f9', stars: 5, chevrons: 3, hasWings: true, hasCrown: true },
  { level: 18, titleTh: 'จอมพลสุริยะ', titleEn: 'Solar Marshal', tierColor: '#f59e0b', accentColor: '#fef08a', stars: 5, chevrons: 3, hasWings: true, hasCrown: true },
  { level: 19, titleTh: 'ราชาดวงจันทร์', titleEn: 'Lunar Sovereign', tierColor: '#ec4899', accentColor: '#fbcfe8', stars: 5, chevrons: 3, hasWings: true, hasCrown: true },
  { level: 20, titleTh: 'ตำนานจักรวาล', titleEn: 'Cosmic Legend', tierColor: '#f43f5e', accentColor: '#fef08a', stars: 5, chevrons: 3, hasWings: true, hasCrown: true },
];

export function getBossForWorld(worldId: number): BossBotDef {
  return BOSS_BOTS[(Math.max(1, worldId) - 1) % BOSS_BOTS.length];
}

export function getAstronautRank(level: number): AstronautRank {
  const idx = Math.max(0, Math.min(ASTRONAUT_RANKS.length - 1, level - 1));
  return ASTRONAUT_RANKS[idx];
}

export function getBossMaxHp(boss: BossBotDef, worldId: number, loopCount: number): number {
  const distScale = 1 + (Math.max(1, loopCount) - 1) * 1.15 + Math.floor((worldId - 1) / 5) * 0.12;
  return Math.round(boss.baseHp * distScale);
}
