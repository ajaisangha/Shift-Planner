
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

/* ---------- Underwater: bubble gun jet ---------- */

const spawnBubbles = (x, y) => {
  // Aim toward the opposite side of the screen with a slight upward tilt
  const baseAngle = x < window.innerWidth / 2 ? -0.25 : Math.PI + 0.25;
  const count = 22;

  for (let i = 0; i < count; i += 1) {
    const delay = i * 28;

    window.setTimeout(() => {
      const size = 7 + Math.random() * 14;
      const spread = (Math.random() - 0.5) * 0.42; // tight cone
      const angle = baseAngle + spread;
      const distance = 180 + Math.random() * 200;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const floatUp = -(30 + Math.random() * 55);
      const duration = 900 + Math.random() * 550;

      const bubble = document.createElement("span");
      bubble.className = "fx-bubble";
      Object.assign(bubble.style, {
        width: `${size}px`,
        height: `${size}px`,
        marginLeft: `${-size / 2}px`,
        marginTop: `${-size / 2}px`,
        animation: "none",
      });

      place(bubble, x, y, duration + 120);

      bubble.animate(
        [
          { opacity: 0.95, transform: "translate(0px, 0px) scale(0.35)", offset: 0 },
          { opacity: 0.95, transform: `translate(${dx * 0.55}px, ${dy * 0.55}px) scale(1)`, offset: 0.32 },
          { opacity: 0.85, transform: `translate(${dx * 0.88}px, ${dy * 0.85 + floatUp * 0.5}px) scale(1.1)`, offset: 0.75 },
          { opacity: 0, transform: `translate(${dx}px, ${dy + floatUp}px) scale(1.3)`, offset: 1 },
        ],
        { duration, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" }
      );
    }, delay);
  }
};

/* ---------- Ice: pop-up penguin & arctic animals ---------- */

const ICE_ANIMALS = ["🐧", "🐻‍❄️", "🦭", "🦌", "⛄"];
const ICE_SPARKS = ["#ffffff", "#e0f2fe", "#bae6fd", "#7dd3fc"];

const spawnSnowballs = (x, y) => {
  const duration = 1400;
  const animal = ICE_ANIMALS[Math.floor(Math.random() * ICE_ANIMALS.length)];
  const tilt = (Math.random() - 0.5) * 16;

  const critter = document.createElement("span");
  critter.textContent = animal;
  Object.assign(critter.style, {
    position: "fixed",
    zIndex: "4500",
    fontSize: "42px",
    lineHeight: "1",
    marginLeft: "-21px",
    marginTop: "-21px",
    pointerEvents: "none",
    userSelect: "none",
    filter: "drop-shadow(0 4px 10px rgba(56, 130, 200, 0.35))",
  });

  place(critter, x, y, duration + 200);

  critter.animate(
    [
      { opacity: 0, transform: "translateY(16px) scale(0.2) rotate(0deg)", offset: 0 },
      { opacity: 1, transform: `translateY(-14px) scale(1.22) rotate(${tilt}deg)`, offset: 0.24 },
      { opacity: 1, transform: `translateY(-4px) scale(1) rotate(${-tilt * 0.6}deg)`, offset: 0.42 },
      { opacity: 1, transform: `translateY(-8px) scale(1.04) rotate(${tilt * 0.4}deg)`, offset: 0.72 },
      { opacity: 0, transform: "translateY(-36px) scale(0.85) rotate(0deg)", offset: 1 },
    ],
    { duration, easing: "ease-out", fill: "forwards" }
  );

  // Burst of frosty snow puffs around the animal
  for (let i = 0; i < 12; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 28 + Math.random() * 58;
    const size = 5 + Math.random() * 6;
    const color = ICE_SPARKS[Math.floor(Math.random() * ICE_SPARKS.length)];

    const flake = document.createElement("span");
    Object.assign(flake.style, {
      position: "fixed",
      zIndex: "4495",
      width: `${size}px`,
      height: `${size}px`,
      fontSize: "58px",
      lineHeight: "1",
      marginLeft: "-29px",
      marginTop: "-29px",
      borderRadius: "50%",
      background: color,
      boxShadow: `0 0 8px ${color}`,
      pointerEvents: "none",
    });

    place(flake, x, y, 1200);

    flake.animate(
      [
        { opacity: 0.95, transform: "translate(0px, 0px) scale(0.5)", offset: 0 },
        { opacity: 0.85, transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) scale(1)`, offset: 0.6 },
        { opacity: 0, transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance + 28}px) scale(0.4)`, offset: 1 },
      ],
      { duration: 750 + Math.random() * 350, easing: "ease-out", fill: "forwards" }
    );
  }
};

