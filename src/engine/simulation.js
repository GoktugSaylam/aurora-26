import rawDataset from '../data/space_station.json';

export const SKILL_LABELS = {
  diagnostic: 'Tarama & Teşhis (Diagnostic)',
  electrical: 'Elektrik & Güç (Electrical)',
  mechanical: 'Mekanik & Yaşam (Mechanical)',
  calibration: 'Kalibrasyon (Calibration)',
};

export const STATUS_META = {
  critical: {
    label: 'KRİTİK',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-500/50',
    dotClass: 'bg-red-400',
  },
  blocked: {
    label: 'KİLİTLİ',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
    dotClass: 'bg-amber-400',
  },
  degraded: {
    label: 'ZAYIF',
    badgeClass: 'bg-yellow-500/20 text-yellow-200 border-yellow-500/50',
    dotClass: 'bg-yellow-400',
  },
  nominal: {
    label: 'NOMİNAL',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
    dotClass: 'bg-emerald-400',
  },
};

export function createInitialState() {
  const cloned = structuredClone(rawDataset);
  return {
    ...cloned,
    completedActions: [...(cloned.initial_state?.completed_action_ids || [])],
    actionHistory: [],
    liveTelemetry: [],
  };
}

export function getOxygenRate(state) {
  const lifeMod = state.modules.find((m) => m.id === 'life');
  if (lifeMod && lifeMod.status === 'nominal') {
    return state.resources.oxygen_rate_restored_per_min;
  }
  return state.resources.oxygen_rate_faulted_per_min;
}

export function formatSimClock(asOfIso, elapsedMin) {
  const baseMs = Date.parse(asOfIso);
  const simDate = new Date(baseMs + elapsedMin * 60000);
  const day = simDate.getUTCDate();
  const hours = String(simDate.getUTCHours()).padStart(2, '0');
  const mins = String(simDate.getUTCMinutes()).padStart(2, '0');
  return `${day} Ara ${hours}:${mins} UTC`;
}

export function getActionOxygenCost(state, action) {
  return action.duration_min * getOxygenRate(state);
}

/**
 * Hatalı denemelerin cezası: her hatalı harf/isabet görev süresini uzatır
 * (yanlış komutlar sistemleri yorar, tekrar denemek zaman alır).
 */
export function applyTimePenalty(state, minutes) {
  const next = structuredClone(state);
  next.mission.elapsed_min += minutes;
  return next;
}

