import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { CampaignSaveState, GameSettings } from '../types/game';

interface SettingsModalProps {
  save: CampaignSaveState;
  onUpdateSave: (next: CampaignSaveState) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ save, onUpdateSave, onResetSave, onClose }) => {
  const s = save.settings;
  const setSetting = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onUpdateSave({
      ...save,
      settings: { ...s, [key]: value },
    });
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#0b0e10]/90 flex items-center justify-center p-4 md:p-8 pointer-events-auto">
      <div className="w-full max-w-3xl max-h-[88vh] bg-[#13181b] border border-[#343d43] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a3136]">
          <h2 className="text-2xl font-tactical font-bold text-[#f1f3f1]">TACTICAL SYSTEM SETTINGS</h2>
          <button
            onClick={onClose}
            className="px-3 py-2 bg-[#22282c] hover:bg-[#e06d1b] text-white hover:text-[#111517] border border-[#3a4349] text-xs font-mono-hud flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            CLOSE
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Audio */}
          <div className="bg-[#171c20] border border-[#2a3136] p-4 space-y-3">
            <h3 className="text-sm font-tactical font-bold text-[#e06d1b]">WEB AUDIO SYNTHESIS</h3>
            {(
              [
                ['masterVolume', 'Master Volume'],
                ['sfxVolume', 'Weapons, Explosions & Weather SFX'],
                ['musicVolume', 'Tactical Combat Music'],
                ['radioVolume', 'Military Radio Chatter'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-4 text-xs font-mono-hud">
                <span className="text-[#cfd6d2] w-60">{label}</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={s[key]}
                  onChange={(e) => setSetting(key, Number(e.target.value))}
                  className="flex-1 accent-[#e06d1b]"
                />
                <span className="w-12 text-right text-[#c2b280]">{Math.round(s[key] * 100)}%</span>
              </div>
            ))}
          </div>

          {/* Controls & Atmosphere */}
          <div className="bg-[#171c20] border border-[#2a3136] p-4 space-y-3">
            <h3 className="text-sm font-tactical font-bold text-[#e06d1b]">AIMING & ENVIRONMENT</h3>
            <div className="flex items-center justify-between gap-4 text-xs font-mono-hud">
              <span className="text-[#cfd6d2] w-60">Mouse Sensitivity</span>
              <input
                type="range"
                min={0.2}
                max={2.5}
                step={0.1}
                value={s.mouseSensitivity}
                onChange={(e) => setSetting('mouseSensitivity', Number(e.target.value))}
                className="flex-1 accent-[#e06d1b]"
              />
              <span className="w-12 text-right text-[#c2b280]">{s.mouseSensitivity.toFixed(1)}x</span>
            </div>

            <div className="flex items-center justify-between gap-4 text-xs font-mono-hud">
              <span className="text-[#cfd6d2] w-60">ADS Scope Sensitivity</span>
              <input
                type="range"
                min={0.2}
                max={2.0}
                step={0.05}
                value={s.adsSensitivity}
                onChange={(e) => setSetting('adsSensitivity', Number(e.target.value))}
                className="flex-1 accent-[#e06d1b]"
              />
              <span className="w-12 text-right text-[#c2b280]">{s.adsSensitivity.toFixed(2)}x</span>
            </div>

            <div className="flex items-center justify-between gap-4 text-xs font-mono-hud">
              <span className="text-[#cfd6d2] w-60">Day / Night Cycle Speed</span>
              <input
                type="range"
                min={0}
                max={2}
                step={0.25}
                value={s.dayNightSpeed}
                onChange={(e) => setSetting('dayNightSpeed', Number(e.target.value))}
                className="flex-1 accent-[#e06d1b]"
              />
              <span className="w-12 text-right text-[#c2b280]">{s.dayNightSpeed.toFixed(2)}x</span>
            </div>

            <div className="flex flex-wrap gap-4 pt-2 text-xs font-mono-hud">
              <label className="flex items-center gap-2 cursor-pointer text-[#d4dbd7]">
                <input
                  type="checkbox"
                  checked={s.invertY}
                  onChange={(e) => setSetting('invertY', e.target.checked)}
                  className="accent-[#e06d1b]"
                />
                Invert Y-Axis Aim
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-[#d4dbd7]">
                <input
                  type="checkbox"
                  checked={s.weatherEffects}
                  onChange={(e) => setSetting('weatherEffects', e.target.checked)}
                  className="accent-[#e06d1b]"
                />
                Rain / Snow / Thunderstorm Particles
              </label>
            </div>
          </div>

          {/* Keybinds Reference */}
          <div className="bg-[#171c20] border border-[#2a3136] p-4">
            <h3 className="text-sm font-tactical font-bold text-[#e06d1b] mb-2">COMBAT KEYBINDS</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono-hud text-[#b8c0bc]">
              <div>WASD — Move</div>
              <div>SHIFT — Sprint</div>
              <div>SPACE — Jump</div>
              <div>LMB — Fire Weapon</div>
              <div>RMB — Aim Down Sights</div>
              <div>X — Reload</div>
              <div>M — Cycle Fire Mode</div>
              <div>1 / 2 / 3 — Switch Weapon</div>
              <div>E — Open Crate / Extract</div>
              <div>G / Q / C / R(V) — Abilities</div>
              <div>4 — Apply Armor Plate</div>
              <div>F — Use Medkit</div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={onResetSave}
              className="px-4 py-2 bg-[#2b1918] hover:bg-[#d93829] text-[#f4d7d4] border border-[#5c2924] text-xs font-mono-hud flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              RESET LOCAL CAMPAIGN SAVE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
