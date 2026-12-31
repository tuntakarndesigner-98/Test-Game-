import { ColorPreset, RimGlowStyle, VehicleArchetype, VehicleDef } from '../types/game';

export const HULL_COLOR_PRESETS: ColorPreset[] = [
  { id: 'chrome', nameTh: 'เงินกระจก', hex: '#d8dee9' },
  { id: 'obsidian', nameTh: 'ออบซิเดียน', hex: '#262b36' },
  { id: 'crimson', nameTh: 'แดงโครม', hex: '#b91c1c' },
  { id: 'gold', nameTh: 'ทองคำขาว', hex: '#d4af37' },
  { id: 'emerald', nameTh: 'เขียวมรกต', hex: '#0f766e' },
  { id: 'sapphire', nameTh: 'น้ำเงินไพลิน', hex: '#1d4ed8' },
  { id: 'rose', nameTh: 'โรสไทเทเนียม', hex: '#be6a7a' },
  { id: 'pearl', nameTh: 'ขาวไข่มุก', hex: '#eef2f6' },
];

export const AURA_COLOR_PRESETS: ColorPreset[] = [
  { id: 'moon', nameTh: 'แสงจันทร์', hex: '#bae6fd' },
  { id: 'crimson', nameTh: 'ออร่าแดง', hex: '#ef4444' },
  { id: 'amber', nameTh: 'ทองอำพัน', hex: '#f59e0b' },
  { id: 'emerald', nameTh: 'มรกต', hex: '#10b981' },
  { id: 'indigo', nameTh: 'ครามอวกาศ', hex: '#818cf8' },
  { id: 'rose', nameTh: 'ชมพูเนบิวลา', hex: '#f472b6' },
  { id: 'white', nameTh: 'ขาวบริสุทธิ์', hex: '#f8fafc' },
  { id: 'cyan', nameTh: 'ฟ้าพลาสมา', hex: '#22d3ee' },
];

export const FLAME_COLOR_PRESETS: ColorPreset[] = [
  { id: 'plasma', nameTh: 'ฟ้าพลาสมา', hex: '#38bdf8' },
  { id: 'solar', nameTh: 'ส้มสุริยะ', hex: '#fb923c' },
  { id: 'crimson', nameTh: 'เพลิงแดง', hex: '#ef4444' },
  { id: 'violet', nameTh: 'ม่วงไซคีเดลิก', hex: '#a855f7' },
  { id: 'emerald', nameTh: 'ไอออนเขียว', hex: '#34d399' },
  { id: 'gold', nameTh: 'เปลวทอง', hex: '#fde047' },
  { id: 'rose', nameTh: 'โรสโนวา', hex: '#fb7185' },
  { id: 'white', nameTh: 'ซูเปอร์โนวา', hex: '#f8fafc' },
];

export const RIM_STYLE_PRESETS: Array<{ id: RimGlowStyle; nameTh: string }> = [
  { id: 'minimal', nameTh: 'เรียบหรู' },
  { id: 'dual', nameTh: 'วงแหวนคู่' },
  { id: 'segmented', nameTh: 'เซกเมนต์' },
  { id: 'pulse', nameTh: 'คลื่นพลังงาน' },
];

interface VehicleSeed {
  nameTh: string;
  nameEn: string;
  series: string;
  archetype: VehicleArchetype;
  primary: string;
  secondary: string;
  trim: string;
  aura: string;
  flame: string;
  rim: RimGlowStyle;
}

