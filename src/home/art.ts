const INK = "#2b2540";

const draw = (art: string) =>
  `<svg class="art-work" viewBox="0 0 300 390" preserveAspectRatio="xMidYMax slice" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;

const outline = (width = 5) => `stroke="${INK}" stroke-width="${width}"`;

const eyes = (x: number, y: number, apart: number, size: number) =>
  [x - apart, x + apart]
    .map(
      (at) =>
        `<ellipse cx="${at}" cy="${y}" rx="${size}" ry="${size * 1.3}" fill="${INK}" /><circle cx="${at - size * 0.3}" cy="${y - size * 0.45}" r="${size * 0.38}" fill="#fff" />`,
    )
    .join("");

const smile = (x: number, y: number, width: number) =>
  `<path d="M${x - width} ${y}q${width} ${width * 1.1} ${width * 2} 0" fill="none" ${outline(4)} />`;

const sparkle = (x: number, y: number, r: number, colour: string) =>
  `<path d="M${x} ${y - r}q${r * 0.18} ${r * 0.82} ${r} ${r}q${-r * 0.82} ${r * 0.18} ${-r} ${r}q${-r * 0.18} ${-r * 0.82} ${-r} ${-r}q${r * 0.82} ${-r * 0.18} ${r} ${-r}z" fill="${colour}" />`;

const cloud = (x: number, y: number, scale: number) =>
  `<path transform="translate(${x} ${y}) scale(${scale})" d="M-55 20a22 22 0 0 1 2-45a35 35 0 0 1 65-11a27 27 0 0 1 45 21a18 18 0 0 1-2 35z" fill="#fff" />`;

const SUIT_PATHS = {
  heart: "M0 38C-60 -4 -36 -44 0 -16C36 -44 60 -4 0 38z",
  spade: "M0 -40C60 4 36 40 7 19L15 42H-15L-7 19C-36 40 -60 4 0 -40z",
  diamond: "M0 -42L30 0L0 42L-30 0z",
};

const card = (x: number, y: number, turn: number, rank: string, suit: keyof typeof SUIT_PATHS) => {
  const colour = suit === "spade" ? "#14233f" : "#e5303a";
  return `<g transform="translate(${x} ${y}) rotate(${turn})">
    <rect x="-62" y="-88" width="124" height="176" rx="14" fill="#fff" ${outline()} />
    <text x="-50" y="-48" font-size="42" font-weight="900" fill="${colour}">${rank}</text>
    <path d="${SUIT_PATHS[suit]}" transform="translate(0 22) scale(1.25)" fill="${colour}" />
  </g>`;
};

const solitaire = draw(`
  <circle cx="150" cy="330" r="150" fill="#1fae5a" />
  ${card(78, 262, -20, "Q", "diamond")}
  ${card(224, 262, 18, "K", "spade")}
  ${card(150, 240, -2, "A", "heart")}
  ${sparkle(36, 150, 14, "#ffe27a")}${sparkle(268, 140, 18, "#ffe27a")}${sparkle(262, 372, 11, "#ffe27a")}`);

/** A jigsaw piece 100 across. Each side is 1 for a tab, -1 for a hole and 0 for straight. */
function piece(x: number, y: number, colour: string, sides: number[], turn = 0) {
  const side = (way: number) =>
    way === 0 ? "l100 0" : `l36 0c-14 ${-34 * way} 42 ${-34 * way} 28 0l36 0`;
  const corners = ["0 0", "100 0", "100 100", "0 100"];
  const rotate = (path: string, quarter: number) =>
    path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a: string, b: string) => {
      let [px, py] = [Number(a), Number(b)];
      for (let i = 0; i < quarter; i++) [px, py] = [-py, px];
      return `${px} ${py}`;
    });
  const path = `M${corners[0]}` + sides.map((way, i) => rotate(side(way), i)).join("") + "z";
  return `<path transform="translate(${x} ${y}) rotate(${turn} 50 50)" d="${path}" fill="${colour}" ${outline()} />`;
}

const jigsaw = draw(`
  ${piece(46, 258, "#ffd43a", [1, -1, 0, 0])}
  ${piece(146, 258, "#3f97e8", [-1, 0, 0, 1])}
  ${piece(46, 158, "#ff7d6b", [0, 1, -1, 0])}
  ${piece(178, 116, "#7ed957", [0, 0, 1, -1], 16)}
  ${sparkle(160, 128, 13, "#fff")}${sparkle(284, 262, 15, "#fff")}${sparkle(28, 140, 10, "#fff")}`);

const paint = draw(`
  <g transform="translate(18 44) scale(0.88) rotate(-7 150 250)">
    <rect x="38" y="112" width="214" height="258" rx="12" fill="#fff" ${outline()} />
    <svg x="48" y="122" width="194" height="238" viewBox="0 0 194 238">
      <image href="cartoons/unicorn-meadow.svg" xlink:href="cartoons/unicorn-meadow.svg" width="194" height="238" preserveAspectRatio="xMidYMid slice" />
    </svg>
  </g>
  <g transform="rotate(38 236 318)">
    <path d="M224 220h24l5 74h-34z" fill="#ff9430" ${outline()} />
    <rect x="217" y="294" width="38" height="24" rx="4" fill="#c9d1de" ${outline()} />
    <path d="M217 318h38q4 30-19 54q-23-24-19-54z" fill="#f0588f" ${outline()} />
  </g>
  <path d="M10 392Q0 350 40 352Q56 330 84 350Q116 346 112 392z" fill="#f0588f" />
  <circle cx="22" cy="330" r="8" fill="#f0588f" />`);

const daily = (day: number, picture: string) =>
  draw(`
