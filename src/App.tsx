import { useCallback, useEffect, useRef, useState } from 'react';
import { militaryAudio } from './audio/militaryAudio';
import { ArmoryModal } from './components/ArmoryModal';
import { KiaModal, MissionDebriefModal, PauseModal } from './components/CampaignModals';
import { GameHUD } from './components/GameHUD';
import { MainMenu } from './components/MainMenu';
import { OperatorModal } from './components/OperatorModal';
import { SettingsModal } from './components/SettingsModal';
import { getWarzoneArea } from './data/warzoneAreas';
import { WarzoneEngine } from './engine/warzoneEngine';
import {
  applyXpAndLevelUps,
  createDefaultSave,
  loadCampaignSave,
  saveCampaignState,
} from './storage/saveSystem';
import { CampaignSaveState, HudSnapshot, OperatorClassId } from './types/game';

type ScreenMode = 'menu' | 'combat' | 'paused';
type ActiveModal = 'none' | 'armory' | 'operator' | 'settings';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WarzoneEngine | null>(null);

  const [save, setSave] = useState<CampaignSaveState>(() => loadCampaignSave());
  const saveRef = useRef<CampaignSaveState>(save);

  const [screenMode, setScreenMode] = useState<ScreenMode>('menu');
  const screenModeRef = useRef<ScreenMode>('menu');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [debrief, setDebrief] = useState<{
    areaId: number;
    areaName: string;
    xpEarned: number;
    creditsEarned: number;
    kills: number;
    headshots: number;
    cratesOpened: number;
    lootGained: string[];
    leveledUpTo: number | null;
  } | null>(null);
  const [isKia, setIsKia] = useState(false);

  const commitSave = useCallback((next: CampaignSaveState) => {
    saveRef.current = next;
    setSave(next);
    saveCampaignState(next);
    engineRef.current?.syncSave(next);
  }, []);

  useEffect(() => {
    screenModeRef.current = screenMode;
  }, [screenMode]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new WarzoneEngine(mount, saveRef.current, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onCrateLooted: (loot) => {
        const cur = saveRef.current;
        const next: CampaignSaveState = {
          ...cur,
          weaponInventory: loot.weapon ? [loot.weapon, ...cur.weaponInventory] : cur.weaponInventory,
          unlockedAttachments:
            loot.attachmentId && !cur.unlockedAttachments.includes(loot.attachmentId)
              ? [...cur.unlockedAttachments, loot.attachmentId]
              : cur.unlockedAttachments,
          armorPlates: cur.armorPlates + loot.armorPlates,
          medkits: cur.medkits + loot.medkits,
          materials: {
            weaponParts: cur.materials.weaponParts + loot.weaponParts,
            ballisticAlloys: cur.materials.ballisticAlloys + loot.ballisticAlloys,
            tacticalElectronics: cur.materials.tacticalElectronics + loot.tacticalElectronics,
            militaryCredits: cur.materials.militaryCredits + loot.credits,
          },
          stats: {
            ...cur.stats,
            cratesOpened: cur.stats.cratesOpened + 1,
          },
        };
        commitSave(next);
      },
      onMissionComplete: (summary) => {
        const cur = saveRef.current;
        const { updated, leveledUpTo } = applyXpAndLevelUps(cur, summary.xpEarned);
        const completed = updated.completedAreas.includes(summary.areaId)
          ? updated.completedAreas
          : [...updated.completedAreas, summary.areaId];
        const nextUnlocked = Math.min(100, Math.max(updated.highestUnlockedArea, summary.areaId + 1));

        const next: CampaignSaveState = {
          ...updated,
          completedAreas: completed,
          highestUnlockedArea: nextUnlocked,
          currentArea: Math.min(100, summary.areaId + 1),
          materials: {
            ...updated.materials,
            militaryCredits: updated.materials.militaryCredits + summary.creditsEarned,
            weaponParts: updated.materials.weaponParts + 4,
            ballisticAlloys: updated.materials.ballisticAlloys + 2,
          },
          stats: {
            ...updated.stats,
            kills: updated.stats.kills + summary.kills,
            headshots: updated.stats.headshots + summary.headshots,
            missionsCleared: updated.stats.missionsCleared + 1,
            bossesDefeated: updated.stats.bossesDefeated + (summary.bossDefeated ? 1 : 0),
            shotsFired: updated.stats.shotsFired + summary.shotsFired,
          },
        };
        commitSave(next);

        const area = getWarzoneArea(summary.areaId);
        setDebrief({
          areaId: summary.areaId,
          areaName: area.name,
          xpEarned: summary.xpEarned,
          creditsEarned: summary.creditsEarned,
          kills: summary.kills,
          headshots: summary.headshots,
          cratesOpened: summary.cratesOpened,
          lootGained: summary.lootGained,
          leveledUpTo,
        });
      },
      onPlayerKia: () => {
        setIsKia(true);
      },
      onRequestPause: () => {
        if (screenModeRef.current === 'combat') {
          setScreenMode('paused');
          engineRef.current?.setMode('paused');
        }
      },
    });

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [commitSave]);

  const deployArea = (areaId: number, overrideSave?: CampaignSaveState) => {
    militaryAudio.init();
    const base = overrideSave ?? saveRef.current;
    const next: CampaignSaveState = {
      ...base,
      hasStarted: true,
      currentArea: areaId,
    };
    commitSave(next);
    setDebrief(null);
    setIsKia(false);
    setActiveModal('none');
    setScreenMode('combat');
    engineRef.current?.loadArea(areaId, 'combat');
  };

  const handleStartNewCampaign = (classId: OperatorClassId) => {
    const fresh = createDefaultSave(classId);
    fresh.settings = save.settings;
    fresh.hasStarted = true;
    deployArea(1, fresh);
  };

  const handleOpenModalFromGame = (modal: ActiveModal) => {
    if (screenMode === 'combat') {
      setScreenMode('paused');
      engineRef.current?.setMode('paused');
    }
    setActiveModal(modal);
  };

  const handleCloseModal = () => {
    setActiveModal('none');
  };

  const handleResumeCombat = () => {
    setActiveModal('none');
    setScreenMode('combat');
    engineRef.current?.setMode('combat');
  };

  const handleQuitToMenu = () => {
    setActiveModal('none');
    setDebrief(null);
    setIsKia(false);
    setScreenMode('menu');
    militaryAudio.stopAmbience();
    engineRef.current?.loadArea(saveRef.current.currentArea, 'menu');
  };

  const handleResetSave = () => {
    const fresh = createDefaultSave(OperatorClassId.ASSAULT);
    commitSave(fresh);
    setActiveModal('none');
    setDebrief(null);
    setIsKia(false);
    setScreenMode('menu');
    engineRef.current?.loadArea(1, 'menu');
  };

  const currentAreaDef = getWarzoneArea(save.currentArea);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#111517]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {/* Main Menu Overlay */}
      {screenMode === 'menu' && activeModal === 'none' && (
        <MainMenu
          save={save}
          onStartNewCampaign={handleStartNewCampaign}
          onContinueCampaign={(areaId) => deployArea(areaId)}
          onOpenArmory={() => setActiveModal('armory')}
          onOpenOperator={() => setActiveModal('operator')}
          onOpenSettings={() => setActiveModal('settings')}
        />
      )}

      {/* Active Combat HUD */}
      {(screenMode === 'combat' || screenMode === 'paused') && hud && !debrief && !isKia && (
        <GameHUD
          hud={hud}
          onPause={() => {
            setScreenMode('paused');
            engineRef.current?.setMode('paused');
          }}
          onOpenArmory={() => handleOpenModalFromGame('armory')}
          onSwitchSlot={(slot) => engineRef.current?.switchWeaponSlot(slot)}
          onReload={() => engineRef.current?.startReload()}
          onCycleFireMode={() => engineRef.current?.cycleFireMode()}
          onTriggerAbility={(key) => engineRef.current?.triggerAbilityByKey(key)}
          onUseMedkit={() => engineRef.current?.useMedkit()}
          onUseArmorPlate={() => engineRef.current?.useArmorPlate()}
        />
      )}

      {/* Pause Menu */}
      {screenMode === 'paused' && activeModal === 'none' && !debrief && !isKia && (
        <PauseModal
          areaId={save.currentArea}
          areaName={currentAreaDef.name}
          onResume={handleResumeCombat}
          onOpenArmory={() => setActiveModal('armory')}
          onOpenOperator={() => setActiveModal('operator')}
          onOpenSettings={() => setActiveModal('settings')}
          onRestartArea={() => deployArea(save.currentArea)}
          onQuitToMenu={handleQuitToMenu}
        />
      )}

      {/* Mission Complete / Debrief */}
      {debrief && activeModal === 'none' && (
        <MissionDebriefModal
          summary={debrief}
          onDeployNext={() => deployArea(Math.min(100, debrief.areaId + 1))}
          onOpenArmory={() => setActiveModal('armory')}
          onReturnMenu={handleQuitToMenu}
        />
      )}

      {/* KIA Screen */}
      {isKia && activeModal === 'none' && (
        <KiaModal
          areaId={save.currentArea}
          areaName={currentAreaDef.name}
          onRetry={() => deployArea(save.currentArea)}
          onReturnMenu={handleQuitToMenu}
        />
      )}

      {/* Armory / Operator / Settings Modals */}
      {activeModal === 'armory' && (
        <ArmoryModal save={save} onUpdateSave={commitSave} onClose={handleCloseModal} />
      )}
      {activeModal === 'operator' && (
        <OperatorModal save={save} onUpdateSave={commitSave} onClose={handleCloseModal} />
      )}
      {activeModal === 'settings' && (
        <SettingsModal
          save={save}
          onUpdateSave={commitSave}
          onResetSave={handleResetSave}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}
