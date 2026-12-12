import React, { useEffect, useRef, useState } from 'react';

const DEFAULT_PROMPTS = ['sistemler nominal rota dunya', 'aurora eve donus onaylandi'];

function normalizeAsciiChar(ch) {
  const map = {
    ı: 'i', İ: 'i', I: 'i', ğ: 'g', Ğ: 'g', ü: 'u', Ü: 'u',
    ş: 's', Ş: 's', ö: 'o', Ö: 'o', ç: 'c', Ç: 'c',
  };
  return (map[ch] || ch).toLowerCase();
}

/**
 * Story-driven terminal typing mini-game.
 * story = { chapter, intro, prompts[], outro }
 */
export default function TerminalTypingGame({ story, onSuccess, onTypo }) {
  const prompts = story?.prompts?.length ? story.prompts : DEFAULT_PROMPTS;
  const promptsRef = useRef(prompts);
  promptsRef.current = prompts;

  const [roundIdx, setRoundIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [wpm, setWpm] = useState(0);
  const [typos, setTypos] = useState(0);
  const [won, setWon] = useState(false);

  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const onTypoRef = useRef(onTypo);
  onTypoRef.current = onTypo;

  const roundRef = useRef(0);
  const typedRef = useRef('');
  const typosRef = useRef(0);
  const transitioningRef = useRef(false);
  const startTsRef = useRef(null);
  const totalCorrectCharsRef = useRef(0);

  const safeRoundIdx = Math.min(roundIdx, prompts.length - 1);
  const target = prompts[safeRoundIdx];

  useEffect(() => {
    function onKeyDown(e) {
      if (transitioningRef.current) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === 'Escape') return;

      const list = promptsRef.current;
      const currentTarget = list[roundRef.current];
      if (!currentTarget) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        typedRef.current = typedRef.current.slice(0, -1);
        setTyped(typedRef.current);
        return;
      }

      if (e.key.length === 1) {
        e.preventDefault();
        if (!startTsRef.current) startTsRef.current = performance.now();
        if (typedRef.current.length >= currentTarget.length) return;

        const normalizedChar = normalizeAsciiChar(e.key);
        // Fiziksel oyundan yazma fazına geçişte gelen (önceki mini-oyundan kalan)
        // SPACE basışlarını yut — komutlar asla boşlukla başlamaz.
        if (normalizedChar === ' ' && typedRef.current.trim() === '') {
          return;
        }
        if (normalizedChar !== currentTarget[typedRef.current.length]) {
          typosRef.current += 1;
          setTypos(typosRef.current);
          onTypoRef.current?.();
        }

        const next = typedRef.current + normalizedChar;
        typedRef.current = next;
        setTyped(next);

        const elapsedMin = Math.max(0.01, (performance.now() - startTsRef.current) / 60000);
        const correctInRound = next.split('').filter((c, i) => c === currentTarget[i]).length;
        setWpm(Math.round((totalCorrectCharsRef.current + correctInRound) / 5 / elapsedMin));

        if (next === currentTarget) {
          transitioningRef.current = true;
          if (roundRef.current + 1 < list.length) {
            totalCorrectCharsRef.current += currentTarget.length;
            setTimeout(() => {
              roundRef.current += 1;
              typedRef.current = '';
              setRoundIdx(roundRef.current);
              setTyped('');
              transitioningRef.current = false;
            }, 220);
          } else {
            setWon(true);
            setTimeout(() => onSuccessRef.current?.(), story?.outro ? 1600 : 550);
          }
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const hasTypo = typed.split('').some((c, i) => c !== target[i]);

  return (
    <div className="space-y-3 select-none">
      {story?.intro && (
        <div className="p-3 border border-amber-500/30 bg-amber-950/20 space-y-1">
          {story.chapter && (
            <div className="text-[10px] tracking-[0.25em] text-amber-300">{story.chapter}</div>
          )}
          <p className="text-[11px] leading-relaxed text-amber-100/90">{story.intro}</p>
        </div>
      )}

      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>
          KOMUT {safeRoundIdx + 1}/{prompts.length}
          {typos > 0 && (
            <span className="ml-2 text-red-400 font-bold">⚠ CEZA +{typos} dk</span>
          )}
        </span>
        <span className="text-cyan-300 font-bold">{wpm} WPM</span>
      </div>

      <div className="p-4 bg-[#040712] border border-slate-800 space-y-3">
        <div className="text-[10px] text-slate-500 tracking-wider">
          &gt; KOMUTU KLAVYEDEN YAZIN:
        </div>

        <div className="text-base sm:text-lg leading-relaxed tracking-wide font-bold break-words">
          {target.split('').map((expectedChar, idx) => {
            const isTyped = idx < typed.length;
            const isCurrent = idx === typed.length;
            const isCorrect = isTyped && typed[idx] === expectedChar;
            let cls = 'text-slate-600';
            if (isTyped) cls = isCorrect ? 'text-emerald-400' : 'text-red-300 bg-red-500/35 underline';
            return (
              <span
                key={idx}
                className={`relative ${cls} ${isCurrent ? 'border-l-2 border-cyan-300 animate-pulse' : ''}`}
              >
                {expectedChar}
              </span>
            );
          })}
        </div>

        {hasTypo && (
          <div className="text-[11px] text-red-400">⚠ Hatalı harf var — [Backspace] ile düzeltin.</div>
        )}

        {won && (
          <div className="text-xs text-emerald-400 font-bold">
            ✓ {story?.outro || 'TÜM KOMUTLAR DOĞRULANDI!'}
          </div>
        )}
      </div>

      <div className="text-[11px] text-slate-500 text-center">
        Doğrudan klavyeden yazın (Türkçe karakter ve büyük/küçük harf otomatik algılanır).
      </div>
    </div>
  );
}
