const SVG_NS = "http://www.w3.org/2000/svg";

const FIRE_COLORS = ["#fff3c4", "#ffd24a", "#ff9a1f", "#ff5a1f", "#ff2d2d"];
const STORM_COLORS = ["#ffffff", "#dbe6ff", "#a9c2ff", "#7d9dff"];
const SPARKLE_COLORS = ["#ffffff", "#ffd6f0", "#ff9ad5", "#e0b8ff", "#fff0a8"];

const isOn = (attribute) =>
  document.documentElement.getAttribute(attribute) === "on";

const place = (element, x, y, lifetime) => {
  element.style.left = `${x}px`;
  element.style.top = `${y}px`;
  document.body.appendChild(element);
  window.setTimeout(() => element.remove(), lifetime);
};

const spawnFlash = (x, y, modifier = "") => {
  const flash = document.createElement("span");
  flash.className = `fx-flash ${modifier}`.trim();
  place(flash, x, y, 500);
};

const NO_EFFECT_TARGETS =
  "input, textarea, select, option, [contenteditable='true'], [contenteditable='']";

/* ---------- Underwater: realistic breath bubble stream ---------- */

const spawnBubbles = (x, y) => {
  const count = 34;

  // Soft underwater pressure ripple at the exhale point
  const ripple = document.createElement("span");
  Object.assign(ripple.style, {
    position: "fixed",
    zIndex: "4500",
    width: "20px",
    height: "20px",
    marginLeft: "-10px",
    marginTop: "-10px",
    borderRadius: "50%",
    border: "1.5px solid rgba(224, 242, 254, 0.75)",
    boxShadow: "0 0 10px rgba(125, 211, 252, 0.45)",
    pointerEvents: "none",
  });
  place(ripple, x, y, 420);
  ripple.animate(
    [
      { opacity: 0.75, transform: "scale(0.4)" },
      { opacity: 0, transform: "scale(2.4)" },
    ],
    { duration: 380, easing: "ease-out", fill: "forwards" }
  );

  // Release a continuous breath stream over ~460ms
  for (let i = 0; i < count; i += 1) {
    const progress = i / count;
    // Slight initial puff, then steady stream, then trailing micro-bubbles
    const delay = i * 13 + Math.random() * 24;

    window.setTimeout(() => {
      const isMicro = i > count * 0.65 || Math.random() < 0.42;
      const size = isMicro
        ? 4 + Math.random() * 5.5
        : 10 + Math.random() * 13;

      // Slight horizontal spread at the mouth/release point
      const startX = x + (Math.random() - 0.5) * (isMicro ? 16 : 22);
      const startY = y + (Math.random() - 0.5) * 10;

      // Larger bubbles rise faster; all sway side-to-side as they ascend
      const rise = isMicro
        ? 180 + Math.random() * 190
        : 280 + Math.random() * 240;
      const drift = (Math.random() - 0.5) * 24;
      const sway = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 10);
      const duration = isMicro
        ? 1100 + Math.random() * 700
        : 950 + Math.random() * 550;

      const bubble = document.createElement("span");
      Object.assign(bubble.style, {
        position: "fixed",
        zIndex: "4500",
        width: `${size}px`,
        height: `${size}px`,
        marginLeft: `${-size / 2}px`,
        marginTop: `${-size / 2}px`,
        borderRadius: "50%",
        background:
          "radial-gradient(circle at 30% 26%, rgba(255, 255, 255, 0.96) 0%, rgba(224, 242, 254, 0.55) 22%, rgba(125, 211, 252, 0.16) 58%, rgba(224, 242, 254, 0.52) 92%, rgba(255, 255, 255, 0.85) 100%)",
        border: isMicro
          ? "1px solid rgba(255, 255, 255, 0.72)"
          : "1.2px solid rgba(255, 255, 255, 0.85)",
        boxShadow:
          "inset -2px -2px 4px rgba(14, 116, 144, 0.28), 0 0 6px rgba(186, 230, 253, 0.45)",
        pointerEvents: "none",
      });

      place(bubble, startX, startY, duration + 120);

      // Realistic underwater wobble: slight horizontal squash + S-curve ascent + expansion
      bubble.animate(
        [
          {
            opacity: 0,
            transform: "translate(0px, 0px) scale(0.35, 0.35)",
            offset: 0,
          },
          {
            opacity: 0.92,
            transform: `translate(${drift * 0.22 + sway}px, ${-rise * 0.22}px) scale(1.06, 0.92)`,
            offset: 0.2,
          },
          {
            opacity: 0.95,
            transform: `translate(${drift * 0.55 - sway * 0.8}px, ${-rise * 0.52}px) scale(0.96, 1.06)`,
            offset: 0.52,
          },
          {
            opacity: 0.82,
            transform: `translate(${drift * 0.84 + sway * 0.6}px, ${-rise * 0.82}px) scale(1.12, 0.96)`,
            offset: 0.82,
          },
          {
            opacity: 0,
            transform: `translate(${drift}px, ${-rise}px) scale(1.22, 1.12)`,
            offset: 1,
          },
        ],
        {
          duration,
          easing: "cubic-bezier(0.22, 0.55, 0.32, 1)",
          fill: "forwards",
        }
      );
    }, delay);
  }
};

