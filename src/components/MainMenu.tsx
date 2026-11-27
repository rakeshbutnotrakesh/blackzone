import React, { useState } from 'react';
import { Crosshair, Play, RotateCcw, Settings, Shield, UserCheck, Wrench } from 'lucide-react';
import { OPERATOR_CLASSES } from '../data/classes';
import { WEAPON_TEMPLATES } from '../data/weapons';
import { BIOME_LABELS, getWarzoneArea, WARZONE_AREAS } from '../data/warzoneAreas';
import { CampaignSaveState, OperatorClassId } from '../types/game';

interface MainMenuProps {
  save: CampaignSaveState;
  onStartNewCampaign: (classId: OperatorClassId) => void;
  onContinueCampaign: (areaId: number) => void;
  onOpenArmory: () => void;
  onOpenOperator: () => void;
  onOpenSettings: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  save,
  onStartNewCampaign,
  onContinueCampaign,
  onOpenArmory,
  onOpenOperator,
  onOpenSettings,
}) => {
  const [subView, setSubView] = useState<'root' | 'new_campaign' | 'sector_select'>('root');
  const [selectedClass, setSelectedClass] = useState<OperatorClassId>(save.operatorClass);
  const [selectedSector, setSelectedSector] = useState<number>(save.currentArea);

  const currentArea = getWarzoneArea(save.currentArea);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-12 pointer-events-auto bg-gradient-to-r from-[#0e1214]/92 via-[#0e1214]/70 to-[#0e1214]/35">
      {/* Top Bar Header */}
      <header className="flex items-center justify-between border-b border-[#3a4247] pb-4">
        <div>
          <p className="text-xs font-mono-hud tracking-[0.22em] text-[#c2b280]">
            TACTICAL COMMAND TERMINAL · CLIENT BUILD
          </p>
          <h1 className="text-4xl md:text-5xl font-tactical font-bold tracking-wider text-[#f1f3f1] mt-1">
            BLACKZONE<span className="text-[#e06d1b]">.exe</span>
          </h1>
          <p className="text-sm font-tactical tracking-[0.28em] text-[#9aa4a0] mt-0.5">
            THE LAST FRONTIER
          </p>
        </div>

        <div className="hidden md:flex items-center gap-6 text-xs font-mono-hud text-[#b8c0bc]">
          <div>
            <span className="text-[#7c8782]">OPERATOR</span>
            <p className="text-[#f1f3f1] font-semibold">
              LVL {save.level} · {OPERATOR_CLASSES[save.operatorClass].name}
            </p>
          </div>
          <div className="h-7 w-px bg-[#323a3f]" />
          <div>
            <span className="text-[#7c8782]">SECTOR PROGRESS</span>
            <p className="text-[#e06d1b] font-semibold">
              {save.highestUnlockedArea} / 100 UNLOCKED
            </p>
          </div>
          <div className="h-7 w-px bg-[#323a3f]" />
          <div>
            <span className="text-[#7c8782]">CREDITS</span>
            <p className="text-[#c2b280] font-semibold">{save.materials.militaryCredits} CR</p>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      {subView === 'root' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto py-6">
          <nav className="lg:col-span-5 flex flex-col gap-3 max-w-md">
            <button
              onClick={() => setSubView('new_campaign')}
              className="group flex items-center justify-between px-5 py-4 bg-[#1a2024]/95 hover:bg-[#e06d1b] text-[#f1f3f1] hover:text-[#111517] border border-[#3a4349] hover:border-[#e06d1b] transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center gap-3 font-tactical text-lg font-semibold tracking-wider whitespace-nowrap">
                <Play className="w-5 h-5" />
                NEW CAMPAIGN
              </span>
              <span className="text-xs font-mono-hud opacity-75">SELECT OPERATOR</span>
            </button>

            <button
              onClick={() => {
                if (save.hasStarted) {
                  setSubView('sector_select');
                } else {
                  onContinueCampaign(1);
                }
              }}
              className="group flex items-center justify-between px-5 py-4 bg-[#1a2024]/95 hover:bg-[#4b5320] text-[#f1f3f1] border border-[#3a4349] hover:border-[#6a7531] transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center gap-3 font-tactical text-lg font-semibold tracking-wider whitespace-nowrap">
                <Crosshair className="w-5 h-5 text-[#e06d1b] group-hover:text-white" />
                CONTINUE
              </span>
              <span className="text-xs font-mono-hud text-[#c2b280]">
                SECTOR {String(save.currentArea).padStart(2, '0')}
              </span>
            </button>

            <button
              onClick={onOpenArmory}
              className="group flex items-center justify-between px-5 py-3.5 bg-[#161b1e]/92 hover:bg-[#252d32] text-[#e4e7e4] border border-[#2f373c] transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center gap-3 font-tactical text-base font-semibold tracking-wider whitespace-nowrap">
                <Wrench className="w-4 h-4 text-[#c2b280]" />
                ARMORY
              </span>
              <span className="text-xs font-mono-hud text-[#8e9994]">
                {save.weaponInventory.length} WEAPONS
              </span>
            </button>

            <button
              onClick={onOpenOperator}
              className="group flex items-center justify-between px-5 py-3.5 bg-[#161b1e]/92 hover:bg-[#252d32] text-[#e4e7e4] border border-[#2f373c] transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center gap-3 font-tactical text-base font-semibold tracking-wider whitespace-nowrap">
                <UserCheck className="w-4 h-4 text-[#5e8c61]" />
                OPERATOR
              </span>
              <span className="text-xs font-mono-hud text-[#8e9994]">
                {OPERATOR_CLASSES[save.operatorClass].name} · LVL {save.level}
              </span>
            </button>

            <button
              onClick={onOpenSettings}
              className="group flex items-center justify-between px-5 py-3.5 bg-[#161b1e]/92 hover:bg-[#252d32] text-[#e4e7e4] border border-[#2f373c] transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center gap-3 font-tactical text-base font-semibold tracking-wider whitespace-nowrap">
                <Settings className="w-4 h-4 text-[#9aa4a0]" />
                SETTINGS
              </span>
              <span className="text-xs font-mono-hud text-[#8e9994]">AUDIO · CONTROLS</span>
            </button>
          </nav>

          {/* Right Operational Brief */}
          <div className="lg:col-span-7 max-w-xl lg:ml-auto bg-[#13181b]/90 border border-[#2e363b] p-6">
            <div className="flex items-center justify-between border-b border-[#2a3136] pb-3 mb-4">
              <span className="text-xs font-mono-hud text-[#e06d1b]">ACTIVE THEATER BRIEFING</span>
              <span className="text-xs font-mono-hud text-[#9aa4a0]">
                {BIOME_LABELS[currentArea.biome]} · {currentArea.weather.toUpperCase()}
              </span>
            </div>
            <h2 className="text-2xl font-tactical font-bold text-[#f1f3f1]">
              {String(currentArea.id).padStart(2, '0')}. {currentArea.name}
            </h2>
            <p className="text-sm text-[#bcc4c0] leading-relaxed mt-2">{currentArea.briefing}</p>

            <div className="grid grid-cols-3 gap-4 mt-5 pt-4 border-t border-[#262d31] text-xs font-mono-hud">
              <div>
                <span className="text-[#7c8782] block">HOSTILES</span>
                <span className="text-[#f1f3f1] text-sm font-semibold">
                  {currentArea.enemyCount} + {currentArea.isMilestoneBoss ? 'BOSS' : 'SQUAD'}
                </span>
              </div>
              <div>
                <span className="text-[#7c8782] block">SUPPLY CRATES</span>
                <span className="text-[#c2b280] text-sm font-semibold">{currentArea.crateCount} CACHES</span>
              </div>
              <div>
                <span className="text-[#7c8782] block">CAMPAIGN</span>
                <span className="text-[#5e8c61] text-sm font-semibold">{save.completedAreas.length}/100 CLEARED</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {subView === 'new_campaign' && (
        <div className="bg-[#12171a]/95 border border-[#323a40] p-6 my-auto max-h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-[#2b3237] pb-3 mb-5">
            <div>
              <h2 className="text-xl font-tactical font-bold text-[#f1f3f1]">SELECT MILITARY OPERATOR CLASS</h2>
              <p className="text-xs text-[#9aa4a0]">
                Starts a fresh campaign from Sector 01: Abandoned Outskirts (resets current campaign level & progress).
              </p>
            </div>
            <button
              onClick={() => setSubView('root')}
              className="px-3 py-1.5 text-xs font-mono-hud bg-[#22282c] hover:bg-[#31393f] text-[#e4e7e4] border border-[#3d464d] cursor-pointer"
            >
              BACK
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-5">
            {Object.values(OPERATOR_CLASSES).map((cls) => {
              const active = selectedClass === cls.id;
              return (
                <button
                  key={cls.id}
                  onClick={() => setSelectedClass(cls.id)}
                  className={`p-3.5 text-left border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#212924] border-[#e06d1b] text-white'
                      : 'bg-[#171c1f] border-[#2c3338] text-[#b4bcb8] hover:border-[#556066]'
                  }`}
                >
                  <div className="text-xs font-mono-hud text-[#c2b280]">{cls.role}</div>
                  <div className="font-tactical text-lg font-bold mt-0.5">{cls.name}</div>
                  <div className="text-xs font-mono-hud text-[#88928e] mt-2">
                    HP {cls.baseHp} · ARM {cls.baseArmor}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Class Dossier */}
          {(() => {
            const cls = OPERATOR_CLASSES[selectedClass];
            return (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 bg-[#171c20] border border-[#2a3136] p-5">
                <div>
                  <h3 className="text-sm font-tactical font-bold text-[#e06d1b] mb-2">PRIMARY WEAPONS & PASSIVES</h3>
                  <p className="text-xs text-[#c5ccc8] mb-3">{cls.summary}</p>
                  <div className="text-xs font-mono-hud text-[#c2b280] mb-2">
                    ARSENAL: {cls.primaryWeaponIds.map((id) => WEAPON_TEMPLATES[id]?.name).join(' · ')}
                  </div>
                  <ul className="space-y-1 text-xs text-[#9cb09e]">
                    {cls.passives.map((p) => (
                      <li key={p}>• {p}</li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-2">
                  <h3 className="text-sm font-tactical font-bold text-[#e06d1b] mb-2">TACTICAL ABILITIES</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {cls.abilities.map((ab) => (
                      <div key={ab.id} className="bg-[#121619] border border-[#282f34] p-3">
                        <div className="flex items-center justify-between text-xs font-mono-hud">
                          <span className="text-[#f1f3f1] font-semibold">
                            [{ab.keyBind}] {ab.name}
                          </span>
                          <span className="text-[#8e9994]">{ab.cooldown}s CD</span>
                        </div>
                        <p className="text-xs text-[#9aa4a0] mt-1">{ab.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="flex justify-end mt-5">
            <button
              onClick={() => onStartNewCampaign(selectedClass)}
              className="flex items-center gap-2 px-6 py-3 bg-[#e06d1b] hover:bg-[#f07b28] text-[#111517] font-tactical font-bold tracking-wider cursor-pointer"
            >
              <Shield className="w-4 h-4" />
              DEPLOY AS {OPERATOR_CLASSES[selectedClass].name} — SECTOR 01
            </button>
          </div>
        </div>
      )}

      {subView === 'sector_select' && (
        <div className="bg-[#12171a]/95 border border-[#323a40] p-6 my-auto max-h-[75vh] flex flex-col">
          <div className="flex items-center justify-between border-b border-[#2b3237] pb-3 mb-4">
            <div>
              <h2 className="text-xl font-tactical font-bold text-[#f1f3f1]">WARZONE DEPLOYMENT MAP (SECTORS 1–100)</h2>
              <p className="text-xs text-[#9aa4a0]">
                Deploy immediately to Sector {save.currentArea} or replay any unlocked territory.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onContinueCampaign(selectedSector)}
                className="px-4 py-2 text-xs font-tactical font-bold bg-[#e06d1b] hover:bg-[#f07b28] text-[#111517] cursor-pointer"
              >
                DEPLOY SECTOR {String(selectedSector).padStart(2, '0')}
              </button>
              <button
                onClick={() => setSubView('root')}
                className="px-3 py-2 text-xs font-mono-hud bg-[#22282c] hover:bg-[#31393f] text-[#e4e7e4] border border-[#3d464d] cursor-pointer"
              >
                BACK
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 overflow-y-auto pr-1 max-h-64">
            {WARZONE_AREAS.map((area) => {
              const unlocked = area.id <= save.highestUnlockedArea;
              const cleared = save.completedAreas.includes(area.id);
              const active = selectedSector === area.id;
              return (
                <button
                  key={area.id}
                  disabled={!unlocked}
                  onClick={() => setSelectedSector(area.id)}
                  className={`p-2 text-left border text-xs font-mono-hud transition-colors ${
                    !unlocked
                      ? 'bg-[#101315] border-[#20262a] text-[#495256] cursor-not-allowed'
                      : active
                        ? 'bg-[#e06d1b] border-[#e06d1b] text-[#111517] font-bold cursor-pointer'
                        : cleared
                          ? 'bg-[#1e2720] border-[#4b5320] text-[#b7ccb9] hover:border-[#768736] cursor-pointer'
                          : 'bg-[#1a2024] border-[#353f46] text-[#e4e7e4] hover:border-[#e06d1b] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>{String(area.id).padStart(2, '0')}</span>
                    {area.isMilestoneBoss && <span title="Commander Boss">★</span>}
                  </div>
                </button>
              );
            })}
          </div>

          {(() => {
            const info = getWarzoneArea(selectedSector);
            return (
              <div className="mt-4 pt-4 border-t border-[#2b3237] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-mono-hud text-[#c2b280]">
                    {info.subtitle} · {info.faction.replace('_', ' ').toUpperCase()}
                  </div>
                  <div className="text-lg font-tactical font-bold text-white">{info.name}</div>
                  <p className="text-xs text-[#9aa4a0] max-w-2xl">{info.briefing}</p>
                </div>
                <button
                  onClick={() => onContinueCampaign(selectedSector)}
                  className="shrink-0 px-5 py-3 bg-[#4b5320] hover:bg-[#5f692a] text-white font-tactical font-bold tracking-wider cursor-pointer"
                >
                  INSERT INTO SECTOR {String(selectedSector).padStart(2, '0')}
                </button>
              </div>
            );
          })()}
        </div>
      )}

      {/* Footer Keybinds Bar */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[#2a3136] pt-3 text-xs font-mono-hud text-[#828c88]">
        <div className="flex flex-wrap items-center gap-4">
          <span>WASD MOVE</span>
          <span>·</span>
          <span>SHIFT SPRINT</span>
          <span>·</span>
          <span>LMB FIRE / RMB ADS</span>
          <span>·</span>
          <span>X RELOAD</span>
          <span>·</span>
          <span>1-3 WEAPONS</span>
          <span>·</span>
          <span>G Q C R/V ABILITIES</span>
          <span>·</span>
          <span>E INTERACT</span>
        </div>
        <span className="flex items-center gap-1.5 text-[#c2b280]">
          <RotateCcw className="w-3.5 h-3.5" />
          100% PROCEDURAL LOCAL CAMPAIGN
        </span>
      </footer>
    </div>
  );
};
