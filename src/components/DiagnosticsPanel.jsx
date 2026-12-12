import React, { useState } from 'react';
import { SKILL_LABELS, STATUS_META } from '../engine/simulation';

function buildAsciiSparkline(values) {
  if (!values || values.length === 0) return '';
  const ticks = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return values.map(() => '▅').join('');
  return values
    .map((v) => {
      const idx = Math.round(((v - min) / (max - min)) * (ticks.length - 1));
      return ticks[idx];
    })
    .join('');
}

export default function DiagnosticsPanel({ state }) {
  const [selectedModuleId, setSelectedModuleId] = useState('power');

  const selectedModule =
    state.modules.find((m) => m.id === selectedModuleId) || state.modules[0];

  const moduleTelemetry = [
    ...state.telemetry.filter((t) => t.module_id === selectedModule.id),
    ...state.liveTelemetry.filter((t) => t.module_id === selectedModule.id),
  ];

  const sparkline = buildAsciiSparkline(moduleTelemetry.map((t) => t.value));

  return (
    <section className="max-w-5xl mx-auto px-4 pt-2 pb-6 relative z-20">
      <div className="rounded-xl bg-[#090f24]/95 border border-slate-800 p-4 space-y-4 shadow-2xl">
        {/* NOVA AI Advisory Banner */}
        <div className="p-3 rounded-lg bg-indigo-950/40 border border-indigo-500/30 flex flex-col sm:flex-row items-start sm:items-center gap-3">
          {/* Empty slot reserved for user's own Pixel Art NOVA avatar */}
          <div className="w-12 h-12 rounded border border-dashed border-indigo-400/50 bg-indigo-950/60 flex items-center justify-center text-[10px] text-indigo-300 shrink-0 text-center leading-tight">
            [NOVA
            <br />
            SLOT]
          </div>
          <div className="space-y-1 text-xs min-w-0">
            <div className="font-bold text-indigo-300">
              ╔══ NOVA YEREL AI ÇEKİRDEĞİ — TEŞHİS ÖNERİLERİ ══╗
            </div>
            <ul className="space-y-0.5 text-slate-300">
              {state.nova_messages.map((msg) => (
                <li key={msg.id}>• {msg.message}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Grid: Left = 6 Modules & Telemetry, Right = 3 Micro-Bots & Spare Parts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          {/* 6 Station Modules + Selected Module Telemetry/Logs */}
          <div className="lg:col-span-7 space-y-3">
            <div className="font-bold text-slate-300 uppercase tracking-wider">
              📡 İstasyon Modülleri (Telemetri için modüle tıklayın)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {state.modules.map((mod) => {
                const meta = STATUS_META[mod.status] || STATUS_META.degraded;
                const isSelected = mod.id === selectedModule.id;
                return (
                  <button
                    key={mod.id}
                    onClick={() => setSelectedModuleId(mod.id)}
                    className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/90 border-cyan-400 ring-1 ring-cyan-400/40'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-bold text-slate-100 truncate">{mod.name}</span>
                      <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`} />
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={`px-1.5 py-0.5 rounded border ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      <span className="text-slate-400">%{mod.health_percent}</span>
                    </div>
                    <div className="mt-1.5 text-[11px] text-slate-300">
                      {mod.reading} / {mod.nominal_reading}{' '}
                      <span className="text-slate-500">{mod.unit === 'boolean_01' ? 'kilit' : mod.unit}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Module ASCII Telemetry & System Event Logs */}
            <div className="p-3 rounded-lg bg-[#050814] border border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-cyan-300">
                  [{selectedModule.name.toUpperCase()}] GEÇMİŞ SENSÖR KAYDI ({selectedModule.metric})
                </span>
                <span className="text-amber-300 font-bold tracking-widest text-sm">
                  {sparkline}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
                {moduleTelemetry.map((t) => (
                  <span
                    key={t.id}
                    className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800"
                  >
                    {t.timestamp.slice(11, 16)} → <strong className="text-slate-200">{t.value}</strong>
                  </span>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-800/80 space-y-1">
                <div className="text-[11px] font-bold text-slate-400">SİSTEM OLAY KAYITLARI (EVENT LOGS):</div>
                {state.event_logs.map((log) => (
                  <div
                    key={log.id}
                    className={`text-[11px] flex items-start gap-2 ${
                      log.module_id === selectedModule.id ? 'text-white font-semibold' : 'text-slate-400'
                    }`}
                  >
                    <span className="text-slate-500 shrink-0">{log.timestamp.slice(11, 16)}</span>
                    <span
                      className={`uppercase shrink-0 ${
                        log.severity === 'critical'
                          ? 'text-red-400'
                          : log.severity === 'warning'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      [{log.severity}]
                    </span>
                    <span>{log.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3 Micro-Bots (with empty Pixel Art placeholder frames) + Spare Parts Inventory */}
          <div className="lg:col-span-5 space-y-3">
            <div className="font-bold text-slate-300 uppercase tracking-wider">
              🤖 Otonom Micro-Botlar (Şarj Edilemez)
            </div>
            <div className="space-y-2">
              {state.bots.map((bot) => {
                const maxBat = bot.id === 'scout' ? 50 : 60;
                const pct = Math.round((bot.battery_units / maxBat) * 100);
                return (
                  <div
                    key={bot.id}
                    className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center gap-3"
                  >
                    {/* Placeholder box for user's custom Pixel Art sprite */}
                    <div className="w-12 h-12 rounded border border-dashed border-slate-600 bg-[#050814] flex items-center justify-center text-[10px] text-slate-400 shrink-0 text-center leading-tight">
                      [{bot.name}
                      <br />
                      ART]
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-100">{bot.name}</span>
                        <span className="text-amber-300 font-bold">
                          🔋 {bot.battery_units}/{maxBat}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        Yetenek: {bot.skills.map((s) => SKILL_LABELS[s] || s).join(', ')}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Spare Parts Inventory */}
            <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-800 space-y-2">
              <div className="font-bold text-slate-300">🧰 Yedek Parça Envanteri</div>
              <div className="flex flex-wrap gap-1.5">
                {state.inventory.map((part) => (
                  <span
                    key={part.id}
                    className={`px-2 py-1 rounded border text-[11px] ${
                      part.quantity > 0
                        ? 'bg-slate-800 border-slate-700 text-slate-200'
                        : 'bg-slate-950 border-slate-900 text-slate-600 line-through'
                    }`}
                  >
                    {part.name} (x{part.quantity})
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