/* ---------- Volcano: eruption (lava fountain, ash plume, embers) ---------- */

const spawnVolcanoEruption = (x, y) => {
  spawnFlash(x, y);

  // Rising volcanic ash / smoke puffs
  for (let i = 0; i < 6; i += 1) {
    const size = 18 + Math.random() * 20;
    const dx = (Math.random() - 0.5) * 46;
    const dy = -75 - Math.random() * 75;
    const duration = 900 + Math.random() * 450;

    const puff = document.createElement("span");
    Object.assign(puff.style, {
      position: "fixed",
      zIndex: "4490",
      width: `${size}px`,
      height: `${size}px`,
      marginLeft: `${-size / 2}px`,
      marginTop: `${-size / 2}px`,
      borderRadius: "50%",
      background: "radial-gradient(circle, rgba(90, 45, 30, 0.55), rgba(35, 18, 12, 0.25) 65%, transparent 100%)",
      filter: "blur(3px)",
      pointerEvents: "none",
    });

    place(puff, x + (Math.random() - 0.5) * 16, y, duration + 150);

    puff.animate(
      [
        { opacity: 0.75, transform: "translate(0px, 0px) scale(0.5)", offset: 0 },
        { opacity: 0.45, transform: `translate(${dx * 0.6}px, ${dy * 0.6}px) scale(1.35)`, offset: 0.55 },
        { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(2)`, offset: 1 },
      ],
      { duration, easing: "ease-out", fill: "forwards" }
    );
  }

  // Molten lava blobs shooting upward in a fountain arc and falling back
  for (let i = 0; i < 22; i += 1) {
    const spread = (Math.random() - 0.5) * 150;
    const peakY = -(90 + Math.random() * 120);
    const endY = 35 + Math.random() * 55;
    const size = 5 + Math.random() * 7;
    const color = FIRE_COLORS[Math.floor(Math.random() * FIRE_COLORS.length)];
    const duration = 850 + Math.random() * 500;

    const blob = document.createElement("span");
    Object.assign(blob.style, {
      position: "fixed",
      zIndex: "4500",
      width: `${size}px`,
      height: `${size}px`,
      marginLeft: `${-size / 2}px`,
      marginTop: `${-size / 2}px`,
      borderRadius: "50%",
      background: `radial-gradient(circle at 35% 35%, #fff7d6, ${color} 60%, #b31900 100%)`,
      boxShadow: `0 0 10px ${color}`,
      pointerEvents: "none",
    });

    place(blob, x + (Math.random() - 0.5) * 12, y, duration + 150);

    blob.animate(
      [
        { opacity: 1, transform: "translate(0px, 0px) scale(1.15)", offset: 0 },
        { opacity: 1, transform: `translate(${spread * 0.55}px, ${peakY}px) scale(0.95)`, offset: 0.45 },
        { opacity: 0.85, transform: `translate(${spread * 0.85}px, ${peakY * 0.3}px) scale(0.75)`, offset: 0.78 },
        { opacity: 0, transform: `translate(${spread}px, ${endY}px) scale(0.35)`, offset: 1 },
      ],
      { duration, easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)", fill: "forwards" }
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

/* ---------- Fairy land: sparkles ---------- */

const spawnSparkles = (x, y) => {
  spawnFlash(x, y, "fx-flash--fairy");

  for (let i = 0; i < 18; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 30 + Math.random() * 80;
    const size = 8 + Math.random() * 14;
    const color =
      SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];

    const star = document.createElement("span");

    star.className = "fx-sparkle";
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.marginLeft = `${-size / 2}px`;
    star.style.marginTop = `${-size / 2}px`;
    star.style.background = color;
    star.style.filter = `drop-shadow(0 0 4px ${color})`;
    star.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    star.style.setProperty("--dy", `${Math.sin(angle) * distance - 24}px`);
    star.style.setProperty("--spin", `${(Math.random() - 0.5) * 360}deg`);
    star.style.animationDuration = `${0.8 + Math.random() * 0.7}s`;

    place(star, x, y, 1700);
  }
};

/* ---------- Christmas: pop-up gift box ---------- */

const GIFT_COLORS = [
  { gift: "#d32f2f", ribbon: "#ffd24a" },
  { gift: "#2e8b57", ribbon: "#ff4d4d" },
  { gift: "#1e6fd9", ribbon: "#ffffff" },
  { gift: "#ffffff", ribbon: "#d32f2f" },
  { gift: "#8e44ad", ribbon: "#ffd24a" },
];

const CONFETTI_COLORS = [
  "#ff4d4d",
  "#ffd24a",
  "#2ecc71",
  "#4da3ff",
  "#ffffff",
  "#ff9ad5",
];

const spawnGift = (x, y) => {
  const palette = GIFT_COLORS[Math.floor(Math.random() * GIFT_COLORS.length)];
  const duration = 1500;

  const ribbonBand = (ribbon, base) =>
    `linear-gradient(90deg, transparent 42%, ${ribbon} 42%, ${ribbon} 58%, transparent 58%), ${base}`;

  const gift = document.createElement("div");

  Object.assign(gift.style, {
    position: "fixed",
    zIndex: "4500",
    width: "44px",
    height: "44px",
    margin: "-22px 0 0 -22px",
    pointerEvents: "none",
    transformOrigin: "50% 100%",
  });

  const box = document.createElement("span");

  Object.assign(box.style, {
    position: "absolute",
    display: "block",
    left: "4px",
    right: "4px",
    bottom: "0",
    height: "28px",
    borderRadius: "3px",
    background: ribbonBand(palette.ribbon, palette.gift),
    boxShadow:
      "inset 0 -5px 0 rgba(0,0,0,0.18), 0 4px 8px rgba(0,0,0,0.25)",
  });

  const lid = document.createElement("span");

  Object.assign(lid.style, {
    position: "absolute",
    display: "block",
    left: "0",
    right: "0",
    bottom: "26px",
    height: "12px",
    borderRadius: "3px",
    background: ribbonBand(palette.ribbon, palette.gift),
    boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
    transformOrigin: "0 100%",
  });

  const bow = document.createElement("span");

  Object.assign(bow.style, {
    position: "absolute",
    display: "block",
    left: "50%",
    top: "-9px",
    width: "20px",
    height: "11px",
    marginLeft: "-10px",
    background: `radial-gradient(circle at 25% 65%, ${palette.ribbon} 0 5px, transparent 5.5px), radial-gradient(circle at 75% 65%, ${palette.ribbon} 0 5px, transparent 5.5px)`,
  });

  lid.appendChild(bow);
  gift.appendChild(lid);
  gift.appendChild(box);

  place(gift, x, y, duration + 300);

  gift.animate(
    [
      { opacity: 1, transform: "translateY(10px) scale(0)", offset: 0 },
      { opacity: 1, transform: "translateY(-6px) scale(1.25)", offset: 0.2 },
      { opacity: 1, transform: "translateY(0) scale(1)", offset: 0.32 },
      { opacity: 1, transform: "translateY(-4px) scale(1)", offset: 0.75 },
      { opacity: 0, transform: "translateY(-28px) scale(0.9)", offset: 1 },
    ],
    { duration, easing: "ease-out", fill: "forwards" }
  );

  lid.animate(
    [
      { transform: "translate(0px, 0px) rotate(0deg)", offset: 0 },
      { transform: "translate(0px, 0px) rotate(0deg)", offset: 0.3 },
      { transform: "translate(-6px, -22px) rotate(-28deg)", offset: 0.48 },
      { transform: "translate(-12px, -34px) rotate(-42deg)", offset: 1 },
    ],
    { duration, easing: "ease-out", fill: "forwards" }
  );

  for (let i = 0; i < 18; i += 1) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
    const distance = 40 + Math.random() * 80;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    const spin = (Math.random() - 0.5) * 720;

    const color =
      CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];

    const piece = document.createElement("span");

    Object.assign(piece.style, {
      position: "fixed",
      zIndex: "4500",
      display: "block",
      width: `${4 + Math.random() * 4}px`,
      height: `${8 + Math.random() * 5}px`,
      borderRadius: "1px",
      background: color,
      pointerEvents: "none",
      opacity: "0",
    });

    place(piece, x, y - 12, 2400);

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
          transform: `translate(${dx}px, ${dy + 60}px) rotate(${spin}deg)`,
          offset: 1,
        },
      ],
      {
        duration: 900 + Math.random() * 600,
        delay: 350,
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
    const size = 16 + Math.random() * 14;
    const color = MAPLE_COLORS[Math.floor(Math.random() * MAPLE_COLORS.length)];
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
    const distance = 45 + Math.random() * 85;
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

const spawnCanadaPop = (x, y) => {
  const duration = 1400;

  const flag = document.createElementNS(SVG_NS, "svg");
  flag.setAttribute("viewBox", "0 0 60 32");
  Object.assign(flag.style, {
    position: "fixed",
    zIndex: "4500",
    width: "54px",
    height: "29px",
    marginLeft: "-27px",
    marginTop: "-15px",
    borderRadius: "4px",
    boxShadow: "0 4px 12px rgba(180, 0, 20, 0.35)",
    pointerEvents: "none",
  });

  flag.innerHTML =
    '<rect width="60" height="32" fill="#ffffff"/>' +
    '<rect width="15" height="32" fill="#d80621"/>' +
    '<rect x="45" width="15" height="32" fill="#d80621"/>' +
    `<g transform="translate(18 4) scale(1.0)"><path d="${MAPLE_PATH}" fill="#d80621"/></g>`;

  place(flag, x, y, duration + 200);

  flag.animate(
    [
      { opacity: 0, transform: "translateY(12px) scale(0.2) rotate(-10deg)", offset: 0 },
      { opacity: 1, transform: "translateY(-10px) scale(1.18) rotate(4deg)", offset: 0.25 },
      { opacity: 1, transform: "translateY(-6px) scale(1) rotate(-2deg)", offset: 0.7 },
      { opacity: 0, transform: "translateY(-34px) scale(0.85) rotate(6deg)", offset: 1 },
    ],
    { duration, easing: "ease-out", fill: "forwards" }
  );

  for (let i = 0; i < 16; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 35 + Math.random() * 75;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    const spin = (Math.random() - 0.5) * 540;
    const color = CANADA_CONFETTI[Math.floor(Math.random() * CANADA_CONFETTI.length)];

    const piece = document.createElement("span");
    Object.assign(piece.style, {
      position: "fixed",
      zIndex: "4500",
      width: `${5 + Math.random() * 4}px`,
      height: `${8 + Math.random() * 5}px`,
      borderRadius: "2px",
      background: color,
      boxShadow: "0 1px 3px rgba(0, 0, 0, 0.2)",
      pointerEvents: "none",
    });

    place(piece, x, y, 1600);

    piece.animate(
      [
        { opacity: 1, transform: "translate(0px, 0px) rotate(0deg)", offset: 0 },
        { opacity: 1, transform: `translate(${dx}px, ${dy}px) rotate(${spin * 0.6}deg)`, offset: 0.6 },
        { opacity: 0, transform: `translate(${dx}px, ${dy + 45}px) rotate(${spin}deg)`, offset: 1 },
      ],
      { duration: 850 + Math.random() * 450, easing: "ease-out", fill: "forwards" }
    );
  }
};

/* ---------- Setup ---------- */

// Cursor spotlight targets.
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
    } else if (isOn("data-water")) {
      spawnBubbles(x, y);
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

  // Cleanup function.
  return () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);

    if (frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}
