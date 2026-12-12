import React, { useMemo, useState } from 'react';
import TerminalTypingGame from './TerminalTypingGame';

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Bir fiziksel mini-oyunu ortak hikaye anlatısına bağlar:
 * 1) Hikaye giriş paragrafı oyunla birlikte gösterilir.
 * 2) Oyun başarıyla bitince kısa bir yazma adımı (log komutu) açılır.
 *    promptSets/outros verilirse her ziyarette rastgele bir set seçilir.
 * 3) Komut yazılınca outro gösterilir ve onFinal çağrılır.
 * onTypo: yazma hatalarını üst bileşene (ceza hesabı) iletir.
 */
export default function StoryGameGate({ story, onFinal, onTypo, children }) {
  const [phase, setPhase] = useState('game');

  const logStory = useMemo(() => {
    const prompts = story?.promptSets?.length
      ? pickRandom(story.promptSets)
      : story?.prompts?.length
      ? story.prompts
      : ['gorev tamamlandi'];
    const outro = story?.outros?.length ? pickRandom(story.outros) : story?.outro;
    return { prompts, outro };
  }, []);

  if (phase === 'game') {
    return (
      <div className="space-y-3">
        {story?.intro && (
          <div className="p-3 border border-amber-500/30 bg-amber-950/20 space-y-1">
            {story.chapter && (
              <div className="text-[10px] tracking-[0.25em] text-amber-300">{story.chapter}</div>
            )}
            <p className="text-[11px] leading-relaxed text-amber-100/90">{story.intro}</p>
          </div>
        )}
        {React.cloneElement(children, { onSuccess: () => setPhase('log') })}
      </div>
    );
  }

  return (
    <TerminalTypingGame
      story={logStory}
      onTypo={onTypo}
      onSuccess={onFinal}
    />
  );
}