const VEHICLE_SEEDS: VehicleSeed[] = [
  // 1-5: Classic Silver Disc Series (matches attached image first!)
  { nameTh: 'จานเงินขอบจันทร์', nameEn: 'Silver Horizon', series: 'Lunar', archetype: 'disc', primary: '#d8dee9', secondary: '#475569', trim: '#f8fafc', aura: '#bae6fd', flame: '#38bdf8', rim: 'minimal' },
  { nameTh: 'แผ่นเงินเงาคราม', nameEn: 'Chrome Drift', series: 'Lunar', archetype: 'disc', primary: '#cbd5e1', secondary: '#1e3a8a', trim: '#e0f2fe', aura: '#60a5fa', flame: '#60a5fa', rim: 'dual' },
  { nameTh: 'จานแสงปรอท', nameEn: 'Mercury Halo', series: 'Lunar', archetype: 'disc', primary: '#e2e8f0', secondary: '#334155', trim: '#ffffff', aura: '#f8fafc', flame: '#a855f7', rim: 'pulse' },
  { nameTh: 'จานเหล็กกล้าแดง', nameEn: 'Crimson Rim', series: 'Lunar', archetype: 'disc', primary: '#c4cad4', secondary: '#991b1b', trim: '#f87171', aura: '#ef4444', flame: '#fb923c', rim: 'segmented' },
  { nameTh: 'แผ่นดาวอำพัน', nameEn: 'Amber Mirror', series: 'Lunar', archetype: 'disc', primary: '#d6d3d1', secondary: '#92400e', trim: '#fcd34d', aura: '#f59e0b', flame: '#fde047', rim: 'dual' },

  // 6-10: Saucer Series
  { nameTh: 'จานบินอัลฟา', nameEn: 'Aether Saucer', series: 'Orbital', archetype: 'saucer', primary: '#cfd8e3', secondary: '#374151', trim: '#38bdf8', aura: '#38bdf8', flame: '#22d3ee', rim: 'segmented' },
  { nameTh: 'จานบินไทเทเนียม', nameEn: 'Titan Dish', series: 'Orbital', archetype: 'saucer', primary: '#9ca3af', secondary: '#1f2937', trim: '#e5e7eb', aura: '#e2e8f0', flame: '#38bdf8', rim: 'dual' },
  { nameTh: 'จานบินเงามรกต', nameEn: 'Jade Saucer', series: 'Orbital', archetype: 'saucer', primary: '#a7c4bc', secondary: '#064e3b', trim: '#34d399', aura: '#10b981', flame: '#34d399', rim: 'pulse' },
  { nameTh: 'จานบินรุ่งอรุณ', nameEn: 'Solstice UFO', series: 'Orbital', archetype: 'saucer', primary: '#e7e5e4', secondary: '#7c2d12', trim: '#fb923c', aura: '#fb923c', flame: '#fde047', rim: 'dual' },
  { nameTh: 'จานบินไวโอเล็ต', nameEn: 'Astral Dome', series: 'Orbital', archetype: 'saucer', primary: '#c7d2fe', secondary: '#312e81', trim: '#a5b4fc', aura: '#818cf8', flame: '#a855f7', rim: 'segmented' },

  // 11-15: Ring Cruiser Series
  { nameTh: 'วงแหวนจันทร์', nameEn: 'Halo Cruiser', series: 'Halo', archetype: 'ring', primary: '#e2e8f0', secondary: '#0f172a', trim: '#bae6fd', aura: '#bae6fd', flame: '#38bdf8', rim: 'dual' },
  { nameTh: 'วงแหวนเพลิง', nameEn: 'Solar Ring', series: 'Halo', archetype: 'ring', primary: '#d4af37', secondary: '#451a03', trim: '#fde68a', aura: '#f59e0b', flame: '#fb923c', rim: 'pulse' },
  { nameTh: 'วงแหวนออบซิเดียน', nameEn: 'Eclipse Ring', series: 'Halo', archetype: 'ring', primary: '#2d333b', secondary: '#111827', trim: '#ef4444', aura: '#ef4444', flame: '#ef4444', rim: 'segmented' },
  { nameTh: 'วงแหวนคราม', nameEn: 'Azure Torus', series: 'Halo', archetype: 'ring', primary: '#cbd5e1', secondary: '#1d4ed8', trim: '#60a5fa', aura: '#38bdf8', flame: '#22d3ee', rim: 'minimal' },
  { nameTh: 'วงแหวนโรสโกลด์', nameEn: 'Rose Halo', series: 'Halo', archetype: 'ring', primary: '#e4b7b2', secondary: '#5e2c3a', trim: '#fda4af', aura: '#fb7185', flame: '#fb7185', rim: 'dual' },

  // 16-20: Hex Craft Series
  { nameTh: 'หกเหลี่ยมเหล็กเงิน', nameEn: 'Hex Vector', series: 'Prism', archetype: 'hex', primary: '#d1d5db', secondary: '#1e293b', trim: '#94a3b8', aura: '#93c5fd', flame: '#38bdf8', rim: 'segmented' },
  { nameTh: 'หกเหลี่ยมมรกต', nameEn: 'Emerald Hex', series: 'Prism', archetype: 'hex', primary: '#8aa399', secondary: '#065f46', trim: '#6ee7b7', aura: '#10b981', flame: '#34d399', rim: 'dual' },
  { nameTh: 'หกเหลี่ยมเพลิงดำ', nameEn: 'Obsidian Hex', series: 'Prism', archetype: 'hex', primary: '#27272a', secondary: '#7f1d1d', trim: '#f87171', aura: '#ef4444', flame: '#fb923c', rim: 'pulse' },
  { nameTh: 'หกเหลี่ยมทองคำ', nameEn: 'Gilded Hex', series: 'Prism', archetype: 'hex', primary: '#d6b46c', secondary: '#422006', trim: '#fef08a', aura: '#f59e0b', flame: '#fde047', rim: 'segmented' },
  { nameTh: 'หกเหลี่ยมควอนตัม', nameEn: 'Quantum Hex', series: 'Prism', archetype: 'hex', primary: '#c4b5fd', secondary: '#2e1065', trim: '#ddd6fe', aura: '#a855f7', flame: '#22d3ee', rim: 'pulse' },

  // 21-25: Wing Glider Series
  { nameTh: 'ปีกเงินทะยาน', nameEn: 'Silver Wing', series: 'Aero', archetype: 'wing', primary: '#e2e8f0', secondary: '#334155', trim: '#38bdf8', aura: '#bae6fd', flame: '#38bdf8', rim: 'minimal' },
  { nameTh: 'ปีกเหยี่ยวแดง', nameEn: 'Crimson Falcon', series: 'Aero', archetype: 'wing', primary: '#b91c1c', secondary: '#18181b', trim: '#fca5a5', aura: '#ef4444', flame: '#fb923c', rim: 'dual' },
  { nameTh: 'ปีกดาวหาง', nameEn: 'Comet Blade', series: 'Aero', archetype: 'wing', primary: '#f1f5f9', secondary: '#0c4a6e', trim: '#7dd3fc', aura: '#22d3ee', flame: '#f8fafc', rim: 'pulse' },
  { nameTh: 'ปีกสุริยัน', nameEn: 'Helios Wing', series: 'Aero', archetype: 'wing', primary: '#d4af37', secondary: '#292524', trim: '#fde047', aura: '#f59e0b', flame: '#fb923c', rim: 'segmented' },
  { nameTh: 'ปีกรัตติกาล', nameEn: 'Nighthawk Disc', series: 'Aero', archetype: 'wing', primary: '#1f2937', secondary: '#312e81', trim: '#818cf8', aura: '#818cf8', flame: '#a855f7', rim: 'dual' },

  // 26-30: Prism Shard Series
  { nameTh: 'ผลึกปริซึม', nameEn: 'Dark Side Prism', series: 'Spectrum', archetype: 'prism', primary: '#d8dee9', secondary: '#111827', trim: '#f472b6', aura: '#f472b6', flame: '#38bdf8', rim: 'pulse' },
  { nameTh: 'ผลึกไพลิน', nameEn: 'Sapphire Shard', series: 'Spectrum', archetype: 'prism', primary: '#93c5fd', secondary: '#1e3a8a', trim: '#e0f2fe', aura: '#38bdf8', flame: '#22d3ee', rim: 'dual' },
  { nameTh: 'ผลึกทับทิม', nameEn: 'Ruby Delta', series: 'Spectrum', archetype: 'prism', primary: '#fca5a5', secondary: '#7f1d1d', trim: '#fee2e2', aura: '#ef4444', flame: '#fb7185', rim: 'segmented' },
  { nameTh: 'ผลึกหยก', nameEn: 'Jade Monolith', series: 'Spectrum', archetype: 'prism', primary: '#6ee7b7', secondary: '#064e3b', trim: '#d1fae5', aura: '#10b981', flame: '#34d399', rim: 'minimal' },
  { nameTh: 'ผลึกรุ้งอวกาศ', nameEn: 'Echo Prism', series: 'Spectrum', archetype: 'prism', primary: '#e5e7eb', secondary: '#4c1d95', trim: '#fde047', aura: '#a855f7', flame: '#fde047', rim: 'pulse' },

  // 31-35: Lotus Disc Series
  { nameTh: 'ปทุมจันทรา', nameEn: 'Lunar Lotus', series: 'Zenith', archetype: 'lotus', primary: '#f1f5f9', secondary: '#3f3f46', trim: '#bae6fd', aura: '#bae6fd', flame: '#f8fafc', rim: 'pulse' },
  { nameTh: 'ปทุมทอง', nameEn: 'Golden Lotus', series: 'Zenith', archetype: 'lotus', primary: '#e6c27a', secondary: '#713f12', trim: '#fef08a', aura: '#f59e0b', flame: '#fde047', rim: 'dual' },
  { nameTh: 'ปทุมทับทิม', nameEn: 'Rose Lotus', series: 'Zenith', archetype: 'lotus', primary: '#f3c6cf', secondary: '#881337', trim: '#ffe4e6', aura: '#f472b6', flame: '#fb7185', rim: 'segmented' },
  { nameTh: 'ปทุมหยก', nameEn: 'Emerald Lotus', series: 'Zenith', archetype: 'lotus', primary: '#a7f3d0', secondary: '#065f46', trim: '#ecfdf5', aura: '#34d399', flame: '#10b981', rim: 'dual' },
  { nameTh: 'ปทุมคราม', nameEn: 'Nebula Lotus', series: 'Zenith', archetype: 'lotus', primary: '#c7d2fe', secondary: '#312e81', trim: '#e0e7ff', aura: '#818cf8', flame: '#a855f7', rim: 'pulse' },

  // 36-40: Turbine Jet Series
  { nameTh: 'เทอร์ไบน์เงิน', nameEn: 'Chrome Turbine', series: 'Vortex', archetype: 'turbine', primary: '#d1d5db', secondary: '#1f2937', trim: '#60a5fa', aura: '#38bdf8', flame: '#38bdf8', rim: 'segmented' },
  { nameTh: 'เทอร์ไบน์สุริยะ', nameEn: 'Solar Vortex', series: 'Vortex', archetype: 'turbine', primary: '#cbd5e1', secondary: '#9a3412', trim: '#fb923c', aura: '#f59e0b', flame: '#fb923c', rim: 'pulse' },
  { nameTh: 'เทอร์ไบน์พลาสมา', nameEn: 'Plasma Rotor', series: 'Vortex', archetype: 'turbine', primary: '#94a3b8', secondary: '#0e7490', trim: '#22d3ee', aura: '#22d3ee', flame: '#22d3ee', rim: 'dual' },
  { nameTh: 'เทอร์ไบน์มรณะ', nameEn: 'Void Turbine', series: 'Vortex', archetype: 'turbine', primary: '#27272a', secondary: '#581c87', trim: '#c084fc', aura: '#a855f7', flame: '#a855f7', rim: 'pulse' },
  { nameTh: 'เทอร์ไบน์แดง', nameEn: 'Mach Crimson', series: 'Vortex', archetype: 'turbine', primary: '#991b1b', secondary: '#18181b', trim: '#fca5a5', aura: '#ef4444', flame: '#ef4444', rim: 'segmented' },

  // 41-45: Twin Catamaran Series
  { nameTh: 'คาตามารันเงิน', nameEn: 'Twin Silver', series: 'Astra', archetype: 'catamaran', primary: '#e2e8f0', secondary: '#334155', trim: '#38bdf8', aura: '#bae6fd', flame: '#38bdf8', rim: 'dual' },
  { nameTh: 'คาตามารันทอง', nameEn: 'Twin Helios', series: 'Astra', archetype: 'catamaran', primary: '#d4af37', secondary: '#1c1917', trim: '#fde047', aura: '#f59e0b', flame: '#fde047', rim: 'segmented' },
  { nameTh: 'คาตามารันดำ', nameEn: 'Shadow Twin', series: 'Astra', archetype: 'catamaran', primary: '#1e2430', secondary: '#090c14', trim: '#ef4444', aura: '#ef4444', flame: '#fb923c', rim: 'pulse' },
  { nameTh: 'คาตามารันคราม', nameEn: 'Starlight Twin', series: 'Astra', archetype: 'catamaran', primary: '#93c5fd', secondary: '#1e3a8a', trim: '#e0f2fe', aura: '#60a5fa', flame: '#22d3ee', rim: 'dual' },
  { nameTh: 'คาตามารันมรกต', nameEn: 'Aurora Twin', series: 'Astra', archetype: 'catamaran', primary: '#6ee7b7', secondary: '#064e3b', trim: '#a7f3d0', aura: '#10b981', flame: '#34d399', rim: 'minimal' },

  // 46-50: Sovereign Crown Series
  { nameTh: 'มงกุฎเงินนิรันดร์', nameEn: 'Silver Sovereign', series: 'Mythos', archetype: 'crown', primary: '#f8fafc', secondary: '#1e293b', trim: '#bae6fd', aura: '#f8fafc', flame: '#38bdf8', rim: 'pulse' },
  { nameTh: 'มงกุฎทองสุริยคราส', nameEn: 'Eclipse Sovereign', series: 'Mythos', archetype: 'crown', primary: '#eab308', secondary: '#18181b', trim: '#fef08a', aura: '#f59e0b', flame: '#fb923c', rim: 'dual' },
  { nameTh: 'มงกุฎเนบิวลา', nameEn: 'Nebula Monarch', series: 'Mythos', archetype: 'crown', primary: '#a855f7', secondary: '#1e1b4b', trim: '#f0abfc', aura: '#f472b6', flame: '#a855f7', rim: 'pulse' },
  { nameTh: 'มงกุฎทับทิม', nameEn: 'Crimson Emperor', series: 'Mythos', archetype: 'crown', primary: '#dc2626', secondary: '#1c1917', trim: '#fecaca', aura: '#ef4444', flame: '#ef4444', rim: 'segmented' },
  { nameTh: 'มงกุฎดาราสุดท้าย', nameEn: 'Omega Odyssey', series: 'Mythos', archetype: 'crown', primary: '#eef2f6', secondary: '#0b152b', trim: '#fde047', aura: '#22d3ee', flame: '#f8fafc', rim: 'pulse' },
];

