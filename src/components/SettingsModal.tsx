import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { GraphicsQuality, SaveData } from '../types/game';

interface SettingsModalProps {
  save: SaveData;
  onUpdate: (patch: Partial<SaveData>) => void;
  onBack: () => void;
}

export function SettingsModal({ save, onUpdate, onBack }: SettingsModalProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#050811]/78 p-4">
      <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#080d1d] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-display text-lg font-bold text-white">ตั้งค่าเกมและเสียง</h2>
          <button
            onClick={onBack}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs font-medium text-slate-200 hover:border-white/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>ปิด</span>
          </button>
        </div>

        <div className="space-y-4">
          {/* Audio Mute */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white">เสียงรวมทั้งหมด</p>
              <p className="text-xs text-slate-400">ดนตรีไซไฟผสมโปรเกรสซีฟร็อก และเสียงไฟพ่น</p>
            </div>
            <button
              onClick={() => onUpdate({ muted: !save.muted })}
              className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition ${
                save.muted
                  ? 'border-red-500/40 bg-red-950/50 text-red-300'
                  : 'border-emerald-400/40 bg-emerald-950/40 text-emerald-200'
              }`}
            >
              {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span>{save.muted ? 'ปิดเสียง' : 'เปิดเสียง'}</span>
            </button>
          </div>

          {/* Music Volume */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs text-slate-300">
              <span>ระดับเสียงดนตรี (Sci-Fi × Space Rock)</span>
              <span className="font-mono-num">{Math.round(save.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={save.musicVolume}
              onChange={(e) => onUpdate({ musicVolume: parseFloat(e.target.value) })}
              className="cosmic-slider w-full"
            />
          </div>

          {/* SFX Volume */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs text-slate-300">
              <span>ระดับเสียงเอฟเฟกต์และไฟพ่น</span>
              <span className="font-mono-num">{Math.round(save.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={save.sfxVolume}
              onChange={(e) => onUpdate({ sfxVolume: parseFloat(e.target.value) })}
              className="cosmic-slider w-full"
            />
          </div>

          {/* Graphics Quality (Android Optimization!) */}
          <div>
            <p className="mb-2 text-xs font-medium text-slate-300">
              คุณภาพกราฟิก 3D (ปรับเพื่อความลื่นไหลบน Android)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'low' as GraphicsQuality, label: 'ลื่นสุด (ต่ำ)' },
                  { id: 'medium' as GraphicsQuality, label: 'สมดุล (กลาง)' },
                  { id: 'high' as GraphicsQuality, label: 'สมจริง (สูง)' },
                ]
              ).map((q) => (
                <button
                  key={q.id}
                  onClick={() => onUpdate({ graphicsQuality: q.id })}
                  className={`h-10 rounded-lg border text-xs font-semibold transition ${
                    save.graphicsQuality === q.id
                      ? 'border-white bg-white text-slate-950'
                      : 'border-white/15 bg-[#0e162c] text-slate-300 hover:border-white/40'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Touch Controls Toggle */}
          <div className="flex items-center justify-between border-t border-white/10 pt-3">
            <div>
              <p className="text-sm font-medium text-white">ปุ่มควบคุมบนหน้าจอ</p>
              <p className="text-xs text-slate-400">ปุ่มซ้าย / ขวา / กระโดด / บูสต์ สำหรับมือถือ</p>
            </div>
            <button
              onClick={() => onUpdate({ showTouchButtons: !save.showTouchButtons })}
              className={`h-9 rounded-lg border px-3 text-xs font-semibold transition ${
                save.showTouchButtons
                  ? 'border-white bg-white text-slate-950'
                  : 'border-white/20 bg-[#0e162c] text-slate-300'
              }`}
            >
              {save.showTouchButtons ? 'แสดงปุ่ม' : 'ซ่อนปุ่ม'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
