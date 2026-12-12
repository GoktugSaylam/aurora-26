import React, { useState } from 'react';
import { CheckCircle2, Play, Lock } from 'lucide-react';
import { SKILL_LABELS, getActionOxygenCost } from '../engine/simulation';

export default function TaskStopCard({
  altitudeLabel,
  actionId,
  state,
  onExecute,
  optionalBadge = null,
}) {
  const action = state.repair_actions.find((a) => a.id === actionId);
  const matchingBot = state.bots.find((b) => b.skills.includes(action?.required_skill));
  const [selectedBotId, setSelectedBotId] = useState(matchingBot?.id || 'spark');

  if (!action) return null;

  const isCompleted = state.completedActions.includes(action.id);
  const completedRecord = state.actionHistory.find((h) => h.actionId === action.id);
  const isExcluded = (action.exclusive_with || []).some((exId) =>
    state.completedActions.includes(exId)
  );
  const o2Cost = getActionOxygenCost(state, action);

  const requiredParts = Object.entries(action.parts_required || {}).map(([partId, qty]) => {
    const part = state.inventory.find((p) => p.id === partId);
    return `${part?.name || partId} x${qty}`;
  });

  const missingDeps = (action.depends_on || [])
    .filter((depId) => !state.completedActions.includes(depId))
    .map((depId) => state.repair_actions.find((a) => a.id === depId)?.name || depId);

  return (
    <div
      className={`w-full max-w-md rounded-xl border p-4 transition-all shadow-xl backdrop-blur-sm ${
        isCompleted
          ? 'bg-emerald-950/50 border-emerald-500/60'
          : isExcluded
          ? 'bg-slate-900/40 border-slate-800 opacity-50'
          : 'bg-[#0b132b]/95 border-cyan-500/40 hover:border-cyan-400'
      }`}
    >
      {/* Top Altitude & Optional/Completed Header */}
      <div className="flex items-center justify-between gap-2 mb-2 text-[11px]">
        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300 font-bold">
          {altitudeLabel}
        </span>
        {isCompleted ? (
          <span className="flex items-center gap-1 text-emerald-300 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" /> TAMAMLANDI
          </span>
        ) : isExcluded ? (
          <span className="text-slate-400">ALTERNATİF SEÇİLDİ</span>
        ) : optionalBadge ? (
          <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold">
            {optionalBadge}
          </span>
        ) : (
          <span className="text-red-300 font-bold">ZORUNLU GÖREV</span>
        )}
      </div>

      {/* Task Title */}
      <h3 className="text-sm sm:text-base font-bold text-white mb-1">{action.name}</h3>
      <div className="text-[11px] text-slate-400 mb-3">
        Gereken Yetenek: <strong className="text-slate-200">{SKILL_LABELS[action.required_skill]}</strong>
      </div>

      {/* Resource Cost Pills */}
      <div className="flex flex-wrap gap-1.5 text-[11px] mb-3">
        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
          ⏱ {action.duration_min} dk
        </span>
        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300">
          ⚡ -{action.energy_cost} Enerji
        </span>
        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-emerald-300">
          🔋 -{action.battery_cost} Batarya
        </span>
        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-300">
          🫧 -{o2Cost} O₂
        </span>
        {requiredParts.length > 0 && (
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-purple-300">
            🔩 {requiredParts.join(', ')}
          </span>
        )}
      </div>

      {/* Prerequisite Warning if any */}
      {!isCompleted && !isExcluded && missingDeps.length > 0 && (
        <div className="mb-3 p-2 rounded bg-amber-950/40 border border-amber-500/30 text-[11px] text-amber-200 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Ön koşul: Önce &quot;{missingDeps.join(', ')}&quot; yapılmalı.</span>
        </div>
      )}

      {/* Bot Assignment & Execute Controls */}
      {isCompleted ? (
        <div className="text-xs text-emerald-200/90 bg-emerald-950/60 border border-emerald-500/30 rounded p-2">
          ✓ <strong>{completedRecord?.botName}</strong> tarafından tamamlandı ({completedRecord?.simClockAfter})
        </div>
      ) : isExcluded ? (
        <div className="text-xs text-slate-400">
          Diğer yaşam destek planı uygulandığı için bu görev devre dışı.
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={selectedBotId}
            onChange={(e) => setSelectedBotId(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
            aria-label="Micro-bot seçimi"
          >
            {state.bots.map((bot) => (
              <option key={bot.id} value={bot.id}>
                {bot.name} (🔋{bot.battery_units})
              </option>
            ))}
          </select>

          <button
            onClick={() => onExecute(selectedBotId, action.id)}
            className="flex-1 py-2 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Görevi Uygula</span>
          </button>
        </div>
      )}
    </div>
  );
}