export const VEHICLES: VehicleDef[] = VEHICLE_SEEDS.map((s, idx) => {
  const id = idx + 1;
  const tier: VehicleDef['tier'] =
    id <= 10
      ? 'Standard'
      : id <= 20
        ? 'Advanced'
        : id <= 32
          ? 'Elite'
          : id <= 43
            ? 'Mythic'
            : 'Cosmic';
  const progress = idx / 49;
  const cost =
    id === 1
      ? 0
      : Math.round((250 + idx * idx * 24 + (tier === 'Cosmic' ? 5000 : 0)) / 50) * 50;

  return {
    id,
    nameTh: s.nameTh,
    nameEn: s.nameEn,
    series: s.series,
    tier,
    archetype: s.archetype,
    primaryColor: s.primary,
    secondaryColor: s.secondary,
    trimColor: s.trim,
    defaultAura: s.aura,
    defaultFlame: s.flame,
    defaultRimStyle: s.rim,
    metalness: s.archetype === 'lotus' ? 0.72 : 0.92,
    roughness: s.primary === '#2d333b' || s.primary === '#1e2430' ? 0.28 : 0.16,
    cost,
    baseStats: {
      speed: Math.min(98, Math.round(48 + progress * 46 + ((idx * 7) % 7))),
      handling: Math.min(98, Math.round(52 + progress * 40 + ((idx * 11) % 9))),
      boost: Math.min(98, Math.round(46 + progress * 48 + ((idx * 5) % 8))),
      shield: Math.min(98, Math.round(44 + progress * 44 + ((idx * 13) % 10))),
    },
  };
});

export function getVehicle(id: number): VehicleDef {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}