function spawnVoilaBurst(x, y) {
  const dir = Math.random() < 0.5 ? 1 : -1; // tilts right or left

  // 1. 3D animated kraft-paper Voilà grocery bag (matching reference photo)
  const bag = document.createElement('div');
  bag.style.cssText = `
    position:fixed; left:${x}px; top:${y}px; z-index:4506; pointer-events:none;
    width:92px; height:98px;
    transform-origin:50% 50%;
    filter:drop-shadow(0 10px 18px rgba(45, 28, 12, 0.38));
  `;

  bag.innerHTML = `
    <svg width="92" height="98" viewBox="0 0 92 98">
      <defs>
        <linearGradient id="kraftF" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e3be8a"/>
          <stop offset="55%" stop-color="#cfa26b"/>
          <stop offset="100%" stop-color="#b5864f"/>
        </linearGradient>
        <linearGradient id="kraftS" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#9e713d"/>
          <stop offset="100%" stop-color="#7c5529"/>
        </linearGradient>
      </defs>
      <!-- 3D dark inner mouth -->
      <polygon points="10,12 74,12 84,18 18,18" fill="#6b4720"/>
      <!-- 3D right gusset side -->
      <polygon points="74,12 84,18 82,92 72,88" fill="url(#kraftS)"/>
      <!-- Front kraft paper face -->
      <polygon points="10,12 74,12 72,88 12,88" fill="url(#kraftF)" stroke="#8c6233" stroke-width="0.9"/>
      <!-- Horizontal fold crease -->
      <line x1="11" y1="54" x2="73" y2="54" stroke="#9e713d" stroke-width="0.8" opacity="0.55"/>
      <!-- Scattered deep-teal oval pattern (just like the real Voilà bag) -->
      <g fill="#1c6758">
        <ellipse cx="20" cy="22" rx="4.5" ry="2" transform="rotate(-35 20 22)"/>
        <ellipse cx="34" cy="20" rx="4.5" ry="2" transform="rotate(28 34 20)"/>
        <ellipse cx="50" cy="24" rx="4.5" ry="2" transform="rotate(-22 50 24)"/>
        <ellipse cx="64" cy="21" rx="4.5" ry="2" transform="rotate(40 64 21)"/>
        <ellipse cx="24" cy="36" rx="4.5" ry="2" transform="rotate(32 24 36)"/>
        <ellipse cx="62" cy="36" rx="4.5" ry="2" transform="rotate(-38 62 36)"/>
        <ellipse cx="18" cy="66" rx="4.5" ry="2" transform="rotate(-28 18 66)"/>
        <ellipse cx="32" cy="76" rx="4.5" ry="2" transform="rotate(24 32 76)"/>
        <ellipse cx="48" cy="70" rx="4.5" ry="2" transform="rotate(-32 48 70)"/>
        <ellipse cx="63" cy="78" rx="4.5" ry="2" transform="rotate(36 63 78)"/>
        <ellipse cx="20" cy="81" rx="4" ry="1.8" transform="rotate(18 20 81)"/>
        <ellipse cx="56" cy="82" rx="4" ry="1.8" transform="rotate(-15 56 82)"/>
      </g>
      <!-- Bold teal "voilà" logo -->
      <text x="42" y="55" text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="900" font-size="16" fill="#1c6758" letter-spacing="-0.4">voilà</text>
    </svg>
  `;

  document.body.appendChild(bag);
  bag.animate(
    [
      { opacity: 0, transform: 'translate(-50%, -50%) perspective(600px) rotateX(24deg) rotateZ(0deg) scale(0.4)' },
      { opacity: 1, transform: `translate(-50%, -62%) perspective(600px) rotateX(10deg) rotateZ(${dir * 18}deg) scale(1.06)`, offset: 0.2 },
      { opacity: 1, transform: `translate(-50%, -68%) perspective(600px) rotateX(-16deg) rotateZ(${dir * 148}deg) scale(1.02)`, offset: 0.5 },
      { opacity: 1, transform: `translate(-50%, -64%) perspective(600px) rotateX(-12deg) rotateZ(${dir * 162}deg) scale(1)`, offset: 0.72 },
      { opacity: 0, transform: `translate(-50%, -82%) perspective(600px) rotateX(-20deg) rotateZ(${dir * 165}deg) scale(0.85)` }
    ],
    { duration: 1450, easing: 'cubic-bezier(0.2, 0.85, 0.3, 1)', fill: 'forwards' }
  );
  setTimeout(() => bag.remove(), 1500);

  // 2. Groceries spilling & tumbling downward out of the tilted bag
  const groceries = ['🍊', '🍎', '🥑', '🥖', '🥬', '🥛', '🧀', '🍓', '🥦', '🍋', '🍇', '🥕'];
  for (let i = 0; i < 14; i++) {
    const item = document.createElement('div');
    const spreadX = dir * (20 + Math.random() * 115) + (Math.random() - 0.5) * 70;
    const fallY = 110 + Math.random() * 150;
    const spin = dir * (160 + Math.random() * 320);
    const delay = 220 + Math.random() * 340; // spills right as bag tips upside-down
    const dur = 850 + Math.random() * 380;

    item.textContent = groceries[i % groceries.length];
    item.style.cssText = `
      position:fixed; left:${x}px; top:${y - 8}px; z-index:4505; pointer-events:none;
      font-size:${20 + Math.random() * 10}px;
      filter:drop-shadow(0 4px 6px rgba(30, 20, 10, 0.32));
    `;
    document.body.appendChild(item);
    item.animate(
      [
        { opacity: 0, transform: 'translate(-50%, -50%) perspective(500px) rotateX(0deg) rotateZ(0deg) scale(0.3)' },
        { opacity: 1, transform: `translate(calc(-50% + ${spreadX * 0.38}px), calc(-50% + ${fallY * 0.22}px)) perspective(500px) rotateX(120deg) rotateZ(${spin * 0.35}deg) scale(1.12)`, offset: 0.28 },
        { opacity: 1, transform: `translate(calc(-50% + ${spreadX * 0.78}px), calc(-50% + ${fallY * 0.72}px)) perspective(500px) rotateX(260deg) rotateZ(${spin * 0.75}deg) scale(1)`, offset: 0.75 },
        { opacity: 0, transform: `translate(calc(-50% + ${spreadX}px), calc(-50% + ${fallY}px)) perspective(500px) rotateX(360deg) rotateZ(${spin}deg) scale(0.75)` }
      ],
      {
        duration: dur,
        delay,
        easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
        fill: 'forwards'
      }
    );
    setTimeout(() => item.remove(), delay + dur + 80);
  }
}

