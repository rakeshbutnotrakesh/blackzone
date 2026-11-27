import React, { useState } from 'react';
import { ArrowLeftRight, Hammer, Package, Shield, Sparkles, X } from 'lucide-react';
import { ATTACHMENTS, computeWeaponStats, RARITY_CONFIG, WEAPON_TEMPLATES } from '../data/weapons';
import {
  craftWeaponInArmory,
  unlockAttachmentInArmory,
  upgradeWeaponInArmory,
} from '../storage/saveSystem';
import {
  AttachmentSlot,
  CampaignSaveState,
  LootRarity,
  WeaponInstance,
  WeaponStats,
} from '../types/game';

interface ArmoryModalProps {
  save: CampaignSaveState;
  onUpdateSave: (next: CampaignSaveState) => void;
  onClose: () => void;
}

type ArmoryTab = 'inventory' | 'compare' | 'customize' | 'craft';

const STAT_ROWS: { key: keyof WeaponStats; label: string; unit?: string; lowerBetter?: boolean }[] = [
  { key: 'damage', label: 'Damage' },
  { key: 'fireRate', label: 'Fire Rate', unit: 'RPM' },
  { key: 'magCapacity', label: 'Magazine' },
  { key: 'reloadTime', label: 'Reload Time', unit: 's', lowerBetter: true },
  { key: 'recoil', label: 'Recoil', lowerBetter: true },
  { key: 'bulletVelocity', label: 'Muzzle Velocity', unit: 'm/s' },
  { key: 'effectiveRange', label: 'Effective Range', unit: 'm' },
  { key: 'accuracy', label: 'Accuracy', unit: '%' },
  { key: 'weaponSway', label: 'Weapon Sway', lowerBetter: true },
  { key: 'critMultiplier', label: 'Critical Multiplier', unit: 'x' },
];