<g transform="translate(18 52) scale(0.88)">
  <rect x="44" y="140" width="212" height="226" rx="22" fill="#fff" ${outline(6)} />
  <path d="M44 194v-32a22 22 0 0 1 22-22h168a22 22 0 0 1 22 22v32z" fill="#ee4444" ${outline(6)} />
  <path d="M94 120v36M206 120v36" ${outline(12)} />
  <text x="150" y="181" font-size="28" font-weight="900" fill="#fff" text-anchor="middle">TODAY</text>
  <svg x="60" y="206" width="180" height="148" viewBox="0 0 180 148"><image href="${picture}" xlink:href="${picture}" y="-12" width="180" height="216" /></svg>
  <circle cx="240" cy="346" r="36" fill="#ffd43a" ${outline()} />
  <text x="240" y="359" font-size="36" font-weight="900" fill="${INK}" text-anchor="middle">${day}</text></g>`);

const letterRow = (y: number, letters: string, colours: string) =>
  letters
    .split("")
    .map((letter, i) => {
      const fill = { g: "#3fae4a", y: "#f2b134", s: "#50687a" }[colours[i]];
      return `<rect x="${i * 62}" y="${y}" width="55" height="55" rx="10" fill="${fill}" /><text x="${i * 62 + 27.5}" y="${y + 41}" font-size="38" font-weight="900" fill="#fff" text-anchor="middle">${letter}</text>`;
    })
    .join("");

const words = draw(`<g transform="translate(-4 198) rotate(-12)">
  ${letterRow(-62, "CLOUD", "ssyss")}
  ${letterRow(0, "SMILE", "sgsyy")}
  ${letterRow(62, "HAPPY", "ggggg")}
  ${letterRow(124, "WORDS", "syssy")}
  ${letterRow(186, "GAMES", "sgsss")}