/* ---------- Space: 3D-animated tumbling cratered asteroids with glowing trails ---------- */

function spawnAsteroids(x, y) {
  const count = 9;

  for (let i = 0; i < count; i++) {
    const size = 30 + Math.random() * 34;
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const dist = 190 + Math.random() * 290;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const deg = (angle * 180) / Math.PI;
    const spin = (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 360);
    const rx = (Math.random() - 0.5) * 2;
    const ry = (Math.random() - 0.5) * 2;
    const dur = 1050 + Math.random() * 650;
    const gradId = `ast3d-${Date.now()}-${i}`;

    // Outer wrapper moves in 3D space and aligns the fiery trail
    const wrap = document.createElement("div");
    wrap.style.cssText = `
      position:fixed; left:${x}px; top:${y}px; z-index:4502; pointer-events:none;
      width:${size}px; height:${size}px;
      transform-style:preserve-3d;
    `;

    // Glowing fiery re-entry / stardust tail behind the asteroid
    const tail = document.createElement("div");
    tail.style.cssText = `
      position:absolute; top:50%; right:50%;
      width:${size * 2.4}px; height:${size * 0.42}px;
      margin-top:${-size * 0.21}px;
      transform-origin:100% 50%;
      transform:rotate(${deg}deg);
      border-radius:999px;
      background:linear-gradient(90deg, transparent, rgba(56,189,248,0.25) 35%, rgba(251,146,60,0.65) 78%, rgba(254,240,138,0.9));
      filter:blur(2px);
    `;
    wrap.appendChild(tail);

    // 3D-shaded cratered rocky asteroid body
    const rock = document.createElement("div");
    rock.style.cssText = `
      position:relative; width:100%; height:100%;
      filter:drop-shadow(0 6px 12px rgba(0, 0, 0, 0.7)) drop-shadow(0 0 8px rgba(251, 146, 60, 0.45));
    `;
    rock.innerHTML = `
      <svg width="${size}" height="${size}" viewBox="0 0 56 56">
        <defs>
          <radialGradient id="${gradId}" cx="30%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#e5e7eb"/>
            <stop offset="32%" stop-color="#9ca3af"/>
            <stop offset="68%" stop-color="#4b5563"/>
            <stop offset="100%" stop-color="#111827"/>
          </radialGradient>
        </defs>
        <polygon points="16,4 37,2 51,14 54,34 42,50 22,54 7,42 3,21" fill="url(#${gradId})" stroke="#1f2937" stroke-width="1.4"/>
        <!-- 3D rock facets -->
        <polygon points="16,4 37,2 30,22 12,18" fill="#ffffff" opacity="0.16"/>
        <polygon points="51,14 54,34 42,50 32,32" fill="#000000" opacity="0.28"/>
        <!-- Shadowed craters with sunlit rims -->
        <circle cx="19" cy="21" r="6" fill="#1f2937" stroke="#d1d5db" stroke-width="0.9" stroke-opacity="0.45"/>
        <circle cx="36" cy="31" r="7.5" fill="#111827" stroke="#9ca3af" stroke-width="1" stroke-opacity="0.4"/>
        <circle cx="25" cy="40" r="4" fill="#1f2937" stroke="#d1d5db" stroke-width="0.7" stroke-opacity="0.35"/>
        <circle cx="33" cy="14" r="3.2" fill="#374151" stroke="#f3f4f6" stroke-width="0.7" stroke-opacity="0.45"/>
      </svg>
    `;
    wrap.appendChild(rock);
    document.body.appendChild(wrap);

    // 3D fly-out trajectory (small & distant -> rushes toward camera)
    wrap.animate(
      [
        { opacity: 0, transform: "translate(-50%, -50%) perspective(700px) translate3d(0px, 0px, -220px) scale(0.22)" },
        { opacity: 1, transform: `translate(calc(-50% + ${dx * 0.25}px), calc(-50% + ${dy * 0.25}px)) perspective(700px) translate3d(0px, 0px, 0px) scale(0.95)`, offset: 0.22 },
        { opacity: 0.95, transform: `translate(calc(-50% + ${dx * 0.72}px), calc(-50% + ${dy * 0.72}px)) perspective(700px) translate3d(0px, 0px, 140px) scale(1.38)`, offset: 0.74 },
        { opacity: 0, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) perspective(700px) translate3d(0px, 0px, 240px) scale(1.65)` }
      ],
      { duration: dur, delay: i * 28, easing: "cubic-bezier(0.16, 0.76, 0.3, 1)", fill: "forwards" }
    );

    // Continuous 3D rock tumbling on X, Y, and Z axes
    rock.animate(
      [
        { transform: "perspective(500px) rotate3d(1, 1, 0.5, 0deg)" },
        { transform: `perspective(500px) rotate3d(${rx.toFixed(2)}, ${ry.toFixed(2)}, 1, ${spin}deg)` }
      ],
      { duration: dur, delay: i * 28, easing: "linear", fill: "forwards" }
    );

    setTimeout(() => wrap.remove(), dur + 320);
  }

  // Glowing 3D stardust & rocky debris sparks
  for (let i = 0; i < 18; i++) {
    const chip = document.createElement("span");
    const size = 3 + Math.random() * 4.5;
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 190;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const dur = 700 + Math.random() * 500;

    chip.style.cssText = `
      position:fixed; left:${x}px; top:${y}px; z-index:4501; pointer-events:none;
      width:${size}px; height:${size}px; border-radius:50%;
      background:${i % 3 === 0 ? "#fde047" : i % 3 === 1 ? "#38bdf8" : "#cbd5e1"};
      box-shadow:0 0 8px ${i % 3 === 0 ? "rgba(251,146,60,0.85)" : "rgba(56,189,248,0.8)"};
    `;
    document.body.appendChild(chip);
    chip.animate(
      [
        { opacity: 1, transform: "translate(-50%, -50%) scale(0.6)" },
        { opacity: 0, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.4)` }
      ],
      { duration: dur, easing: "ease-out", fill: "forwards" }
    );
    setTimeout(() => chip.remove(), dur + 80);
  }
}