export function validateCommand(state, botId, actionId) {
  if (state.mission.departed) {
    return { ok: false, reason: 'Kapsül zaten istasyondan ayrıldı. Yeni deneme için Sıfırla butonunu kullanın.' };
  }

  const action = state.repair_actions.find((a) => a.id === actionId);
  if (!action) {
    return { ok: false, reason: 'Geçersiz görev kimliği.' };
  }

  if (state.completedActions.includes(actionId)) {
    return { ok: false, reason: `"${action.name}" görevi zaten tamamlandı; aynı görev ikinci kez uygulanamaz.` };
  }

  if (action.exclusive_with && action.exclusive_with.length > 0) {
    const conflictId = action.exclusive_with.find((exId) => state.completedActions.includes(exId));
    if (conflictId) {
      const conflictAction = state.repair_actions.find((a) => a.id === conflictId);
      return {
        ok: false,
        reason: `Alternatif görev ("${conflictAction?.name || conflictId}") zaten uygulandığı için bu seçenek kullanılamaz.`,
      };
    }
  }

  if (!botId) {
    return { ok: false, reason: 'Lütfen görevi atamak için bir micro-bot (SPARK, PATCH veya SCOUT) seçin.' };
  }

  const bot = state.bots.find((b) => b.id === botId);
  if (!bot) {
    return { ok: false, reason: 'Seçilen micro-bot bulunamadı.' };
  }

  if (!bot.skills.includes(action.required_skill)) {
    return {
      ok: false,
      reason: `${bot.name} bu görevi yapamaz! Gereken yetenek: ${SKILL_LABELS[action.required_skill] || action.required_skill}.`,
    };
  }

  if (action.depends_on && action.depends_on.length > 0) {
    for (const depId of action.depends_on) {
      if (!state.completedActions.includes(depId)) {
        const depAction = state.repair_actions.find((a) => a.id === depId);
        return {
          ok: false,
          reason: `Ön koşul eksik! Önce "${depAction?.name || depId}" görevi tamamlanmalıdır.`,
        };
      }
    }
  }

  if (action.required_nominal_modules && action.required_nominal_modules.length > 0) {
    const nonNominal = action.required_nominal_modules
      .map((modId) => state.modules.find((m) => m.id === modId))
      .filter((m) => m && m.status !== 'nominal');

    if (nonNominal.length > 0) {
      const names = nonNominal.map((m) => m.name).join(', ');
      return {
        ok: false,
        reason: `Son doğrulama öncesi şu modüller NOMİNAL durumda olmalıdır: ${names}.`,
      };
    }
  }

  const partsReq = action.parts_required || {};
  for (const [partId, neededQty] of Object.entries(partsReq)) {
    const item = state.inventory.find((p) => p.id === partId);
    if (!item || item.quantity < neededQty) {
      return {
        ok: false,
        reason: `Yedek parça stoku yetersiz! Gereken: ${item?.name || partId} (${neededQty} adet).`,
      };
    }
  }

  if (bot.battery_units < action.battery_cost) {
    return {
      ok: false,
      reason: `${bot.name} bataryası yetersiz! Gereken: ${action.battery_cost} birim, Kalan: ${bot.battery_units} birim (Robotlar şarj edilemez).`,
    };
  }

  if (state.resources.energy_units < action.energy_cost) {
    return {
      ok: false,
      reason: `İstasyon enerjisi yetersiz! Gereken: ${action.energy_cost} birim, Mevcut: ${state.resources.energy_units} birim.`,
    };
  }

  const oxygenCost = getActionOxygenCost(state, action);
  if (state.resources.oxygen_units - oxygenCost < 0) {
    return {
      ok: false,
      reason: `Görev süresince oksijen sıfırın altına düşüyor! Gereken O₂: ${oxygenCost}, Mevcut: ${state.resources.oxygen_units}.`,
    };
  }

  const nextElapsed = state.mission.elapsed_min + action.duration_min;
  if (nextElapsed > state.mission.departure_deadline_min) {
    return {
      ok: false,
      reason: `Bu görev 360 dakikalık son ayrılış sınırını aşıyor! (Geçen: ${state.mission.elapsed_min} dk + Görev: ${action.duration_min} dk = ${nextElapsed} dk).`,
    };
  }

  return { ok: true, action, bot, oxygenCost };
}

export function executeCommand(state, botId, actionId) {
  const check = validateCommand(state, botId, actionId);
  if (!check.ok) {
    return { ok: false, reason: check.reason, state };
  }

  const { action, oxygenCost } = check;
  const next = structuredClone(state);

  next.mission.elapsed_min += action.duration_min;
  next.resources.energy_units -= action.energy_cost;
  next.resources.oxygen_units -= oxygenCost;

  const targetBot = next.bots.find((b) => b.id === botId);
  targetBot.battery_units -= action.battery_cost;

  for (const [partId, neededQty] of Object.entries(action.parts_required || {})) {
    const part = next.inventory.find((p) => p.id === partId);
    if (part) part.quantity -= neededQty;
  }

  for (const [modId, newStatus] of Object.entries(action.module_updates || {})) {
    const mod = next.modules.find((m) => m.id === modId);
    if (mod) {
      mod.status = newStatus;
      if (newStatus === 'nominal') {
        mod.health_percent = 100;
        mod.reading = mod.nominal_reading;
        next.liveTelemetry.push({
          id: `tel_live_${next.mission.elapsed_min}_${modId}`,
          timestamp: new Date(Date.parse(next.meta.as_of) + next.mission.elapsed_min * 60000).toISOString(),
          module_id: modId,
          metric: mod.metric,
          value: mod.nominal_reading,
          unit: mod.unit,
        });
      }
    }
  }

  next.completedActions.push(action.id);
  next.actionHistory.push({
    step: next.actionHistory.length + 1,
    actionId: action.id,
    actionName: action.name,
    botId,
    botName: targetBot.name,
    durationMin: action.duration_min,
    energyCost: action.energy_cost,
    batteryCost: action.battery_cost,
    oxygenCost,
    simClockAfter: formatSimClock(next.meta.as_of, next.mission.elapsed_min),
  });

  return { ok: true, state: next, summary: next.actionHistory[next.actionHistory.length - 1] };
}

