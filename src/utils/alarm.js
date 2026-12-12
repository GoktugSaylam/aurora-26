let audioEl = null;
let stopTimer = null;

/**
 * Kritik alarm jingle'ı (Noel çanları). Kısa çalar ve kendini durdurur.
 * Tarayıcı otomatik oynatma politikası engellerse sessizce vazgeçer.
 */
export function playJingleAlarm(volume = 0.45, maxMs = 3200) {
  try {
    if (!audioEl) {
      audioEl = new Audio('/jingle-alarm.mp3');
      audioEl.preload = 'auto';
    }
    audioEl.volume = volume;
    audioEl.currentTime = 0;
    const p = audioEl.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
    if (stopTimer) clearTimeout(stopTimer);
    stopTimer = setTimeout(() => {
      try {
        audioEl.pause();
        audioEl.currentTime = 0;
      } catch {}
    }, maxMs);
  } catch {}
}
