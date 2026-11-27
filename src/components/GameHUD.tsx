import React, { useEffect, useRef } from 'react';
import { Pause, Package, Shield, Heart } from 'lucide-react';
import { RARITY_CONFIG } from '../data/weapons';
import { EnemyAlertState, HudSnapshot } from '../types/game';

interface GameHUDProps {
  hud: HudSnapshot;
  onPause: () => void;
  onOpenArmory: () => void;
  onSwitchSlot: (slot: 0 | 1 | 2) => void;
  onReload: () => void;
  onCycleFireMode: () => void;
  onTriggerAbility: (keyBind: string) => void;
  onUseMedkit: () => void;
  onUseArmorPlate: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  onPause,
  onOpenArmory,
  onReload,
  onCycleFireMode,
  onTriggerAbility,
  onUseMedkit,
  onUseArmorPlate,
}) => {
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = minimapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 152;
    const half = size / 2;
    const scale = 1.1; // pixels per meter
    ctx.clearRect(0, 0, size, size);

    // Background radar grid
    ctx.fillStyle = '#111618';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(130, 148, 138, 0.14)';
    ctx.lineWidth = 1;
    for (let r = 24; r < half; r += 24) {
      ctx.beginPath();
      ctx.arc(half, half, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    const toMini = (wx: number, wz: number) => {
      const dx = wx - hud.minimap.playerX;
      const dz = wz - hud.minimap.playerZ;
      // Rotate relative to player camera yaw
      const c = Math.cos(-hud.minimap.playerYaw);
      const s = Math.sin(-hud.minimap.playerYaw);
      const rx = dx * c - dz * s;
      const rz = dx * s + dz * c;
      return {
        x: half + rx * scale,
        y: half + rz * scale,
      };
    };

    // Cover boxes
    ctx.fillStyle = 'rgba(130, 140, 145, 0.36)';
    hud.minimap.coverBoxes.forEach((b) => {
      const p = toMini(b.x, b.z);
      if (p.x < -10 || p.x > size + 10 || p.y < -10 || p.y > size + 10) return;
      ctx.fillRect(p.x - (b.w * scale) / 2, p.y - (b.d * scale) / 2, Math.max(2, b.w * scale), Math.max(2, b.d * scale));
    });

    // Crates
    hud.minimap.crates.forEach((c) => {
      if (c.opened) return;
      const p = toMini(c.x, c.z);
      ctx.fillStyle = '#c2b280';
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    });

    // Extraction Beacon
    if (hud.minimap.extract) {
      const p = toMini(hud.minimap.extract.x, hud.minimap.extract.z);
      ctx.strokeStyle = hud.minimap.extract.active ? '#e06d1b' : '#5e6f4e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Allies / companion / turrets
    hud.minimap.allies.forEach((a) => {
      const p = toMini(a.x, a.z);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Enemies
    hud.minimap.enemies.forEach((e) => {
      const p = toMini(e.x, e.z);
      ctx.fillStyle = e.isBoss ? '#ff2a1f' : e.alert ? '#e06d1b' : '#a8443a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, e.isBoss ? 5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player FOV cone + center triangle
    ctx.fillStyle = 'rgba(224, 109, 27, 0.16)';
    ctx.beginPath();
    ctx.moveTo(half, half);
    ctx.lineTo(half - 22, half - 46);
    ctx.lineTo(half + 22, half - 46);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f1f3f1';
    ctx.beginPath();
    ctx.moveTo(half, half - 5);
    ctx.lineTo(half - 4, half + 4);
    ctx.lineTo(half + 4, half + 4);
    ctx.closePath();
    ctx.fill();
  }, [hud.minimap]);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const armorPct = Math.max(0, Math.min(100, (hud.armor / Math.max(1, hud.maxArmor)) * 100));
  const staminaPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));

  const alertColor =
    hud.alertState === EnemyAlertState.BOSS_ENGAGED
      ? 'text-[#ff3b2d] border-[#ff3b2d]'
      : hud.alertState === EnemyAlertState.COMBAT
        ? 'text-[#e06d1b] border-[#e06d1b]'
        : hud.alertState === EnemyAlertState.CAUTION
          ? 'text-[#c2b280] border-[#c2b280]'
          : 'text-[#5e8c61] border-[#5e8c61]';

  const spreadPx = Math.min(28, (hud.isAds ? 4 : 10) + hud.crosshairSpread * 2.4);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Damage Vignette Flash */}
      {hud.damageFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 90px rgba(217, 56, 41, ${Math.min(0.7, hud.damageFlash * 0.75)})`,
          }}
        />
      )}

      {/* TOP LEFT: Health, Armor, Stamina, Level */}
      <div className="absolute top-4 left-4 w-72 bg-[#111517]/88 border border-[#2c3439] p-3 pointer-events-auto">
        <div className="flex items-center justify-between text-xs font-mono-hud mb-2">
          <span className="text-[#f1f3f1] font-bold">LVL {hud.level} OPERATOR</span>
          <span className="text-[#c2b280]">
            XP {hud.xp}/{hud.xpToNext}
          </span>
        </div>

        {/* Health */}
        <div className="mb-1.5">
          <div className="flex justify-between text-[11px] font-mono-hud text-[#cfd6d2] mb-0.5">
            <span>HEALTH</span>
            <span>
              {hud.hp} / {hud.maxHp}
            </span>
          </div>
          <div className="h-2 bg-[#1f262a] overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${hpPct}%`,
                backgroundColor: hpPct < 30 ? '#d93829' : '#5e8c61',
              }}
            />
          </div>
        </div>

        {/* Armor */}
        <div className="mb-1.5">
          <div className="flex justify-between text-[11px] font-mono-hud text-[#cfd6d2] mb-0.5">
            <span>ARMOR</span>
            <span>
              {hud.armor} / {hud.maxArmor}
            </span>
          </div>
          <div className="h-1.5 bg-[#1f262a] overflow-hidden">
            <div className="h-full bg-[#3b82f6] transition-all duration-100" style={{ width: `${armorPct}%` }} />
          </div>
        </div>

        {/* Stamina */}
        <div>
          <div className="flex justify-between text-[11px] font-mono-hud text-[#9aa4a0] mb-0.5">
            <span>STAMINA</span>
            <span>{hud.stamina}%</span>
          </div>
          <div className="h-1 bg-[#1f262a] overflow-hidden">
            <div className="h-full bg-[#c2b280]" style={{ width: `${staminaPct}%` }} />
          </div>
        </div>

        {/* Quick controls */}
        <div className="flex items-center gap-2 mt-2.5 pt-2 border-t border-[#242b2f]">
          <button
            onClick={onOpenArmory}
            className="flex-1 flex items-center justify-center gap-1.5 py-1 text-[11px] font-mono-hud bg-[#1d2428] hover:bg-[#2a3338] text-[#e4e7e4] border border-[#323b40] cursor-pointer"
          >
            <Package className="w-3 h-3 text-[#c2b280]" />
            ARMORY
          </button>
          <button
            onClick={onPause}
            className="flex-1 flex items-center justify-center gap-1.5 py-1 text-[11px] font-mono-hud bg-[#1d2428] hover:bg-[#2a3338] text-[#e4e7e4] border border-[#323b40] cursor-pointer"
          >
            <Pause className="w-3 h-3 text-[#e06d1b]" />
            PAUSE [P]
          </button>
        </div>
      </div>

      {/* TOP CENTER: Mission Objective, Current Location, Enemy Alert Status, Boss Health Bar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 w-[min(560px,90vw)]">
        <div className="w-full bg-[#111517]/88 border border-[#2c3439] px-4 py-2.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-mono-hud text-[#c2b280] truncate">
              SECTOR {String(hud.areaId).padStart(2, '0')} · {hud.areaName.toUpperCase()} · {hud.biomeLabel.toUpperCase()}
            </div>
            <div className="text-sm font-tactical font-semibold text-[#f1f3f1] truncate">
              {hud.objectiveText}
            </div>
          </div>
          <div className={`shrink-0 px-2.5 py-1 border text-xs font-mono-hud font-bold ${alertColor}`}>
            {hud.alertState}
          </div>
        </div>

        {/* Boss Bar */}
        {hud.boss && (
          <div className="w-full bg-[#181213]/92 border border-[#d93829] px-4 py-2">
            <div className="flex items-center justify-between text-xs font-mono-hud mb-1">
              <span className="text-[#ff594a] font-bold">
                {hud.boss.name} · {hud.boss.title}
              </span>
              <span className="text-[#f1f3f1]">
                {hud.boss.totalPhases > 1 ? `PHASE ${hud.boss.phase}/${hud.boss.totalPhases} · ` : ''}
                {hud.boss.hp} / {hud.boss.maxHp}
              </span>
            </div>
            <div className="h-2.5 bg-[#2a1a1a] overflow-hidden">
              <div
                className="h-full bg-[#d93829] transition-all duration-100"
                style={{ width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Radio Transmission Banner */}
        {hud.radioMessage && (
          <div className="bg-[#141b17]/92 border border-[#4b5320] px-4 py-1.5 text-xs font-mono-hud text-[#d7e3d0]">
            {hud.radioMessage}
          </div>
        )}
      </div>

      {/* CENTER: Crosshair, Hit Markers, Enemy Detection Indicators, Interaction Prompt */}
      <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
        <div className="relative w-24 h-24 flex items-center justify-center">
          {/* Dynamic 4-tick crosshair */}
          <div className="w-1 h-1 bg-[#f1f3f1]/90 rounded-full" />
          <div
            className="absolute w-2.5 h-0.5 bg-[#f1f3f1]/90"
            style={{ transform: `translateX(-${spreadPx}px)` }}
          />
          <div
            className="absolute w-2.5 h-0.5 bg-[#f1f3f1]/90"
            style={{ transform: `translateX(${spreadPx}px)` }}
          />
          <div
            className="absolute w-0.5 h-2.5 bg-[#f1f3f1]/90"
            style={{ transform: `translateY(-${spreadPx}px)` }}
          />
          <div
            className="absolute w-0.5 h-2.5 bg-[#f1f3f1]/90"
            style={{ transform: `translateY(${spreadPx}px)` }}
          />

          {/* Hit marker X */}
          {hud.hitMarker !== 'none' && (
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{
                color:
                  hud.hitMarker === 'kill'
                    ? '#d93829'
                    : hud.hitMarker === 'crit'
                      ? '#e06d1b'
                      : '#f1f3f1',
              }}
            >
              <span className="text-xl font-bold leading-none rotate-45">+</span>
            </div>
          )}

          {/* Directional damage indicators */}
          {hud.damageIndicators.map((ind, idx) => (
            <div
              key={idx}
              className="absolute w-20 h-20 flex items-start justify-center"
              style={{
                transform: `rotate(${ind.angleRad}rad)`,
                opacity: ind.intensity,
              }}
            >
              <div className="w-4 h-1.5 bg-[#d93829]" />
            </div>
          ))}
        </div>
      </div>

      {/* Interaction Prompt or Aim Hint */}
      {hud.interactionPrompt && (
        <div className="absolute bottom-44 left-1/2 -translate-x-1/2 bg-[#111517]/95 border border-[#e06d1b] px-4 py-2 text-xs font-mono-hud font-bold text-[#f1f3f1]">
          {hud.interactionPrompt}
        </div>
      )}

      {!hud.pointerLocked && hud.missionOutcome === 'playing' && (
        <div className="absolute top-28 left-1/2 -translate-x-1/2 bg-[#111517]/85 border border-[#3a4349] px-3 py-1 text-[11px] font-mono-hud text-[#c2b280]">
          CLICK VIEWPORT TO LOCK MOUSE AIM (OR DRAG / ARROW KEYS)
        </div>
      )}

      {/* BOTTOM LEFT: Tactical Minimap, Squad/Companion Status, Mission Tracker */}
      <div className="absolute bottom-4 left-4 flex items-end gap-3">
        <div className="bg-[#111517]/90 border border-[#2c3439] p-2">
          <canvas ref={minimapCanvasRef} width={152} height={152} className="block border border-[#22292d]" />
          <div className="flex items-center justify-between text-[10px] font-mono-hud text-[#9aa4a0] mt-1">
            <span>{hud.timeLabel}</span>
            <span>{hud.weatherLabel}</span>
          </div>
        </div>

        <div className="hidden sm:block w-56 bg-[#111517]/88 border border-[#2c3439] p-3">
          <div className="text-[11px] font-mono-hud text-[#c2b280] mb-1.5">MISSION TRACKER</div>
          <ul className="space-y-1 text-xs text-[#d6dcd8]">
            {hud.secondaryObjectives.map((obj, idx) => (
              <li key={idx} className={obj.done ? 'text-[#5e8c61] line-through' : ''}>
                {obj.done ? '[✓]' : '[ ]'} {obj.text}
              </li>
            ))}
          </ul>
          <div className="mt-2.5 pt-2 border-t border-[#242b2f] text-[11px] font-mono-hud text-[#8e9994]">
            SQUAD SUPPORT: {hud.companionStatus ?? 'SOLO OPERATOR'}
          </div>
        </div>
      </div>

      {/* BOTTOM RIGHT: Weapon, Ammo, Reload, Tactical Abilities */}
      <div className="absolute bottom-4 right-4 flex flex-col items-end gap-2 pointer-events-auto">
        {/* Tactical Abilities + Consumables */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={onUseArmorPlate}
            className="px-2.5 py-1.5 bg-[#12171a]/92 hover:bg-[#1e262b] border border-[#2f383e] text-xs font-mono-hud text-[#d4dce0] flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-[#3b82f6]" />
            <span>[4] {hud.armorPlates}</span>
          </button>
          <button
            onClick={onUseMedkit}
            className="px-2.5 py-1.5 bg-[#12171a]/92 hover:bg-[#1e262b] border border-[#2f383e] text-xs font-mono-hud text-[#d4dce0] flex items-center gap-1.5 cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 text-[#5e8c61]" />
            <span>[F] {hud.medkits}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {hud.abilities.map((ab) => {
            const onCd = ab.cooldownRemaining > 0;
            const active = ab.activeRemaining > 0;
            return (
              <button
                key={ab.id}
                onClick={() => onTriggerAbility(ab.keyBind)}
                className={`w-20 p-2 border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2a3420]/95 border-[#6d8c3e] text-white'
                    : onCd
                      ? 'bg-[#121618]/88 border-[#262c30] text-[#707a76]'
                      : 'bg-[#161c20]/92 hover:bg-[#222b30] border-[#384248] text-[#e4e7e4]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono-hud">
                  <span className="font-bold text-[#e06d1b]">[{ab.keyBind}]</span>
                  <span>{active ? `${ab.activeRemaining}s` : onCd ? `${ab.cooldownRemaining}s` : 'READY'}</span>
                </div>
                <div className="text-[10px] font-tactical truncate mt-0.5">{ab.name}</div>
              </button>
            );
          })}
        </div>

        {/* Weapon & Ammo Box */}
        <div className="w-76 bg-[#111517]/90 border border-[#2c3439] p-3">
          <div className="flex items-center justify-between">
            <div>
              <div
                className="text-xs font-mono-hud font-bold"
                style={{ color: RARITY_CONFIG[hud.weaponRarity].color }}
              >
                {RARITY_CONFIG[hud.weaponRarity].label.toUpperCase()} · {hud.weaponCategory.replace('_', ' ').toUpperCase()}
              </div>
              <div className="text-base font-tactical font-bold text-[#f1f3f1]">{hud.weaponName}</div>
            </div>
            <div className="text-right font-mono-hud">
              <div className="text-2xl font-bold text-[#f1f3f1] leading-none">
                {hud.magAmmo}
                <span className="text-sm text-[#86918c]"> / {hud.reserveAmmo}</span>
              </div>
              <button
                onClick={onCycleFireMode}
                className="text-[11px] text-[#c2b280] hover:text-[#e06d1b] mt-1 cursor-pointer"
              >
                [M] {hud.fireMode.toUpperCase()}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 mt-2 pt-2 border-t border-[#242b2f] text-[11px] font-mono-hud">
            {hud.isReloading ? (
              <div className="flex-1">
                <div className="text-[#e06d1b] mb-1">RELOADING...</div>
                <div className="h-1.5 bg-[#1f262a]">
                  <div
                    className="h-full bg-[#e06d1b]"
                    style={{ width: `${Math.min(100, hud.reloadProgress * 100)}%` }}
                  />
                </div>
              </div>
            ) : (
              <>
                <button
                  onClick={onReload}
                  className="text-[#9aa4a0] hover:text-white cursor-pointer"
                >
                  [X] RELOAD
                </button>
                <span className="text-[#78827e]">[1] PRI · [2] SEC · [3] SIDE</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