</g>`);

const toss = draw(`
  <path d="M0 330h300v60H0z" fill="#f0a92e" />
  <path d="M44 318Q70 110 168 176" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="2 17" />
  <path d="M160 176l14-14l22 4l12 18l-8 20l-22 6l-18-10z" fill="#fff" ${outline()} />
  <path d="M174 172l8 14l-10 10M190 178l-4 18" fill="none" ${outline(3)} />
  <path d="M136 236h122l-14 128H150z" fill="#3f97e8" ${outline()} />
  <rect x="124" y="220" width="146" height="26" rx="13" fill="#79c0ff" ${outline()} />
  ${eyes(197, 288, 24, 10)}${smile(197, 308, 15)}
  <path d="M24 336l14-20l24 2l12 18l-10 20l-28 2z" fill="#fff" ${outline()} />
  <path d="M40 326l6 16l-8 10M58 330l-6 16" fill="none" ${outline(3)} />`);

const fly = draw(`
  ${cloud(66, 172, 0.8)}${cloud(238, 246, 0.6)}
  <path d="M0 356h300v34H0z" fill="#a2d94a" />
  <rect x="206" y="290" width="58" height="104" fill="#4fb84f" ${outline()} />
  <rect x="196" y="276" width="78" height="30" rx="9" fill="#6bd06b" ${outline()} />
  <circle cx="244" cy="152" r="30" fill="#ffd43a" />
  <path d="M18 352q40-70 62-86" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="2 17" />
  <path d="M62 226l-32-14l8 36z" fill="#ff9430" ${outline()} />
  <ellipse cx="116" cy="236" rx="62" ry="54" fill="#ffd43a" ${outline()} />
  <path d="M60 236q26-26 58 0q-10 38-38 34q-18-6-20-34z" fill="#ff9430" ${outline()} />
  <path d="M168 232l36 14l-36 16z" fill="#ff7d1a" ${outline()} />
  ${eyes(142, 218, 14, 9)}
  <ellipse cx="136" cy="248" rx="10" ry="7" fill="#ffa3c0" />`);

const first = draw(`
  <text x="150" y="196" font-size="84" font-weight="900" fill="#ee4444" text-anchor="middle">?</text>
  <path d="M0 344h300v46H0z" fill="#f5c08d" />
  <path d="M74 214q50 52 50 96a50 50 0 0 1-100 0q0-44 50-96z" fill="#fff" ${outline()} />
  ${eyes(74, 304, 17, 8)}${smile(74, 320, 11)}
  <path d="M206 186q-6-24 10-20q6-18 18 0q18-6 10 20z" fill="#ee4444" ${outline()} />
  <path d="M176 356v18h-14M250 356v18h-14" fill="none" stroke="#ff7d1a" stroke-width="9" />
  <path d="M224 180q56 0 56 84q0 96-70 96q-62 0-62-52q0-26 22-32q-6-96 54-96z" fill="#ffd43a" ${outline()} />
  <path d="M158 304q26-18 56 0q-6 34-32 32q-22-6-24-32z" fill="#ff9430" ${outline()} />
  <path d="M212 234l16 13l16-13l-16-10z" fill="#ff7d1a" ${outline(4)} />
  ${eyes(228, 214, 22, 8)}`);

const photo = (x: number, y: number, turn: number, year: string, picture: string) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})">
    <rect x="-66" y="-78" width="132" height="156" rx="8" fill="#fff" ${outline()} />
    <rect x="-54" y="-66" width="108" height="98" fill="#f3d9a8" />${picture}
    <text y="65" font-size="30" font-weight="900" fill="${INK}" text-anchor="middle">${year}</text>
  </g>`;

const years = draw(`
  ${photo(
    92,
    196,
    -11,
    "1912",
    `<path d="M-54 8h108v24H-54z" fill="#8a6b42" /><path d="M-46 -4h88l-12 22h-64z" fill="#4b3621" /><path d="M-30 -22h52v18h-52z" fill="#fff6e0" /><path d="M-20 -46h12v24h-12zM2 -46h12v24H2z" fill="#a0653a" />`,
  )}
  ${photo(
    208,
    272,
    9,
    "1969",
    `<path d="M-54 -66h108v98H-54z" fill="#33408f" /><path d="M-54 14q54-22 108 0v18H-54z" fill="#c9d1de" /><circle cx="30" cy="-44" r="13" fill="#7ed0f5" /><circle cx="-10" cy="-20" r="17" fill="#fff" /><circle cx="-7" cy="-20" r="10" fill="#ff9430" /><rect x="-24" y="-4" width="30" height="28" rx="8" fill="#fff" />`,
  )}
  <rect x="26" y="306" width="122" height="78" rx="14" fill="#ff7d6b" ${outline()} />
  <rect x="50" y="290" width="38" height="18" rx="5" fill="#ff7d6b" ${outline()} />
  <circle cx="88" cy="346" r="27" fill="#fff" ${outline()} /><circle cx="88" cy="346" r="14" fill="#3f97e8" />
  <circle cx="130" cy="324" r="6" fill="#ffd43a" />`);

