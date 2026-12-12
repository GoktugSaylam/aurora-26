import React from 'react';

/**
 * Clean pure-ASCII Space Station at 400 km (No emojis — 100% strict monospace alignment)
 */
export function AsciiSpaceStation() {
  return (
    <pre className="ascii-art text-xs sm:text-sm text-slate-200 leading-tight text-center">{`   +--------+--------+             |             +--------+--------+
   |  :  :  |  :  :  |      +------+------+      |  :  :  |  :  :  |
   |  :  :  |  :  :  |======|  AURORA-26  |======|  :  :  |  :  :  |
   |  :  :  |  :  :  |      +------+------+      |  :  :  |  :  :  |
   +--------+--------+             |             +--------+--------+`}</pre>
  );
}

/**
 * Small ASCII Space Pod / Capsule that rides down and up the vertical line
 */
export function AsciiPod({ descending = true }) {
  return (
    <pre className="ascii-art text-xs sm:text-sm text-white font-bold leading-tight bg-[#050814] px-2 py-0.5">{descending
      ? `  .---.
 /  o  \\
+-------+
 \\ === /
    v`
      : `    ^
  .---.
 /  o  \\
+-------+
 \\ === /`}</pre>
  );
}

/**
 * 4-Point ASCII Star (from sketch)
 */
export function AsciiStar() {
  return (
    <pre className="ascii-art text-xs sm:text-sm text-slate-400/80 leading-tight">{`     /\\
 ---(  )---
     \\/`}</pre>
  );
}

/**
 * Tilted Ringed Planet / Saturn (from sketch)
 */
export function AsciiSaturn() {
  return (
    <pre className="ascii-art text-xs sm:text-sm text-slate-300/80 leading-tight">{`   .-.
    \\  \`-.   .-----.
     \`-.  \`-(       )-.
        \`-. (   :   )  \`-.
           \`-\`-----'-.    \\
                      \`-.-'`}</pre>
  );
}

/**
 * Dome Flying Saucer / UFO (from sketch)
 */
export function AsciiUfo() {
  return (
    <pre className="ascii-art text-xs sm:text-sm text-slate-300/80 leading-tight">{`      .-----.
     /       \\
  .-'---------'-.
 (   o   o   o   )
  \`-------------'`}</pre>
  );
}

/**
 * Dual-Wing Mini Satellite (from sketch)
 */
export function AsciiSatellite() {
  return (
    <pre className="ascii-art text-xs sm:text-sm text-slate-400/85 leading-tight">{`  +----+     +----+
  | :: |-(o)-| :: |
  +----+  |  +----+
          '`}</pre>
  );
}

/**
 * Shaded Round Planet / Moon (from sketch)
 */
export function AsciiPlanet() {
  return (
    <pre className="ascii-art text-xs sm:text-sm text-slate-400/80 leading-tight">{`    .-----.
  .' .   : '.
 |  :   .  : |
  '.  :  . .'
    '-----'`}</pre>
  );
}

/**
 * Curved Earth Dome at the bottom (0 km — matches sketch "Dünya")
 */
export function AsciiEarth() {
  return (
    <pre className="ascii-art text-xs sm:text-sm text-slate-200 leading-tight text-center">{`                         \\  |  /
                          \\ | /
                           \\|/
                            v
               .------------------------- .
          .-''                              ''-.
       .-'               D U N Y A              '-.
     .'                    0  km                   '.
   .'                                                '.
  /____________________________________________________\\`}</pre>
  );
}
