import React, { useState } from 'react';
import { validateCommand, getActionOxygenCost, SKILL_LABELS } from '../../engine/simulation';

const GAME_TASKS = ['calibrate', 'verify'];

const NOVA_HINTS = {
  scan: 'nova_01',
  life_fix: 'nova_02',
  comms_fix: 'nova_03',
};

/**
 * Robot assignment + cost preview step shown before every main task.
 * Validates skill, dependencies, parts, battery, energy, oxygen and 360-minute limit
 * using the shared simulation engine. Invalid choices cost nothing and explain why.
 */
export default function TaskSetupPanel({ simState, taskId, onConfirm }) {
  const variants = taskId === 'life_fix' ? ['life_fast', 'life_eco'] : [taskId];
  const [actionId, setActionId] = useState(variants[0]);
  const [botId, setBotId] = useState(null);
  const [error, setError] = useState(null);

  const action = simState.repair_actions.find((a) => a.id === actionId);
  if (!action) return null;

  const o2Cost = getActionOxygenCost(simState, action);
  const parts = Object.entries(action.parts_required || {}).map(([pid, qty]) => {
    const p = simState.inventory.find((i) => i.id === pid);
    return `${p?.name || pid} x${qty} (stok: ${p?.quantity ?? 0})`;
  });
  const novaMsg = simState.nova_messages.find((m) => m.id === NOVA_HINTS[taskId]);

  const selectedBot = simState.bots.find((b) => b.id === botId);
  const timeLeftNow = simState.mission.departure_deadline_min - simState.mission.elapsed_min;
  const projTimeLeft = timeLeftNow - action.duration_min;
  const projEnergy = simState.resources.energy_units - action.energy_cost;
  const projBattery = selectedBot ? selectedBot.battery_units - action.battery_cost : null;
  const projO2 = simState.resources.oxygen_units - o2Cost;

  const timeWarn = projTimeLeft < simState.mission.return_duration_min;
  const energyWarn = projEnergy < simState.resources.minimum_energy_at_departure;
  const o2Warn = projO2 < simState.resources.minimum_oxygen_at_departure;
  const anyWarn = timeWarn || energyWarn || o2Warn;

  function handleStart() {
    const res = validateCommand(simState, botId, actionId);
    if (!res.ok) {
      setError(res.reason);
      return;
    }
    setError(null);
    onConfirm(botId, actionId);
  }

  return (
    <div className="space-y-3">
      {novaMsg && (
        <div className="p-2 border border-indigo-500/40 bg-indigo-950/30 text-indigo-200 text-[11px]">
          <strong className="text-indigo-300">NOVA:</strong> {novaMsg.message}
        </div>
      )}

      {variants.length > 1 && (
        <div className="space-y-1.5">
          <div className="text-[10px] text-slate-400 tracking-wider">ONARIM PLANI SEÇ:</div>
          <div className="grid grid-cols-2 gap-2">
            {variants.map((vid) => {
              const v = simState.repair_actions.find((a) => a.id === vid);
              const sel = vid === actionId;
              return (
                <button
                  key={vid}
                  onClick={() => {
                    setActionId(vid);
                    setError(null);
                  }}
                  className={`p-2 border text-left cursor-pointer ${
                    sel
                      ? 'border-emerald-400 bg-emerald-950/40 text-emerald-200'
                      : 'border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="font-bold text-[11px]">
                    {vid === 'life_fast' ? 'HIZLI' : 'EKO'}
                  </div>
                  <div className="text-[10px] opacity-80">
                    {v.duration_min} dk · -{v.energy_cost}⚡ · -{getActionOxygenCost(simState, v)} O₂
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="text-[10px] text-slate-400 tracking-wider">
          ROBOT ATA (gereken: {SKILL_LABELS[action.required_skill]}):
        </div>
        <div className="grid grid-cols-3 gap-2">
          {simState.bots.map((bot) => {
            const sel = bot.id === botId;
            return (
              <button
                key={bot.id}
                onClick={() => {
                  setBotId(bot.id);
                  setError(null);
                }}
                className={`p-2 border text-left cursor-pointer ${
                  sel
                    ? 'border-cyan-300 bg-cyan-950/50 text-cyan-100'
                    : 'border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                <div className="font-bold text-[11px]">{bot.name}</div>
                <div className="text-[10px] opacity-75">🔋 {bot.battery_units}</div>
                <div className="text-[9px] opacity-60 leading-tight">{bot.skills.join(', ')}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 text-[10px]">
        <span className="px-1.5 py-0.5 border border-slate-700">⏱ {action.duration_min} dk</span>
        <span className="px-1.5 py-0.5 border border-slate-700 text-amber-300">
          ⚡ -{action.energy_cost}
        </span>
        <span className="px-1.5 py-0.5 border border-slate-700 text-emerald-300">
          🔋 -{action.battery_cost}
        </span>
        <span className="px-1.5 py-0.5 border border-slate-700 text-sky-300">🫧 -{o2Cost} O₂</span>
        {parts.length > 0 && (
          <span className="px-1.5 py-0.5 border border-slate-700 text-purple-300">
            🔩 {parts.join(', ')}
          </span>
        )}
      </div>

      <div className="border border-slate-700/70 bg-[#0a1024] p-2 space-y-1.5">
        <div className="text-[10px] tracking-wider text-slate-400">
          İŞLEM SONRASI ÖNGÖRÜ{' '}
          <span className="text-slate-500">(kalkış şartları: ⏱ ≤ 360 dk · ⚡ ≥ 30 · 🫧 ≥ 60)</span>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[10px]">
          <span
            className={`px-1.5 py-0.5 border ${
              timeWarn ? 'border-red-500/60 text-red-300' : 'border-slate-700 text-slate-300'
            }`}
          >
            ⏱ kalan {timeLeftNow} → {projTimeLeft} dk
          </span>
          <span
            className={`px-1.5 py-0.5 border ${
              energyWarn ? 'border-red-500/60 text-red-300' : 'border-slate-700 text-amber-300'
            }`}
          >
            ⚡ {simState.resources.energy_units} → {projEnergy}
          </span>
          <span className="px-1.5 py-0.5 border border-slate-700 text-slate-300">
            🔋{' '}
            {selectedBot
              ? `${selectedBot.name} ${selectedBot.battery_units} → ${projBattery}`
              : 'robot seç'}
          </span>
          <span
            className={`px-1.5 py-0.5 border ${
              o2Warn ? 'border-red-500/60 text-red-300' : 'border-slate-700 text-sky-300'
            }`}
          >
            🫧 {simState.resources.oxygen_units} → {projO2}
          </span>
        </div>
        {anyWarn && (
          <div className="text-[10px] text-red-300 leading-relaxed">
            ⚠ Bu seçim kalkış koşullarını riske atıyor:{' '}
            {[
              timeWarn && 'dönüş yolculuğu (120 dk) için süre sınırda',
              energyWarn && `kalkış için min. ${simState.resources.minimum_energy_at_departure} ⚡ gerekli`,
              o2Warn && `kalkış için min. ${simState.resources.minimum_oxygen_at_departure} O₂ gerekli`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        )}
        {!anyWarn && (
          <div className="text-[10px] text-emerald-300/80">
            ✓ Bu seçim sonrası kalkış koşulları güvende.
          </div>
        )}
      </div>

      {error && (
        <div className="p-2 border border-red-500/60 bg-red-950/40 text-red-200 text-[11px]">
          ✕ GEÇERSİZ İŞLEM: {error}
          <div className="text-[10px] text-red-300/70 mt-0.5">(Hiçbir kaynak veya süre harcanmadı.)</div>
        </div>
      )}

      <button
        onClick={handleStart}
        className="w-full py-2 border border-emerald-400 bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/70 font-bold text-xs cursor-pointer"
      >
        {taskId === 'calibrate'
          ? '[ robotu gönder → kalibrasyonu başlat ]'
          : '[ robotu gönder → komutları yaz ]'}
      </button>
    </div>
  );
}