const flag = (x: number, y: number, turn: number, art: string) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})">
    <path d="M0 -8v210" stroke="${INK}" stroke-width="9" />
    <svg x="0" y="0" width="140" height="92" viewBox="0 0 140 92">${art}</svg>
    <rect width="140" height="92" fill="none" ${outline()} />
    <circle cy="-10" r="9" fill="#ffd43a" ${outline(4)} />
  </g>`;

const flags = draw(`
  ${flag(142, 134, 9, `<rect width="140" height="92" fill="#fff" /><circle cx="70" cy="46" r="27" fill="#d8233a" />`)}
  ${flag(20, 164, -9, `<rect width="140" height="92" fill="#fff" /><rect width="47" height="92" fill="#2747a8" /><rect x="94" width="46" height="92" fill="#ee4444" />`)}
  ${flag(112, 258, 3, `<rect width="140" height="92" fill="#1e9e4c" /><path d="M70 8l58 38l-58 38l-58-38z" fill="#ffd43a" /><circle cx="70" cy="46" r="20" fill="#33408f" />`)}`);

const world = draw(`
  ${[
    [40, 170],
    [270, 150],
    [280, 330],
    [22, 300],
    [150, 128],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" />`)
    .join("")}
  <circle cx="150" cy="266" r="98" fill="#3fa9f0" ${outline()} />
  <path d="M70 218q24-46 74-48q10 20-12 30q-4 22-26 22q2 24-18 26q-16-6-18-30zM176 200q34-22 54 10q18 26 16 58q-14 34-38 24q-6-24-22-32q-24-26-10-60zM92 296q26-10 42 12q2 26-22 40q-28-14-36-36z" fill="#7ed957" ${outline(4)} />
  ${eyes(150, 262, 30, 12)}${smile(150, 286, 18)}
  <ellipse cx="102" cy="286" rx="12" ry="8" fill="#ffa3c0" /><ellipse cx="198" cy="286" rx="12" ry="8" fill="#ffa3c0" />
  <path d="M34 352Q0 200 160 142" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="2 16" />
  <path transform="translate(196 138) rotate(12)" d="M-34 -6h44q22 0 30 8q-8 8-30 8h-6l-20 24h-12l10-24h-14l-8 8h-8l4-14l-8-16h8z" fill="#fff" ${outline(4)} />`);

const vocab = draw(`
  <g font-weight="900" text-anchor="middle" font-size="64">
    <text x="64" y="196" fill="#ee4444" transform="rotate(-14 64 180)">A</text>
    <text x="148" y="166" fill="#3f97e8" transform="rotate(6 148 150)">b</text>
    <text x="234" y="200" fill="#2d9e57" transform="rotate(14 234 180)">C</text>
  </g>
  ${sparkle(106, 212, 11, "#ff9430")}${sparkle(196, 218, 13, "#f0588f")}${sparkle(276, 128, 10, "#ff9430")}
  <path d="M150 262q-52-34-126-20v116q74-12 126 20q52-32 126-20V242q-74-14-126 20z" fill="#8f5bd1" ${outline()} />
  <path d="M150 254q-48-28-112-18v108q66-8 112 20q46-28 112-20V236q-64-10-112 18z" fill="#fff" ${outline()} />
  <path d="M150 254v108" ${outline(4)} />
  ${eyes(150, 292, 46, 11)}
  <path d="M126 312q24 26 48 0" fill="none" ${outline(4)} />
  <ellipse cx="78" cy="316" rx="13" ry="8" fill="#ffa3c0" /><ellipse cx="222" cy="316" rx="13" ry="8" fill="#ffa3c0" />`);

export const ART = {
  solitaire,
  jigsaw,
  paint,
  daily,
  words,
  toss,
  fly,
  first,
  years,
  flags,
  world,
  vocab,
};