export function checkLaunchReadiness(state) {
  const reqModIds = state.launch_requirements.required_module_ids;
  const allReqModulesNominal = reqModIds.every((id) => {
    const mod = state.modules.find((m) => m.id === id);
    return mod && mod.status === 'nominal';
  });

  const reqActionsDone = state.launch_requirements.required_completed_action_ids.every((id) =>
    state.completedActions.includes(id)
  );

  const crewSafe = state.crew.every((c) => c.status === 'safe');
  const capsuleReady = state.mission.capsule_status === 'ready' && !state.mission.departed;
  const energyOk = state.resources.energy_units >= state.resources.minimum_energy_at_departure;
  const oxygenOk = state.resources.oxygen_units >= state.resources.minimum_oxygen_at_departure;
  const timeOk =
    state.mission.elapsed_min <= state.mission.departure_deadline_min &&
    state.mission.elapsed_min + state.mission.return_duration_min <= 480;

  const items = [
    {
      id: 'modules',
      label: 'Zorunlu 4 modül (Güç, Yaşam, Yönelim, Kilit) NOMİNAL',
      passed: allReqModulesNominal,
    },
    {
      id: 'verify',
      label: 'Dönüş kontrol listesi doğrulaması (verify) tamamlandı',
      passed: reqActionsDone,
    },
    {
      id: 'energy',
      label: `Asgari ayrılış enerjisi (≥ ${state.resources.minimum_energy_at_departure} birim | Mevcut: ${state.resources.energy_units})`,
      passed: energyOk,
    },
    {
      id: 'oxygen',
      label: `Asgari ayrılış oksijeni (≥ ${state.resources.minimum_oxygen_at_departure} birim | Mevcut: ${state.resources.oxygen_units})`,
      passed: oxygenOk,
    },
    {
      id: 'time',
      label: `Son ayrılış süresi (≤ 360 dk | Geçen: ${state.mission.elapsed_min} dk)`,
      passed: timeOk,
    },
    {
      id: 'crew',
      label: 'Kapsül hazır ve 4 astronot güvenli durumda',
      passed: crewSafe && (state.mission.capsule_status === 'ready'),
    },
  ];

  return {
    canLaunch: capsuleReady && allReqModulesNominal && reqActionsDone && crewSafe && energyOk && oxygenOk && timeOk,
    items,
  };
}

export function launchCapsule(state) {
  const readiness = checkLaunchReadiness(state);
  if (!readiness.canLaunch) {
    return {
      ok: false,
      reason: 'Tüm ayrılış ön koşulları sağlanmadan kapsül ayrılamaz!',
      state,
    };
  }
  const next = structuredClone(state);
  next.mission.departed = true;
  next.mission.arrival_clock = formatSimClock(
    next.meta.as_of,
    next.mission.elapsed_min + next.mission.return_duration_min
  );
  return { ok: true, state: next };
}

/**
 * Computes which altitude stage (0..5) is currently unlocked along the vertical descent shaft!
 * Stage 0: 420 -> 360 km (Stopped at scan)
 * Stage 1: 360 -> 300 km (Stopped at power_fix)
 * Stage 2: 300 -> 170 km (Mid-orbit hub: Life Support + Attitude + Optional Comms)
 * Stage 3: 170 -> 110 km (Stopped at dock_fix)
 * Stage 4: 110 -> 75 km  (Stopped at verify + Capsule Launch Gate)
 * Stage 5: 75  -> 0 km   (Atmospheric Re-entry, Aurora, Santa, Snowy Earth Landing!)
 */
export function getUnlockedStage(state) {
  if (state.mission.departed) return 5;

  const done = (id) => state.completedActions.includes(id);
  const modNominal = (id) => state.modules.find((m) => m.id === id)?.status === 'nominal';

  if (!done('scan')) return 0;
  if (!done('power_fix')) return 1;
  if (!(modNominal('life') && modNominal('attitude'))) return 2;
  if (!done('dock_fix')) return 3;
  return 4;
}

export function glitchMessage(text, isCommsNominal) {
  if (isCommsNominal) return text;
  const glitchChars = ['▓', '▒', '░', '_', '#'];
  return text
    .split('')
    .map((ch, idx) => {
      if (ch === ' ' || ch === '.') return ch;
      if ((idx * 7 + 3) % 11 < 4) {
        return glitchChars[idx % glitchChars.length];
      }
      return ch;
    })
    .join('');
}
