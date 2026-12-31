import { ArrowLeft, Star } from 'lucide-react';
import { getCharUpgradeCost } from '../game/storage';
import { CharacterUpgrades, SaveData } from '../types/game';

interface UpgradesPanelProps {
  save: SaveData;
  onUpgrade: (key: keyof CharacterUpgrades) => void;
  onBack: () => void;
}

const UPGRADE_ITEMS: Array<{
  key: keyof CharacterUpgrades;
  title: string;
  desc: string;
  max: number;
  effectText: (lv: number) => string;
}> = [
  {
    key: 'auraPower',
    title: 'รัศมีออร่า',
    desc: 'ขยายวงแสงออร่ารอบจานเงินและเพิ่มตัวคูณคะแนน',
    max: 10,
    effectText: (lv) => `คะแนน +${lv * 8}%`,
  },
  {
    key: 'thrusterForce',
    title: 'พลังไฟพ่น',
    desc: 'เร่งแรงขับไอพ่นด้านหลังและความยาวเปลวไฟ',
    max: 10,
    effectText: (lv) => `ความเร็ว +${lv * 3}%`,
  },
  {
    key: 'reflexAgility',
    title: 'ความคล่องตัว',
    desc: 'หลบสิ่งกีดขวางและเอียงจานเปลี่ยนเลนได้ไวขึ้น',
    max: 10,
    effectText: (lv) => `การหลบ +${lv * 8}%`,
  },
  {
    key: 'shieldMatrix',
    title: 'เกราะป้องกัน',
    desc: 'เพิ่มจำนวนครั้งที่ชนสิ่งกีดขวางได้ต่อด่าน',
    max: 4,
    effectText: (lv) => `เกราะทั้งหมด ${1 + lv} ชั้น`,
  },
  {
    key: 'starMagnet',
    title: 'แม่เหล็กเก็บดาว',
    desc: 'ดูดเหรียญดาวบนถนนเข้าหาตัวอัตโนมัติในระยะกว้างขึ้น',
    max: 10,
    effectText: (lv) => `ระยะดูด +${lv * 18}%`,
  },
  {
    key: 'boostEfficiency',
    title: 'ฟื้นฟูบูสต์ 10 วินาที',
    desc: 'ทำให้แถบเร่งความเร็วกลับมาเต็มเร็วขึ้นหลังหมดลง',
    max: 10,
    effectText: (lv) => `ชาร์จไวขึ้น +${lv * 9}%`,
  },
];

export function UpgradesPanel({ save, onUpgrade, onBack }: UpgradesPanelProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
      <div className="pointer-events-auto pt-safe px-safe flex items-center justify-between gap-3 bg-gradient-to-b from-[#050811]/90 via-[#050811]/55 to-transparent pb-4">
        <button
          onClick={onBack}
          className="flex h-11 items-center gap-2 rounded-lg border border-white/15 bg-[#0a0f1d]/90 px-4 text-sm font-medium text-slate-100 transition hover:border-white/35 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>กลับ</span>
        </button>

        <div className="min-w-0 text-center">
          <h2 className="font-display truncate text-base font-bold text-white sm:text-xl">
            อัปเกรดตัวละคร
          </h2>
          <p className="truncate text-xs text-slate-300">
            เสริมพลังนักขับชุดฮู้ดแดง · ออร่า · ไฟพ่น · เกราะป้องกัน
          </p>
        </div>

        <div className="font-mono-num flex h-11 items-center gap-1.5 rounded-lg border border-amber-400/25 bg-[#0a0f1d]/90 px-3 text-sm font-semibold text-amber-300 shrink-0">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span>{save.stars.toLocaleString()}</span>
        </div>
      </div>

      <div className="pointer-events-auto pb-safe px-safe mx-auto w-full max-w-5xl">
        <div className="rounded-xl border border-white/15 bg-[#060a16]/92 p-3 shadow-2xl sm:p-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {UPGRADE_ITEMS.map((item) => {
              const lv = save.characterUpgrades[item.key];
              const maxed = lv >= item.max;
              const cost = getCharUpgradeCost(item.key, lv);
              const canBuy = !maxed && save.stars >= cost;
              return (
                <div
                  key={item.key}
                  className="flex flex-col justify-between rounded-lg border border-white/12 bg-[#0b1122]/88 p-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                      <span className="font-mono-num text-xs text-slate-300">
                        Lv.{lv}/{item.max}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                    <p className="font-mono-num mt-1.5 text-xs font-medium text-sky-300">
                      {item.effectText(lv)}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-red-500 transition-all"
                        style={{ width: `${(lv / item.max) * 100}%` }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => onUpgrade(item.key)}
                    disabled={!canBuy}
                    className={`mt-3 h-9 w-full rounded-md text-xs font-semibold transition ${
                      maxed
                        ? 'bg-emerald-950/60 text-emerald-300'
                        : canBuy
                          ? 'bg-white text-slate-950 hover:bg-slate-200'
                          : 'cursor-not-allowed bg-white/10 text-slate-500'
                    }`}
                  >
                    {maxed ? 'ระดับสูงสุดแล้ว' : `อัปเกรด (${cost.toLocaleString()} ★)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
