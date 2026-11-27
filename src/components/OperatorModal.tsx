import React from 'react';
import { Award, Bot, Shield, UserCheck, X } from 'lucide-react';
import { OPERATOR_CLASSES } from '../data/classes';
import { switchOperatorClass, xpForNextLevel } from '../storage/saveSystem';
import { CampaignSaveState, CompanionType, OperatorClassId } from '../types/game';

interface OperatorModalProps {
  save: CampaignSaveState;
  onUpdateSave: (next: CampaignSaveState) => void;
  onClose: () => void;
}

const COMPANION_INFO: Record<CompanionType, { name: string; desc: string }> = {
  [CompanionType.RECON_DOG]: {
    name: 'Recon Dog (K9 Tactical Unit)',
    desc: 'Autonomously sweeps surrounding sectors every 3s, tagging hostiles (+35% incoming damage) on radar.',
  },
  [CompanionType.COMBAT_DRONE]: {
    name: 'Combat Drone (Armed Quad-UAV)',
    desc: 'Hovers beside you firing precision 5.56mm bursts at the nearest hostile within 40m.',
  },
  [CompanionType.SUPPORT_ROBOT]: {
    name: 'Tactical Support Robot',
    desc: 'Tracked field unit continuously replenishing Health and reserve ammunition during firefights.',
  },
};

export const OperatorModal: React.FC<OperatorModalProps> = ({ save, onUpdateSave, onClose }) => {
  const activeClass = OPERATOR_CLASSES[save.operatorClass];
  const nextXp = xpForNextLevel(save.level);

  return (
    <div className="fixed inset-0 z-30 bg-[#0b0e10]/90 flex items-center justify-center p-4 md:p-8 pointer-events-auto">
      <div className="w-full max-w-5xl max-h-[88vh] bg-[#13181b] border border-[#343d43] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a3136]">
          <div>
            <h2 className="text-2xl font-tactical font-bold text-[#f1f3f1]">OPERATOR SERVICE RECORD</h2>
            <p className="text-xs font-mono-hud text-[#c2b280]">
              LEVEL {save.level}/100 · XP {save.xp}/{nextXp} · {activeClass.name} ({activeClass.role})
            </p>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-2 bg-[#22282c] hover:bg-[#e06d1b] text-white hover:text-[#111517] border border-[#3a4349] text-xs font-mono-hud flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            CLOSE
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Class Switcher */}
          <div>
            <h3 className="text-sm font-tactical font-bold text-[#e06d1b] mb-3">SPECIALIZATION CLASS</h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {Object.values(OPERATOR_CLASSES).map((cls) => {
                const selected = cls.id === save.operatorClass;
                return (
                  <button
                    key={cls.id}
                    onClick={() => onUpdateSave(switchOperatorClass(save, cls.id as OperatorClassId))}
                    className={`p-3 text-left border cursor-pointer ${
                      selected
                        ? 'bg-[#212924] border-[#e06d1b] text-white'
                        : 'bg-[#171c20] border-[#2a3136] text-[#b4bcb8] hover:border-[#4b565c]'
                    }`}
                  >
                    <div className="text-[11px] font-mono-hud text-[#c2b280]">{cls.role}</div>
                    <div className="font-tactical font-bold text-base mt-0.5">{cls.name}</div>
                    <div className="text-[11px] font-mono-hud text-[#88928e] mt-1">
                      HP {cls.baseHp} · SPD {cls.moveSpeed}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Abilities & Passives */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-[#171c20] border border-[#2a3136] p-4">
              <div className="text-xs font-mono-hud text-[#c2b280] mb-2">CLASS PASSIVES</div>
              <ul className="space-y-1.5 text-sm text-[#d4dbd7]">
                {activeClass.passives.map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
            </div>

            <div className="bg-[#171c20] border border-[#2a3136] p-4">
              <div className="text-xs font-mono-hud text-[#c2b280] mb-2">TACTICAL ABILITIES</div>
              <div className="space-y-2 text-xs">
                {activeClass.abilities.map((ab) => (
                  <div key={ab.id} className="flex justify-between gap-2 border-b border-[#242b2f] pb-1.5">
                    <span className="text-white font-semibold">
                      [{ab.keyBind}] {ab.name}
                    </span>
                    <span className="text-[#8e9994] font-mono-hud">{ab.cooldown}s CD</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Level 50 Companion Selection & Level 90/100 Milestones */}
          <div className="bg-[#171c20] border border-[#2a3136] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-tactical font-bold text-[#e06d1b] flex items-center gap-2">
                <Bot className="w-4 h-4" />
                PROGRESSION MILESTONES (LEVEL 1–100)
              </h3>
              <span className="text-xs font-mono-hud text-[#9aa4a0]">
                {save.level >= 50 ? 'COMPANION UNLOCKED' : `COMPANION UNLOCKS AT LVL 50`}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              {Object.values(CompanionType).map((cType) => {
                const unlocked = save.level >= 50;
                const active = save.companion === cType;
                return (
                  <button
                    key={cType}
                    disabled={!unlocked}
                    onClick={() => onUpdateSave({ ...save, companion: cType })}
                    className={`p-3 text-left border ${
                      !unlocked
                        ? 'bg-[#121518] border-[#22282d] text-[#596266] cursor-not-allowed'
                        : active
                          ? 'bg-[#1f2923] border-[#5e8c61] text-white cursor-pointer'
                          : 'bg-[#13181b] border-[#2d353b] text-[#c7cfcb] hover:border-[#e06d1b] cursor-pointer'
                    }`}
                  >
                    <div className="text-xs font-tactical font-bold">{COMPANION_INFO[cType].name}</div>
                    <p className="text-[11px] mt-1 opacity-85">{COMPANION_INFO[cType].desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono-hud">
              <div
                className={`p-3 border flex items-center gap-3 ${
                  save.eliteOperatorUnlocked
                    ? 'bg-[#1d261f] border-[#5e8c61] text-white'
                    : 'bg-[#121619] border-[#252c30] text-[#6d7773]'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <div>
                  <div className="font-bold">LEVEL 90: ELITE OPERATOR STATUS</div>
                  <div>+40 Base Health & +40 Base Armor across all sectors</div>
                </div>
              </div>

              <div
                className={`p-3 border flex items-center gap-3 ${
                  save.commanderProtocolUnlocked
                    ? 'bg-[#2a1f18] border-[#e06d1b] text-white'
                    : 'bg-[#121619] border-[#252c30] text-[#6d7773]'
                }`}
              >
                <Award className="w-4 h-4 shrink-0" />
                <div>
                  <div className="font-bold">LEVEL 100: COMMANDER PROTOCOL</div>
                  <div>+60 Base Health & +15% Global Weapon Damage</div>
                </div>
              </div>
            </div>
          </div>

          {/* Career Combat Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            {[
              ['KILLS', save.stats.kills],
              ['HEADSHOTS', save.stats.headshots],
              ['SECTORS CLEARED', save.stats.missionsCleared],
              ['BOSSES DEFEATED', save.stats.bossesDefeated],
              ['CRATES OPENED', save.stats.cratesOpened],
              ['SHOTS FIRED', save.stats.shotsFired],
            ].map(([label, val]) => (
              <div key={String(label)} className="bg-[#171c20] border border-[#2a3136] p-3">
                <div className="text-[11px] font-mono-hud text-[#85908b]">{label}</div>
                <div className="text-lg font-mono-hud font-bold text-[#f1f3f1] mt-0.5 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#5e8c61]" />
                  {val}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
