import React from 'react';
import { Award, Crosshair, Package, RotateCcw, Settings, ShieldAlert, UserCheck } from 'lucide-react';

interface PauseModalProps {
  areaId: number;
  areaName: string;
  onResume: () => void;
  onOpenArmory: () => void;
  onOpenOperator: () => void;
  onOpenSettings: () => void;
  onRestartArea: () => void;
  onQuitToMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  areaId,
  areaName,
  onResume,
  onOpenArmory,
  onOpenOperator,
  onOpenSettings,
  onRestartArea,
  onQuitToMenu,
}) => (
  <div className="fixed inset-0 z-25 bg-[#0b0e10]/82 flex items-center justify-center p-4 pointer-events-auto">
    <div className="w-full max-w-md bg-[#13181b] border border-[#343d43] p-6 space-y-3">
      <div className="border-b border-[#282f34] pb-3">
        <div className="text-xs font-mono-hud text-[#c2b280]">SECTOR {String(areaId).padStart(2, '0')} PAUSED</div>
        <h2 className="text-2xl font-tactical font-bold text-white">{areaName}</h2>
      </div>

      <button
        onClick={onResume}
        className="w-full py-3 bg-[#e06d1b] hover:bg-[#f07b28] text-[#111517] font-tactical font-bold tracking-wider cursor-pointer"
      >
        RESUME COMBAT
      </button>

      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={onOpenArmory}
          className="py-2.5 bg-[#1a2024] hover:bg-[#252e33] border border-[#2f383e] text-xs font-mono-hud text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Package className="w-3.5 h-3.5 text-[#c2b280]" /> ARMORY
        </button>
        <button
          onClick={onOpenOperator}
          className="py-2.5 bg-[#1a2024] hover:bg-[#252e33] border border-[#2f383e] text-xs font-mono-hud text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <UserCheck className="w-3.5 h-3.5 text-[#5e8c61]" /> OPERATOR
        </button>
        <button
          onClick={onOpenSettings}
          className="py-2.5 bg-[#1a2024] hover:bg-[#252e33] border border-[#2f383e] text-xs font-mono-hud text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5 text-[#9aa4a0]" /> SETTINGS
        </button>
      </div>

      <button
        onClick={onRestartArea}
        className="w-full py-2.5 bg-[#1a2024] hover:bg-[#252e33] border border-[#2f383e] text-xs font-mono-hud text-[#d4dbd7] flex items-center justify-center gap-2 cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" /> REDEPLOY SECTOR
      </button>

      <button
        onClick={onQuitToMenu}
        className="w-full py-2.5 bg-[#1a1616] hover:bg-[#3a201e] border border-[#442825] text-xs font-mono-hud text-[#f0c7c3] cursor-pointer"
      >
        ABORT TO COMMAND MENU
      </button>
    </div>
  </div>
);

interface MissionDebriefModalProps {
  summary: {
    areaId: number;
    areaName: string;
    xpEarned: number;
    creditsEarned: number;
    kills: number;
    headshots: number;
    cratesOpened: number;
    lootGained: string[];
    leveledUpTo: number | null;
  };
  onDeployNext: () => void;
  onOpenArmory: () => void;
  onReturnMenu: () => void;
}

export const MissionDebriefModal: React.FC<MissionDebriefModalProps> = ({
  summary,
  onDeployNext,
  onOpenArmory,
  onReturnMenu,
}) => {
  const isFinal = summary.areaId >= 100;
  return (
    <div className="fixed inset-0 z-30 bg-[#0b0e10]/90 flex items-center justify-center p-4 pointer-events-auto">
      <div className="w-full max-w-xl bg-[#13181b] border border-[#4b5320] p-6 space-y-5">
        <div className="border-b border-[#2a3136] pb-3">
          <div className="text-xs font-mono-hud text-[#5e8c61]">
            {isFinal ? 'OPERATION ZERO HOUR COMPLETE' : `SECTOR ${String(summary.areaId).padStart(2, '0')} SECURED`}
          </div>
          <h2 className="text-3xl font-tactical font-bold text-white mt-0.5">
            {isFinal ? 'CAMPAIGN VICTORY — THE LAST FRONTIER LIBERATED' : `${summary.areaName} CLEARED`}
          </h2>
        </div>

        {isFinal && (
          <p className="text-sm text-[#c8d0cc] leading-relaxed bg-[#171f1a] border border-[#3a4d3c] p-4">
            General Vance and Rogue High Command have fallen at Zero Hour. With the final command citadel neutralized,
            hostile networks across all 100 warzone territories are collapsing. Your operator record has been permanently
            inscribed in BLACKZONE command archives.
          </p>
        )}

        {summary.leveledUpTo && (
          <div className="bg-[#242014] border border-[#e06d1b] px-4 py-2.5 text-xs font-mono-hud text-[#f6d399] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#e06d1b]" />
            PROMOTION: OPERATOR LEVEL {summary.leveledUpTo} REACHED!
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-hud">
          <div className="bg-[#171c20] border border-[#2a3136] p-3">
            <span className="text-[#85908b] block">XP GAINED</span>
            <span className="text-lg font-bold text-[#5e8c61]">+{summary.xpEarned}</span>
          </div>
          <div className="bg-[#171c20] border border-[#2a3136] p-3">
            <span className="text-[#85908b] block">CREDITS</span>
            <span className="text-lg font-bold text-[#c2b280]">+{summary.creditsEarned}</span>
          </div>
          <div className="bg-[#171c20] border border-[#2a3136] p-3">
            <span className="text-[#85908b] block">HOSTILES KIA</span>
            <span className="text-lg font-bold text-white">{summary.kills}</span>
          </div>
          <div className="bg-[#171c20] border border-[#2a3136] p-3">
            <span className="text-[#85908b] block">HEADSHOTS</span>
            <span className="text-lg font-bold text-[#e06d1b]">{summary.headshots}</span>
          </div>
        </div>

        {summary.lootGained.length > 0 && (
          <div className="bg-[#171c20] border border-[#2a3136] p-3">
            <div className="text-xs font-mono-hud text-[#c2b280] mb-1.5">RECOVERED SUPPLY LOOT</div>
            <ul className="text-xs text-[#dce2df] space-y-1">
              {summary.lootGained.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          {!isFinal && (
            <button
              onClick={onDeployNext}
              className="flex-1 py-3 bg-[#e06d1b] hover:bg-[#f07b28] text-[#111517] font-tactical font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Crosshair className="w-4 h-4" />
              DEPLOY SECTOR {String(summary.areaId + 1).padStart(2, '0')}
            </button>
          )}
          <button
            onClick={onOpenArmory}
            className="px-4 py-3 bg-[#1d2428] hover:bg-[#2a3338] border border-[#323b40] text-xs font-mono-hud text-white cursor-pointer"
          >
            ARMORY
          </button>
          <button
            onClick={onReturnMenu}
            className="px-4 py-3 bg-[#171c20] hover:bg-[#22282d] border border-[#2d353b] text-xs font-mono-hud text-[#c7cfcb] cursor-pointer"
          >
            COMMAND MENU
          </button>
        </div>
      </div>
    </div>
  );
};

interface KiaModalProps {
  areaId: number;
  areaName: string;
  onRetry: () => void;
  onReturnMenu: () => void;
}

export const KiaModal: React.FC<KiaModalProps> = ({ areaId, areaName, onRetry, onReturnMenu }) => (
  <div className="fixed inset-0 z-30 bg-[#140a0a]/90 flex items-center justify-center p-4 pointer-events-auto">
    <div className="w-full max-w-md bg-[#161213] border border-[#d93829] p-6 space-y-4 text-center">
      <ShieldAlert className="w-10 h-10 text-[#d93829] mx-auto" />
      <div>
        <div className="text-xs font-mono-hud text-[#ff6b5c]">OPERATOR DOWN · SECTOR {String(areaId).padStart(2, '0')}</div>
        <h2 className="text-3xl font-tactical font-bold text-white mt-1">KILLED IN ACTION</h2>
        <p className="text-xs text-[#b8a9a7] mt-1">
          Signal lost during engagement in {areaName}. Prepare tactical loadout and redeploy.
        </p>
      </div>
      <div className="flex flex-col gap-2 pt-2">
        <button
          onClick={onRetry}
          className="w-full py-3 bg-[#d93829] hover:bg-[#ea4637] text-white font-tactical font-bold tracking-wider cursor-pointer"
        >
          REDEPLOY SECTOR {String(areaId).padStart(2, '0')}
        </button>
        <button
          onClick={onReturnMenu}
          className="w-full py-2.5 bg-[#1d1819] hover:bg-[#2b2223] border border-[#442d2b] text-xs font-mono-hud text-[#d9c8c6] cursor-pointer"
        >
          RETURN TO COMMAND MENU
        </button>
      </div>
    </div>
  </div>
);