// Pure wind gust of snow (no flash, no streaks, no shockwave)
function spawnSnowballs(x, y) {
  const dir = Math.random() < 0.5 ? -1 : 1;

  for (let i = 0; i < 65; i++) {
    const flake = document.createElement("div");
    const isPuff = i % 7 === 0;
    const isCrystal = i % 4 === 0 && !isPuff;
    const size = isPuff
      ? 20 + Math.random() * 24
      : isCrystal
      ? 14 + Math.random() * 10
      : 5 + Math.random() * 8;

    const startX = x + (Math.random() - 0.5) * 160 - dir * 90;
    const startY = y + (Math.random() - 0.5) * 240;
    const dx = dir * (320 + Math.random() * 480);
    const dy = 50 + Math.random() * 220 + (Math.random() - 0.5) * 90;
    const spin = dir * (180 + Math.random() * 360);
    const dur = 1050 + Math.random() * 700;

    if (isCrystal) {
      flake.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"><line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="4.9" y1="4.9" x2="19.1" y2="19.1"/><line x1="19.1" y1="4.9" x2="4.9" y2="19.1"/></svg>`;
      flake.style.cssText = `
        position:fixed; left:${startX}px; top:${startY}px;
        width:${size}px; height:${size}px; z-index:4502; pointer-events:none;
        filter:drop-shadow(0 1px 3px rgba(15, 45, 85, 0.5));
      `;
    } else {
      flake.style.cssText = `
        position:fixed; left:${startX}px; top:${startY}px;
        width:${size}px; height:${size}px; z-index:4501; pointer-events:none;
        border-radius:50%;
        background:${
          isPuff
            ? "radial-gradient(circle, rgba(255,255,255,0.6) 0%, rgba(224,242,254,0.22) 55%, transparent 100%)"
            : "radial-gradient(circle, #ffffff 40%, #bae6fd 85%, transparent 100%)"
        };
        box-shadow:${
          isPuff ? "none" : "0 1px 3px rgba(15, 45, 85, 0.4)"
        };
      `;
    }

    document.body.appendChild(flake);
    flake.animate(
      [
        { opacity: 0, transform: "translate(0, 0) rotate(0deg) scale(0.5)" },
        {
          opacity: isPuff ? 0.65 : 1,
          transform: `translate(${dx * 0.3}px, ${dy * 0.25}px) rotate(${spin * 0.35}deg) scale(1.1)`,
          offset: 0.22,
        },
        {
          opacity: 0,
          transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(${isPuff ? 1.8 : 0.45})`,
        },
      ],
      {
        duration: dur,
        delay: Math.random() * 200,
        easing: "cubic-bezier(0.14, 0.75, 0.25, 1)",
        fill: "forwards",
      }
    );
    setTimeout(() => flake.remove(), dur + 260);
  }
}

/* ---------- Volcano: realistic flickering flames & scorching burn ---------- */

const FLAME_PATH =
  "M16 32 C7 32 3 25 5 17 C6 12 10 9 11 4 C14 7 15 11 15 13 C18 9 19 4 17 0 C23 5 27 12 26 20 C25 27 22 32 16 32 Z";

const spawnVolcanoEruption = (x, y) => {
  // Brief intense heat flash across the viewport
  const heat = document.createElement("div");
  Object.assign(heat.style, {
    position: "fixed",
    inset: "0",
    zIndex: "4400",
    pointerEvents: "none",
    background:
      "radial-gradient(circle at 50% 60%, rgba(255, 95, 10, 0.16) 0%, rgba(160, 18, 0, 0.12) 65%, transparent 100%)",
  });
  document.body.appendChild(heat);
  heat.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 380,
    easing: "ease-out",
    fill: "forwards",
  });
  window.setTimeout(() => heat.remove(), 420);

  // Sharp, flickering SVG flame tongues licking upward
  for (let i = 0; i < 16; i += 1) {
    const delay = i * 22 + Math.random() * 20;

    window.setTimeout(() => {
      const w = 20 + Math.random() * 26;
      const h = w * (1.35 + Math.random() * 0.45);
      const startX = x + (Math.random() - 0.5) * 42;
      const startY = y + (Math.random() - 0.5) * 14;
      const rise = 65 + Math.random() * 115;
      const sway = (Math.random() - 0.5) * 32;
      const tilt = (Math.random() - 0.5) * 18;
      const duration = 520 + Math.random() * 320;
      const gradId = `fg-${Date.now()}-${i}`;

      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 32 34");
      Object.assign(svg.style, {
        position: "fixed",
        zIndex: "4500",
        width: `${w}px`,
        height: `${h}px`,
        marginLeft: `${-w / 2}px`,
        marginTop: `${-h * 0.75}px`,
        pointerEvents: "none",
        filter: "drop-shadow(0 0 8px rgba(255, 80, 0, 0.85))",
      });

      svg.innerHTML =
        `<defs><linearGradient id="${gradId}" x1="0" y1="1" x2="0" y2="0">` +
        `<stop offset="0%" stop-color="#fff9d6"/>` +
        `<stop offset="28%" stop-color="#ffbe2e"/>` +
        `<stop offset="68%" stop-color="#ff5500"/>` +
        `<stop offset="100%" stop-color="#b91c00" stop-opacity="0.15"/>` +
        `</linearGradient></defs>` +
        `<path d="${FLAME_PATH}" fill="url(#${gradId})"/>`;

      place(svg, startX, startY, duration + 100);

      svg.animate(
        [
          { opacity: 0, transform: `translate(0px, 8px) scale(0.35, 0.4) rotate(${tilt}deg)`, offset: 0 },
          { opacity: 0.96, transform: `translate(${sway * 0.3}px, ${-rise * 0.25}px) scale(1.08, 1.15) rotate(${-tilt * 0.6}deg)`, offset: 0.25 },
          { opacity: 0.82, transform: `translate(${-sway * 0.25}px, ${-rise * 0.65}px) scale(0.82, 1.32) rotate(${tilt * 0.8}deg)`, offset: 0.65 },
          { opacity: 0, transform: `translate(${sway * 0.5}px, ${-rise}px) scale(0.3, 1.45) rotate(${-tilt}deg)`, offset: 1 },
        ],
        { duration, easing: "cubic-bezier(0.22, 0.61, 0.36, 1)", fill: "forwards" }
      );
    }, delay);
  }

  // Rising hot ash & glowing ember sparks
  for (let i = 0; i < 20; i += 1) {
    const size = 2.5 + Math.random() * 4;
    const color = FIRE_COLORS[Math.floor(Math.random() * FIRE_COLORS.length)];
    const rise = 120 + Math.random() * 200;
    const drift = (Math.random() - 0.5) * 110;
    const duration = 700 + Math.random() * 550;

    const ember = document.createElement("span");
    Object.assign(ember.style, {
      position: "fixed",
      zIndex: "4501",
      width: `${size}px`,
      height: `${size}px`,
      marginLeft: `${-size / 2}px`,
      marginTop: `${-size / 2}px`,
      borderRadius: "50%",
      background: color,
      boxShadow: `0 0 8px ${color}`,
      pointerEvents: "none",
    });

    place(ember, x + (Math.random() - 0.5) * 32, y, duration + 120);

    ember.animate(
      [
        { opacity: 1, transform: "translate(0px, 0px) scale(1)", offset: 0 },
        { opacity: 0.9, transform: `translate(${drift * 0.6}px, ${-rise * 0.55}px) scale(0.8)`, offset: 0.55 },
        { opacity: 0, transform: `translate(${drift}px, ${-rise}px) scale(0.2)`, offset: 1 },
      ],
      { duration, easing: "ease-out", fill: "forwards" }
    );
  }
};

/* ---------- Thunderstorm: lightning strike ---------- */

const jaggedPoints = (x1, y1, x2, y2, segments, jitter) => {
  const points = [[x1, y1]];

  for (let i = 1; i < segments; i += 1) {
    const t = i / segments;

    points.push([
      x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
      y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter * 0.3,
    ]);
  }

  points.push([x2, y2]);

  return points;
};

const toPath = (points) =>
  points
    .map(
      ([px, py], index) =>
        `${index ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`
    )
    .join(" ");

const spawnLightning = (x, y) => {
  const width = window.innerWidth;
  const height = window.innerHeight;

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "fx-lightning");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio", "none");

  const main = jaggedPoints(
    x + (Math.random() - 0.5) * 220,
    0,
    x,
    y,
    Math.max(8, Math.round(y / 40)),
    50
  );

  const bolts = [main];

  for (let i = 0; i < 2; i += 1) {
    const start = main[Math.floor(main.length * (0.25 + Math.random() * 0.5))];
    const direction = Math.random() < 0.5 ? -1 : 1;

    bolts.push(
      jaggedPoints(
        start[0],
        start[1],
        start[0] + direction * (40 + Math.random() * 90),
        start[1] + 60 + Math.random() * 100,
        5,
        24
      )
    );
  }

  bolts.forEach((points, index) => {
    const d = toPath(points);
    const isMain = index === 0;

    const glow = document.createElementNS(SVG_NS, "path");
    glow.setAttribute("d", d);
    glow.setAttribute("fill", "none");
    glow.setAttribute("stroke", "rgba(140, 170, 255, 0.55)");
    glow.setAttribute("stroke-width", isMain ? "8" : "5");
    glow.setAttribute("stroke-linejoin", "round");
    glow.setAttribute("stroke-linecap", "round");

    const core = document.createElementNS(SVG_NS, "path");
    core.setAttribute("d", d);
    core.setAttribute("fill", "none");
    core.setAttribute("stroke", "#ffffff");
    core.setAttribute("stroke-width", isMain ? "2.5" : "1.5");
    core.setAttribute("stroke-linejoin", "round");
    core.setAttribute("stroke-linecap", "round");

    svg.appendChild(glow);
    svg.appendChild(core);
  });

  document.body.appendChild(svg);
  window.setTimeout(() => svg.remove(), 800);

  const screen = document.createElement("div");
  screen.className = "fx-storm-flash";
  document.body.appendChild(screen);
  window.setTimeout(() => screen.remove(), 450);

  spawnFlash(x, y, "fx-flash--storm");

  for (let i = 0; i < 10; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 20 + Math.random() * 50;
    const size = 2 + Math.random() * 3;
    const color = STORM_COLORS[Math.floor(Math.random() * STORM_COLORS.length)];
    const spark = document.createElement("span");

    spark.className = "fx-spark";
    spark.style.width = `${size}px`;
    spark.style.height = `${size}px`;
    spark.style.marginLeft = `${-size / 2}px`;
    spark.style.marginTop = `${-size / 2}px`;
    spark.style.background = color;
    spark.style.boxShadow = `0 0 8px ${color}`;
    spark.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    spark.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
    spark.style.setProperty("--fall", `${10 + Math.random() * 20}px`);
    spark.style.animationDuration = `${0.4 + Math.random() * 0.4}s`;

    place(spark, x, y, 1000);
  }
};

/* ---------- Fairy land: floating glowing hearts ---------- */

const HEART_COLORS = [
  { main: "#ff4d8d", hi: "#ffd1e3" },
  { main: "#f472b6", hi: "#fce7f3" },
  { main: "#e879f9", hi: "#fae8ff" },
  { main: "#fb7185", hi: "#ffe4e6" },
  { main: "#ec4899", hi: "#fbcfe8" },
];

const HEART_PATH =
  "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

const spawnSparkles = (x, y) => {
  spawnFlash(x, y, "fx-flash--fairy");

  for (let i = 0; i < 16; i += 1) {
    const delay = i * 18;

    window.setTimeout(() => {
      const size = 18 + Math.random() * 18;
      const palette =
        HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)];
      const spreadX = (Math.random() - 0.5) * 140;
      const rise = 90 + Math.random() * 140;
      const sway = (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 16);
      const tilt = (Math.random() - 0.5) * 28;
      const duration = 1100 + Math.random() * 600;
      const gradId = `hg-${Date.now()}-${i}`;

      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      Object.assign(svg.style, {
        position: "fixed",
        zIndex: "4500",
        width: `${size}px`,
        height: `${size}px`,
        marginLeft: `${-size / 2}px`,
        marginTop: `${-size / 2}px`,
        pointerEvents: "none",
        filter: `drop-shadow(0 0 8px ${palette.main})`,
      });

      svg.innerHTML =
        `<defs><radialGradient id="${gradId}" cx="35%" cy="30%" r="70%">` +
        `<stop offset="0%" stop-color="${palette.hi}"/>` +
        `<stop offset="55%" stop-color="${palette.main}"/>` +
        `<stop offset="100%" stop-color="${palette.main}" stop-opacity="0.9"/>` +
        `</radialGradient></defs>` +
        `<path d="${HEART_PATH}" fill="url(#${gradId})"/>`;

      place(svg, x, y, duration + 120);

      svg.animate(
        [
          {
            opacity: 0,
            transform: `translate(0px, 4px) scale(0.25) rotate(${tilt}deg)`,
            offset: 0,
          },
          {
            opacity: 1,
            transform: `translate(${spreadX * 0.35 + sway}px, ${-rise * 0.3}px) scale(1.12) rotate(${-tilt * 0.5}deg)`,
            offset: 0.25,
          },
          {
            opacity: 0.92,
            transform: `translate(${spreadX * 0.72 - sway * 0.7}px, ${-rise * 0.68}px) scale(1) rotate(${tilt * 0.6}deg)`,
            offset: 0.68,
          },
          {
            opacity: 0,
            transform: `translate(${spreadX}px, ${-rise}px) scale(0.65) rotate(${-tilt}deg)`,
            offset: 1,
          },
        ],
        {
          duration,
          easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
          fill: "forwards",
        }
      );
    }, delay);
  }
};

/* ---------- Christmas: realistic Disney-style pop-up gift box (true alpha) ---------- */

const CONFETTI_COLORS = [
  "#ff4d4d",
  "#ffd24a",
  "#2ecc71",
  "#4da3ff",
  "#ffffff",
  "#ff9ad5",
];

let transparentGiftUrl = null;
let giftLoadPromise = null;

const getTransparentGiftUrl = () => {
  if (transparentGiftUrl) return Promise.resolve(transparentGiftUrl);
  if (giftLoadPromise) return giftLoadPromise;

  giftLoadPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = frame.data;

        // Turn pure/near-black background pixels into smooth transparency
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const max = Math.max(r, g, b);

          if (max < 22) {
            data[i + 3] = 0;
          } else if (max < 58) {
            data[i + 3] = Math.round(((max - 22) / 36) * 255);
          }
        }

        ctx.putImageData(frame, 0, 0);
        transparentGiftUrl = canvas.toDataURL("image/png");
        resolve(transparentGiftUrl);
      } catch {
        resolve("/fx/christmas-gift.png");
      }
    };
    img.onerror = () => resolve("/fx/christmas-gift.png");
    img.src = "/fx/christmas-gift.png";
  });

  return giftLoadPromise;
};

const spawnGift = (x, y) => {
  const duration = 1600;
  const size = 108 + Math.random() * 22;
  const tilt = (Math.random() - 0.5) * 14;

  getTransparentGiftUrl().then((src) => {
    const gift = document.createElement("img");
    gift.src = src;
    gift.alt = "";
    Object.assign(gift.style, {
      position: "fixed",
      zIndex: "6000",
      width: `${size}px`,
      height: `${size}px`,
      marginLeft: `${-size / 2}px`,
      marginTop: `${-size / 2}px`,
      objectFit: "contain",
      filter: "drop-shadow(0 8px 16px rgba(15, 23, 42, 0.35))",
      pointerEvents: "none",
      userSelect: "none",
    });

    place(gift, x, y, duration + 200);

    gift.animate(
      [
        { opacity: 0, transform: `translateY(18px) scale(0.2) rotate(${tilt}deg)`, offset: 0 },
        { opacity: 1, transform: `translateY(-14px) scale(1.18) rotate(${-tilt * 0.5}deg)`, offset: 0.22 },
        { opacity: 1, transform: `translateY(-4px) scale(0.96) rotate(${tilt * 0.35}deg)`, offset: 0.38 },
        { opacity: 1, transform: `translateY(-10px) scale(1.02) rotate(${-tilt * 0.25}deg)`, offset: 0.72 },
        { opacity: 0, transform: `translateY(-42px) scale(0.88) rotate(${tilt}deg)`, offset: 1 },
      ],
      { duration, easing: "cubic-bezier(0.22, 0.61, 0.36, 1)", fill: "forwards" }
    );
  });

  // Festive confetti & golden sparkles bursting around the gift
  for (let i = 0; i < 20; i += 1) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
    const distance = 55 + Math.random() * 95;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    const spin = (Math.random() - 0.5) * 720;
    const color =
      CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];

    const piece = document.createElement("span");
    Object.assign(piece.style, {
      position: "fixed",
      zIndex: "6001",
      display: "block",
      width: `${5 + Math.random() * 5}px`,
      height: `${9 + Math.random() * 6}px`,
      borderRadius: "2px",
      background: color,
      boxShadow: `0 0 6px ${color}`,
      pointerEvents: "none",
      opacity: "0",
    });

    place(piece, x, y - 16, 2200);

    piece.animate(
      [
        { opacity: 0, transform: "translate(0px, 0px) rotate(0deg)", offset: 0 },
        { opacity: 1, transform: "translate(0px, 0px) rotate(0deg)", offset: 0.1 },
        {
          opacity: 1,
          transform: `translate(${dx}px, ${dy}px) rotate(${spin * 0.6}deg)`,
          offset: 0.55,
        },
        {
          opacity: 0,
          transform: `translate(${dx}px, ${dy + 65}px) rotate(${spin}deg)`,
          offset: 1,
        },
      ],
      {
        duration: 950 + Math.random() * 550,
        delay: 180,
        easing: "ease-out",
        fill: "both",
      }
    );
  }
};

/* ---------- Canada: tumbling maple leaves ---------- */

const MAPLE_COLORS = ["#c8102e", "#e03c1f", "#e86f1c", "#f2a900", "#a6192e"];

const MAPLE_PATH =
  "M12 1 L13.8 6.2 L17.5 4.8 L16.2 8.8 L21 8.5 L18.2 12 L21 14 L15.5 14.5 L16.2 17.5 L12.8 16.2 L12.8 22.5 L11.2 22.5 L11.2 16.2 L7.8 17.5 L8.5 14.5 L3 14 L5.8 12 L3 8.5 L7.8 8.8 L6.5 4.8 L10.2 6.2 Z";

const spawnMapleLeaves = (x, y) => {
  for (let i = 0; i < 14; i += 1) {
    const size = 32 + Math.random() * 24;
    const color = MAPLE_COLORS[Math.floor(Math.random() * MAPLE_COLORS.length)];
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
    const distance = 60 + Math.random() * 110;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    const spin = (Math.random() - 0.5) * 540;

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    Object.assign(svg.style, {
      position: "fixed",
      zIndex: "4500",
      width: `${size}px`,
      height: `${size}px`,
      marginLeft: `${-size / 2}px`,
      marginTop: `${-size / 2}px`,
      pointerEvents: "none",
      filter: "drop-shadow(0 2px 4px rgba(80, 20, 0, 0.3))",
    });

    const leaf = document.createElementNS(SVG_NS, "path");
    leaf.setAttribute("d", MAPLE_PATH);
    leaf.setAttribute("fill", color);
    svg.appendChild(leaf);

    place(svg, x, y, 2200);

    svg.animate(
      [
        { opacity: 0, transform: "translate(0px, 0px) scale(0.3) rotate(0deg)", offset: 0 },
        { opacity: 1, transform: `translate(${dx * 0.6}px, ${dy * 0.6}px) scale(1.05) rotate(${spin * 0.4}deg)`, offset: 0.35 },
        { opacity: 0.9, transform: `translate(${dx}px, ${dy + 35}px) scale(0.95) rotate(${spin * 0.75}deg)`, offset: 0.72 },
        { opacity: 0, transform: `translate(${dx + (Math.random() - 0.5) * 40}px, ${dy + 95}px) scale(0.75) rotate(${spin}deg)`, offset: 1 },
      ],
      {
        duration: 1300 + Math.random() * 650,
        easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
        fill: "forwards",
      }
    );
  }
};

/* ---------- Canada: pop-up Canadian flag + red & white burst ---------- */

const CANADA_CONFETTI = ["#d80621", "#ffffff", "#ff3b4e", "#f8fafc"];

function spawnCanadaPop(x, y) {
  // 1. Canadian flag + "ISHANT" pop-up badge
  const wrap = document.createElement('div');
  wrap.style.cssText = `
    position:fixed; left:${x}px; top:${y}px; z-index:4505; pointer-events:none;
    display:flex; flex-direction:column; align-items:center; gap:6px;
    transform:translate(-50%, -50%);
    filter:drop-shadow(0 6px 14px rgba(153, 27, 27, 0.45));
  `;

  wrap.innerHTML = `
    <svg width="78" height="42" viewBox="0 0 78 42" style="border-radius:6px; border:1.5px solid rgba(255,255,255,0.9); box-shadow:0 4px 12px rgba(0,0,0,0.22);">
      <rect width="78" height="42" fill="#ffffff"/>
      <rect x="0" y="0" width="19.5" height="42" fill="#d80621"/>
      <rect x="58.5" y="0" width="19.5" height="42" fill="#d80621"/>
      <path fill="#d80621" transform="translate(27 9) scale(1)" d="M12 1L14 6.2L18 4.8L16.2 9L21 8.5L18.2 12L21 14L15.5 14.5L16.2 17.5L12.8 16.2L12.8 23L11.2 23L11.2 16.2L7.8 17.5L8.5 14.5L3 14L5.8 12L3 8.5L7.8 9L6 4.8L10 6.2Z"/>
    </svg>
  `;

  document.body.appendChild(wrap);
  wrap.animate(
    [
      { opacity: 0, transform: 'translate(-50%, -40%) scale(0.45)' },
      { opacity: 1, transform: 'translate(-50%, -62%) scale(1.1)', offset: 0.22 },
      { opacity: 1, transform: 'translate(-50%, -72%) scale(1)', offset: 0.72 },
      { opacity: 0, transform: 'translate(-50%, -95%) scale(0.92)' }
    ],
    { duration: 1350, easing: 'cubic-bezier(0.18, 0.88, 0.32, 1)', fill: 'forwards' }
  );
  setTimeout(() => wrap.remove(), 1400);

  // 2. Burst of crimson & white maple leaves around the pop-up
  const colors = ['#d80621', '#ef4444', '#ffffff', '#b91c1c'];
  for (let i = 0; i < 12; i++) {
    const leaf = document.createElement('div');
    const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
    const dist = 55 + Math.random() * 85;
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - 25;
    const size = 18 + Math.random() * 14;
    const spin = (Math.random() - 0.5) * 320;
    const color = colors[i % colors.length];

    leaf.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="${color}" d="M12 1L14 6.2L18 4.8L16.2 9L21 8.5L18.2 12L21 14L15.5 14.5L16.2 17.5L12.8 16.2L12.8 23L11.2 23L11.2 16.2L7.8 17.5L8.5 14.5L3 14L5.8 12L3 8.5L7.8 9L6 4.8L10 6.2Z"/></svg>`;
    leaf.style.cssText = `
      position:fixed; left:${x}px; top:${y}px; z-index:4504; pointer-events:none;
      filter:drop-shadow(0 2px 4px rgba(0,0,0,0.28));
    `;
    document.body.appendChild(leaf);
    leaf.animate(
      [
        { opacity: 1, transform: 'translate(-50%, -50%) rotate(0deg) scale(0.4)' },
        { opacity: 1, transform: `translate(calc(-50% + ${dx * 0.65}px), calc(-50% + ${dy * 0.65}px)) rotate(${spin * 0.6}deg) scale(1.1)`, offset: 0.45 },
        { opacity: 0, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 35}px)) rotate(${spin}deg) scale(0.7)` }
      ],
      { duration: 900 + Math.random() * 350, easing: 'cubic-bezier(0.15, 0.82, 0.25, 1)', fill: 'forwards' }
    );
    setTimeout(() => leaf.remove(), 1300);
  }
}

/* ---------- Setup ---------- */

const SPOT = "[data-spotlight], .data-card";

export function initFx3d() {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return () => {};
  }

  const root = document.documentElement;
  let frame = 0;

  const onMove = (event) => {
    if (frame) return;

    const { clientX, clientY, target } = event;

    frame = window.requestAnimationFrame(() => {
      frame = 0;

      root.style.setProperty(
        "--fx-x",
        `${(clientX / window.innerWidth) * 100}%`
      );

      root.style.setProperty(
        "--fx-y",
        `${(clientY / window.innerHeight) * 100}%`
      );

      let element = target instanceof Element ? target.closest(SPOT) : null;

      while (element) {
        const rect = element.getBoundingClientRect();

        element.style.setProperty("--mx", `${clientX - rect.left}px`);
        element.style.setProperty("--my", `${clientY - rect.top}px`);

        element = element.parentElement?.closest(SPOT) ?? null;
      }
    });
  };

    const onDown = (event) => {
    const target = event.target instanceof Element ? event.target : null;

    // Ignore form fields.
    if (target?.closest(NO_EFFECT_TARGETS)) return;

    const x = event.clientX;
    const y = event.clientY;

    // Activate the selected visual effect.
    if (isOn("data-fire")) {
      spawnVolcanoEruption(x, y);
    } else if (isOn("data-storm")) {
      spawnLightning(x, y);
    } else if (isOn("data-fairy")) {
      spawnSparkles(x, y);
    } else if (isOn("data-christmas")) {
      spawnGift(x, y);
    } else if (isOn("data-canada")) {
      spawnMapleLeaves(x, y);
    } else if (isOn("data-canadaday")) {
      spawnCanadaPop(x, y);
    } else if (isOn("data-ice")) {
      spawnSnowballs(x, y);
      return;
    } else if (isOn("data-water")) {
      spawnBubbles(x, y);
    } else if (isOn("data-voila")) {
      spawnVoilaBurst(x, y);
    } else if (isOn("data-space")) {
      spawnAsteroids(x, y);
    }

    // Button ripple and shockwave.
    const button = target?.closest("button");

    if (!button || button.disabled) return;

    const rect = button.getBoundingClientRect();

    button.style.setProperty("--rx", `${x - rect.left}px`);
    button.style.setProperty("--ry", `${y - rect.top}px`);

    button.classList.remove("fx-ripple");
    void button.offsetWidth;
    button.classList.add("fx-ripple");

    window.setTimeout(() => {
      button.classList.remove("fx-ripple");
    }, 700);

    const ring = document.createElement("div");
    ring.className = "fx-shockwave";

    place(ring, x, y, 750);
  };

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });

  return () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);

    if (frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}