export const ArmoryModal: React.FC<ArmoryModalProps> = ({ save, onUpdateSave, onClose }) => {
  const [tab, setTab] = useState<ArmoryTab>('inventory');
  const [selectedUid, setSelectedUid] = useState<string>(save.equippedWeaponUids[0] ?? save.weaponInventory[0]?.uid);
  const [compareUid, setCompareUid] = useState<string>(
    save.weaponInventory.find((w) => w.uid !== selectedUid)?.uid ?? selectedUid
  );
  const [craftTemplate, setCraftTemplate] = useState<string>('scar_l');
  const [craftRarity, setCraftRarity] = useState<LootRarity>(LootRarity.RARE);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedWeapon: WeaponInstance | undefined =
    save.weaponInventory.find((w) => w.uid === selectedUid) ?? save.weaponInventory[0];
  const compareWeapon: WeaponInstance | undefined =
    save.weaponInventory.find((w) => w.uid === compareUid) ?? save.weaponInventory[0];

  const equipToSlot = (uid: string, slotIndex: 0 | 1 | 2) => {
    const nextEquipped: [string, string, string] = [...save.equippedWeaponUids] as [string, string, string];
    nextEquipped[slotIndex] = uid;
    onUpdateSave({ ...save, equippedWeaponUids: nextEquipped });
    setFeedback(`Equipped to Slot ${slotIndex + 1}.`);
  };

  const handleUpgrade = (uid: string) => {
    const res = upgradeWeaponInArmory(save, uid);
    if (res.error) {
      setFeedback(res.error);
      return;
    }
    onUpdateSave(res.save);
    setFeedback('Weapon upgraded to next ballistic tier.');
  };

  const handleEquipAttachment = (uid: string, slot: AttachmentSlot, attId: string) => {
    onUpdateSave({
      ...save,
      weaponInventory: save.weaponInventory.map((w) => {
        if (w.uid !== uid) return w;
        const nextAtt = { ...w.attachments };
        if (nextAtt[slot] === attId) delete nextAtt[slot];
        else nextAtt[slot] = attId;
        return { ...w, attachments: nextAtt };
      }),
    });
  };

  const handleUnlockAttachment = (attId: string) => {
    const res = unlockAttachmentInArmory(save, attId);
    if (res.error) {
      setFeedback(res.error);
      return;
    }
    onUpdateSave(res.save);
    setFeedback(`Unlocked attachment: ${ATTACHMENTS[attId].name}`);
  };

  const handleCraft = () => {
    const res = craftWeaponInArmory(save, craftTemplate, craftRarity);
    if (res.error) {
      setFeedback(res.error);
      return;
    }
    onUpdateSave(res.save);
    if (res.crafted) setSelectedUid(res.crafted.uid);
    setFeedback(`Crafted ${RARITY_CONFIG[craftRarity].label} ${WEAPON_TEMPLATES[craftTemplate].name}.`);
  };

  const buySupply = (kind: 'medkit' | 'plate') => {
    const cost = kind === 'medkit' ? 70 : 60;
    if (save.materials.militaryCredits < cost) {
      setFeedback('Insufficient Military Credits.');
      return;
    }
    onUpdateSave({
      ...save,
      medkits: kind === 'medkit' ? save.medkits + 1 : save.medkits,
      armorPlates: kind === 'plate' ? save.armorPlates + 1 : save.armorPlates,
      materials: { ...save.materials, militaryCredits: save.materials.militaryCredits - cost },
    });
    setFeedback(kind === 'medkit' ? 'Purchased +1 Field Medkit.' : 'Purchased +1 Ceramic Armor Plate.');
  };

  const dismantleWeapon = (uid: string) => {
    if (save.equippedWeaponUids.includes(uid)) {
      setFeedback('Cannot dismantle an equipped weapon.');
      return;
    }
    const target = save.weaponInventory.find((w) => w.uid === uid);
    if (!target) return;
    const bonus = target.rarity === LootRarity.LEGENDARY ? 14 : target.rarity === LootRarity.EPIC ? 9 : 4;
    const nextList = save.weaponInventory.filter((w) => w.uid !== uid);
    onUpdateSave({
      ...save,
      weaponInventory: nextList,
      materials: {
        ...save.materials,
        weaponParts: save.materials.weaponParts + bonus,
        militaryCredits: save.materials.militaryCredits + 35,
      },
    });
    setSelectedUid(nextList[0]?.uid ?? '');
    setFeedback(`Salvaged weapon for +${bonus} Weapon Parts & +35 Credits.`);
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#0b0e10]/90 flex items-center justify-center p-4 md:p-8 pointer-events-auto">
      <div className="w-full max-w-6xl h-[88vh] bg-[#13181b] border border-[#343d43] flex flex-col">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[#2a3136]">
          <div>
            <h2 className="text-2xl font-tactical font-bold text-[#f1f3f1]">TACTICAL ARMORY & WORKBENCH</h2>
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono-hud text-[#9aa4a0] mt-1">
              <span className="text-[#c2b280]">CREDITS: {save.materials.militaryCredits}</span>
              <span>PARTS: {save.materials.weaponParts}</span>
              <span>ALLOYS: {save.materials.ballisticAlloys}</span>
              <span>ELECTRONICS: {save.materials.tacticalElectronics}</span>
              <span>PLATES: {save.armorPlates} · MEDKITS: {save.medkits}</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="px-3 py-2 bg-[#22282c] hover:bg-[#e06d1b] text-white hover:text-[#111517] border border-[#3a4349] text-xs font-mono-hud flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            CLOSE
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-2.5 bg-[#101416] border-b border-[#242b2f]">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['inventory', 'INVENTORY & LOADOUT', Package],
                ['compare', 'WEAPON COMPARISON', ArrowLeftRight],
                ['customize', 'ATTACHMENTS & UPGRADES', Sparkles],
                ['craft', 'CRAFTING & SUPPLIES', Hammer],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`px-3.5 py-2 text-xs font-mono-hud flex items-center gap-2 border cursor-pointer ${
                  tab === id
                    ? 'bg-[#e06d1b] border-[#e06d1b] text-[#111517] font-bold'
                    : 'bg-[#171d21] border-[#2b3338] text-[#c7cfcb] hover:border-[#525e66]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {feedback && <div className="text-xs font-mono-hud text-[#e06d1b]">{feedback}</div>}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'inventory' && selectedWeapon && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Weapon List */}
              <div className="lg:col-span-5 space-y-2 max-h-[60vh] overflow-y-auto pr-1">
                {save.weaponInventory.map((w) => {
                  const tpl = WEAPON_TEMPLATES[w.templateId];
                  const slotIdx = save.equippedWeaponUids.indexOf(w.uid);
                  const active = w.uid === selectedWeapon.uid;
                  return (
                    <button
                      key={w.uid}
                      onClick={() => setSelectedUid(w.uid)}
                      className={`w-full p-3 text-left border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1e2629] border-[#e06d1b]'
                          : 'bg-[#161b1e] border-[#272e33] hover:border-[#49545b]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono-hud">
                        <span style={{ color: RARITY_CONFIG[w.rarity].color }}>
                          {RARITY_CONFIG[w.rarity].label.toUpperCase()} · TIER {w.upgradeLevel}
                        </span>
                        {slotIdx !== -1 && <span className="text-[#5e8c61] font-bold">EQUIPPED [SLOT {slotIdx + 1}]</span>}
                      </div>
                      <div className="text-base font-tactical font-bold text-[#f1f3f1] mt-0.5">{tpl.name}</div>
                      <div className="text-xs text-[#8d9793]">{tpl.category.replace('_', ' ').toUpperCase()}</div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Weapon Inspector */}
              <div className="lg:col-span-7 bg-[#171c20] border border-[#2a3136] p-5">
                {(() => {
                  const tpl = WEAPON_TEMPLATES[selectedWeapon.templateId];
                  const stats = computeWeaponStats(selectedWeapon, save.level);
                  return (
                    <>
                      <div className="flex items-start justify-between border-b border-[#272e33] pb-3 mb-4">
                        <div>
                          <div className="text-xs font-mono-hud" style={{ color: RARITY_CONFIG[selectedWeapon.rarity].color }}>
                            {RARITY_CONFIG[selectedWeapon.rarity].label.toUpperCase()} · TIER {selectedWeapon.upgradeLevel}/10
                          </div>
                          <h3 className="text-2xl font-tactical font-bold text-white">{tpl.name}</h3>
                          <p className="text-xs text-[#a5b0ac] mt-1">{tpl.description}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
                        {STAT_ROWS.map((row) => (
                          <div key={row.key} className="bg-[#121619] border border-[#242b2f] p-2.5">
                            <div className="text-[11px] font-mono-hud text-[#85908b]">{row.label.toUpperCase()}</div>
                            <div className="text-base font-mono-hud font-bold text-[#f1f3f1]">
                              {stats[row.key]}
                              {row.unit ? ` ${row.unit}` : ''}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => equipToSlot(selectedWeapon.uid, 0)}
                          className="px-3.5 py-2 text-xs font-mono-hud bg-[#4b5320] hover:bg-[#5f692a] text-white cursor-pointer"
                        >
                          EQUIP PRIMARY [1]
                        </button>
                        <button
                          onClick={() => equipToSlot(selectedWeapon.uid, 1)}
                          className="px-3.5 py-2 text-xs font-mono-hud bg-[#2a3338] hover:bg-[#38444b] text-white cursor-pointer"
                        >
                          EQUIP SECONDARY [2]
                        </button>
                        <button
                          onClick={() => equipToSlot(selectedWeapon.uid, 2)}
                          className="px-3.5 py-2 text-xs font-mono-hud bg-[#2a3338] hover:bg-[#38444b] text-white cursor-pointer"
                        >
                          EQUIP SIDEARM [3]
                        </button>
                        <button
                          onClick={() => dismantleWeapon(selectedWeapon.uid)}
                          className="ml-auto px-3.5 py-2 text-xs font-mono-hud bg-[#2b1918] hover:bg-[#d93829] text-[#f1d1ce] border border-[#5e2a25] cursor-pointer"
                        >
                          SALVAGE
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {tab === 'compare' && selectedWeapon && compareWeapon && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono-hud text-[#9aa4a0] mb-1">WEAPON A</label>
                  <select
                    value={selectedWeapon.uid}
                    onChange={(e) => setSelectedUid(e.target.value)}
                    className="w-full bg-[#171c20] border border-[#323b40] px-3 py-2 text-sm text-white"
                  >
                    {save.weaponInventory.map((w) => (
                      <option key={w.uid} value={w.uid}>
                        {WEAPON_TEMPLATES[w.templateId].name} ({RARITY_CONFIG[w.rarity].label} T{w.upgradeLevel})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-mono-hud text-[#9aa4a0] mb-1">WEAPON B</label>
                  <select
                    value={compareWeapon.uid}
                    onChange={(e) => setCompareUid(e.target.value)}
                    className="w-full bg-[#171c20] border border-[#323b40] px-3 py-2 text-sm text-white"
                  >
                    {save.weaponInventory.map((w) => (
                      <option key={w.uid} value={w.uid}>
                        {WEAPON_TEMPLATES[w.templateId].name} ({RARITY_CONFIG[w.rarity].label} T{w.upgradeLevel})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-[#171c20] border border-[#2a3136] divide-y divide-[#242b2f]">
                {(() => {
                  const sA = computeWeaponStats(selectedWeapon, save.level);
                  const sB = computeWeaponStats(compareWeapon, save.level);
                  return STAT_ROWS.map((row) => {
                    const a = sA[row.key];
                    const b = sB[row.key];
                    const diff = Number((a - b).toFixed(2));
                    const aBetter = row.lowerBetter ? a < b : a > b;
                    return (
                      <div key={row.key} className="grid grid-cols-3 px-4 py-2.5 text-xs font-mono-hud items-center">
                        <span className="text-[#9aa4a0]">{row.label.toUpperCase()}</span>
                        <span className={aBetter ? 'text-[#5e8c61] font-bold' : 'text-[#f1f3f1]'}>
                          {a}
                          {row.unit ?? ''} {diff !== 0 && `(${diff > 0 ? '+' : ''}${diff})`}
                        </span>
                        <span className={!aBetter && diff !== 0 ? 'text-[#5e8c61] font-bold' : 'text-[#f1f3f1]'}>
                          {b}
                          {row.unit ?? ''}
                        </span>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}

          {tab === 'customize' && selectedWeapon && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-[#171c20] border border-[#2a3136] p-5">
                <div className="text-xs font-mono-hud text-[#c2b280] mb-1">SELECTED WEAPON</div>
                <select
                  value={selectedWeapon.uid}
                  onChange={(e) => setSelectedUid(e.target.value)}
                  className="w-full bg-[#111517] border border-[#323b40] px-3 py-2 text-sm text-white mb-4"
                >
                  {save.weaponInventory.map((w) => (
                    <option key={w.uid} value={w.uid}>
                      {WEAPON_TEMPLATES[w.templateId].name} (Tier {w.upgradeLevel})
                    </option>
                  ))}
                </select>

                <div className="p-4 bg-[#121619] border border-[#272e33] mb-4">
                  <div className="text-sm font-tactical font-bold text-white">
                    BALLISTIC UPGRADE: TIER {selectedWeapon.upgradeLevel} → {Math.min(10, selectedWeapon.upgradeLevel + 1)}
                  </div>
                  <p className="text-xs text-[#9aa4a0] mt-1">
                    Increases base damage (+8%) and critical multiplier (+0.04x) per tier.
                  </p>
                  <div className="text-xs font-mono-hud text-[#c2b280] mt-2">
                    COST: {5 + selectedWeapon.upgradeLevel * 3} Parts · {Math.floor(selectedWeapon.upgradeLevel * 1.5)} Alloys ·{' '}
                    {90 + selectedWeapon.upgradeLevel * 75} Credits
                  </div>
                  <button
                    onClick={() => handleUpgrade(selectedWeapon.uid)}
                    disabled={selectedWeapon.upgradeLevel >= 10}
                    className="mt-3 w-full py-2.5 text-xs font-tactical font-bold bg-[#e06d1b] hover:bg-[#f07b28] disabled:bg-[#2a3034] disabled:text-[#667075] text-[#111517] cursor-pointer"
                  >
                    {selectedWeapon.upgradeLevel >= 10 ? 'MAX TIER REACHED' : 'UPGRADE WEAPON TIER'}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                {(['optic', 'barrel', 'magazine', 'underbarrel'] as AttachmentSlot[]).map((slot) => {
                  const options = Object.values(ATTACHMENTS).filter((a) => a.slot === slot);
                  return (
                    <div key={slot} className="bg-[#171c20] border border-[#2a3136] p-4">
                      <div className="text-xs font-mono-hud text-[#c2b280] mb-2">{slot.toUpperCase()} SLOT</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {options.map((att) => {
                          const unlocked = save.unlockedAttachments.includes(att.id);
                          const equipped = selectedWeapon.attachments[slot] === att.id;
                          return (
                            <div key={att.id} className="bg-[#121619] border border-[#262d32] p-3 flex flex-col justify-between">
                              <div>
                                <div className="text-xs font-tactical font-bold text-white">{att.name}</div>
                                <div className="text-[11px] text-[#9aa4a0] mt-0.5">{att.description}</div>
                              </div>
                              <div className="mt-2.5">
                                {unlocked ? (
                                  <button
                                    onClick={() => handleEquipAttachment(selectedWeapon.uid, slot, att.id)}
                                    className={`w-full py-1.5 text-xs font-mono-hud cursor-pointer ${
                                      equipped
                                        ? 'bg-[#4b5320] text-white'
                                        : 'bg-[#232a2e] hover:bg-[#313a40] text-[#dce2df]'
                                    }`}
                                  >
                                    {equipped ? 'EQUIPPED (CLICK TO REMOVE)' : 'ATTACH'}
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleUnlockAttachment(att.id)}
                                    className="w-full py-1.5 text-xs font-mono-hud bg-[#22282c] hover:bg-[#e06d1b] hover:text-[#111517] text-[#c2b280] cursor-pointer"
                                  >
                                    UNLOCK (160 CR · 3 ELEC)
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'craft' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-[#171c20] border border-[#2a3136] p-5">
                <h3 className="text-lg font-tactical font-bold text-white mb-3">FABRICATE WEAPON BLUEPRINT</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <div>
                    <label className="block text-xs font-mono-hud text-[#9aa4a0] mb-1">WEAPON MODEL</label>
                    <select
                      value={craftTemplate}
                      onChange={(e) => setCraftTemplate(e.target.value)}
                      className="w-full bg-[#111517] border border-[#323b40] px-3 py-2 text-sm text-white"
                    >
                      {Object.values(WEAPON_TEMPLATES).map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.name} ({tpl.category.replace('_', ' ')})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-mono-hud text-[#9aa4a0] mb-1">RARITY GRADE</label>
                    <select
                      value={craftRarity}
                      onChange={(e) => setCraftRarity(e.target.value as LootRarity)}
                      className="w-full bg-[#111517] border border-[#323b40] px-3 py-2 text-sm text-white"
                    >
                      {Object.values(LootRarity).map((r) => (
                        <option key={r} value={r}>
                          {RARITY_CONFIG[r].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="text-xs text-[#9aa4a0] mb-4">{WEAPON_TEMPLATES[craftTemplate]?.description}</p>
                <button
                  onClick={handleCraft}
                  className="px-5 py-2.5 bg-[#e06d1b] hover:bg-[#f07b28] text-[#111517] text-xs font-tactical font-bold tracking-wider cursor-pointer"
                >
                  CRAFT {RARITY_CONFIG[craftRarity].label.toUpperCase()} WEAPON
                </button>
              </div>

              <div className="lg:col-span-5 bg-[#171c20] border border-[#2a3136] p-5 space-y-3">
                <h3 className="text-lg font-tactical font-bold text-white">FIELD SUPPLIES REQUISITION</h3>
                <div className="bg-[#121619] border border-[#262d32] p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-tactical font-bold text-white">Ceramic Armor Plate</div>
                    <div className="text-xs text-[#9aa4a0]">Restores +50 Ballistic Armor in combat [4]</div>
                  </div>
                  <button
                    onClick={() => buySupply('plate')}
                    className="px-3 py-2 bg-[#232a2e] hover:bg-[#3b82f6] text-xs font-mono-hud text-white cursor-pointer flex items-center gap-1"
                  >
                    <Shield className="w-3.5 h-3.5" /> 60 CR
                  </button>
                </div>

                <div className="bg-[#121619] border border-[#262d32] p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-tactical font-bold text-white">Combat Trauma Medkit</div>
                    <div className="text-xs text-[#9aa4a0]">Restores +55 Health in combat [F]</div>
                  </div>
                  <button
                    onClick={() => buySupply('medkit')}
                    className="px-3 py-2 bg-[#232a2e] hover:bg-[#5e8c61] text-xs font-mono-hud text-white cursor-pointer"
                  >
                    +1 MEDKIT · 70 CR
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
