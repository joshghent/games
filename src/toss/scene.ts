import type { Vec } from "./physics";

export interface Camera {
  y: number;
  z: number;
  pitch: number;
}

export interface View {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  focal: number;
  centreY: number;
  camera: Camera;
}

export const INK = "#2b2b2b";
export const BACK_WALL = 9;

export const PALETTE = {
  wall: "#ece4cf",
  floor: "#9fb3ad",
  floorLine: "#93a8a2",
  skirting: "#d8ccb0",
  desk: "#c9a46a",
  deskSide: "#a9864f",
  deskFront: "#b8935a",
  leg: "#5b5048",
  crt: "#dcd3bc",
  crtSide: "#c4baa1",
  screen: "#2e4a3f",
  screenText: "#8fdc9a",
  paper: "#f7f4ea",
  paperLine: "#a8c4e0",
  mustard: "#e0a93b",
  teal: "#3f8f8a",
  terracotta: "#c8553d",
  navy: "#2f4a6e",
  chair: "#3f5f7a",
  cabinet: "#b9c4bf",
  cabinetSide: "#a2aea9",
  pinboard: "#c79a6b",
  plantPot: "#c8553d",
  leaf: "#4f8a4a",
};

export function project(view: View, p: Vec) {
  const { camera, focal, width, centreY } = view;
  const dy = p.y - camera.y;
  const dz = p.z - camera.z;
  const sin = Math.sin(camera.pitch);
  const cos = Math.cos(camera.pitch);
  const depth = dz * cos - dy * sin;
  const up = dy * cos + dz * sin;
  const s = focal / depth;
  return { x: width / 2 + p.x * s, y: centreY - up * s, s };
}

export function shape(view: View, points: Vec[], fill: string, outline = true) {
  const { context } = view;
  context.beginPath();
  points.forEach((p, i) => {
    const q = project(view, p);
    if (i === 0) context.moveTo(q.x, q.y);
    else context.lineTo(q.x, q.y);
  });
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (outline) {
    context.lineWidth = 1.5;
    context.lineJoin = "round";
    context.strokeStyle = INK;
    context.stroke();
  }
}

function line(view: View, a: Vec, b: Vec, colour: string, widthInMetres: number) {
  const { context } = view;
  const p = project(view, a);
  const q = project(view, b);
  context.beginPath();
  context.moveTo(p.x, p.y);
  context.lineTo(q.x, q.y);
  context.lineWidth = Math.max(1, widthInMetres * p.s);
  context.strokeStyle = colour;
  context.stroke();
}

export function box(
  view: View,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  top: string,
  front: string,
  side: string,
) {
  if (view.camera.y > y1) {
    shape(
      view,
      [
        { x: x0, y: y1, z: z0 },
        { x: x1, y: y1, z: z0 },
        { x: x1, y: y1, z: z1 },
        { x: x0, y: y1, z: z1 },
      ],
      top,
    );
  }
  if (x0 > 0) {
    shape(
      view,
      [
        { x: x0, y: y0, z: z0 },
        { x: x0, y: y1, z: z0 },
        { x: x0, y: y1, z: z1 },
        { x: x0, y: y0, z: z1 },
      ],
      side,
    );
  }
  if (x1 < 0) {
    shape(
      view,
      [
        { x: x1, y: y0, z: z0 },
        { x: x1, y: y1, z: z0 },
        { x: x1, y: y1, z: z1 },
        { x: x1, y: y0, z: z1 },
      ],
      side,
    );
  }
  shape(
    view,
    [
      { x: x0, y: y0, z: z0 },
      { x: x1, y: y0, z: z0 },
      { x: x1, y: y1, z: z0 },
      { x: x0, y: y1, z: z0 },
    ],
    front,
  );
}

function wallRect(view: View, x0: number, x1: number, y0: number, y1: number, fill: string) {
  shape(
    view,
    [
      { x: x0, y: y0, z: BACK_WALL },
      { x: x1, y: y0, z: BACK_WALL },
      { x: x1, y: y1, z: BACK_WALL },
      { x: x0, y: y1, z: BACK_WALL },
    ],
    fill,
  );
}

function drawWall(view: View, seconds: number) {
  const { context, width, height } = view;
  context.fillStyle = PALETTE.wall;
  context.fillRect(0, 0, width, height);
  const floorTop = project(view, { x: 0, y: 0, z: BACK_WALL }).y;
  context.fillStyle = PALETTE.floor;
  context.fillRect(0, floorTop, width, height - floorTop);
  for (let z = 1; z < BACK_WALL; z += 1) {
    line(view, { x: -12, y: 0, z }, { x: 12, y: 0, z }, PALETTE.floorLine, 0.02);
  }
  for (let x = -12; x <= 12; x += 1) {
    line(view, { x, y: 0, z: -1 }, { x, y: 0, z: BACK_WALL }, PALETTE.floorLine, 0.02);
  }
  wallRect(view, -14, 14, 0, 0.12, PALETTE.skirting);

  wallRect(view, -3.4, -1.2, 1.2, 2.6, "#bfe3f2");
  for (let y = 1.3; y < 2.6; y += 0.12) {
    line(view, { x: -3.4, y, z: BACK_WALL }, { x: -1.2, y, z: BACK_WALL }, "#e8e2d2", 0.05);
  }
  wallRect(view, -3.45, -1.15, 2.55, 2.68, PALETTE.leg);

  wallRect(view, -0.6, 1.0, 1.3, 2.3, PALETTE.pinboard);
  wallRect(view, -0.45, 0.05, 1.75, 2.2, PALETTE.paper);
  for (let y = 1.85; y < 2.15; y += 0.09) {
    line(
      view,
      { x: -0.38, y, z: BACK_WALL },
      { x: -0.02, y, z: BACK_WALL },
      PALETTE.paperLine,
      0.02,
    );
  }
  wallRect(view, 0.2, 0.55, 1.45, 1.95, PALETTE.mustard);
  wallRect(view, 0.62, 0.9, 1.9, 2.2, PALETTE.teal);
  wallRect(view, 0.15, 0.5, 2.0, 2.2, PALETTE.paper);

  const clock = project(view, { x: 2.0, y: 2.3, z: BACK_WALL });
  const radius = 0.28 * clock.s;
  const { context: c } = view;
  c.beginPath();
  c.arc(clock.x, clock.y, radius, 0, Math.PI * 2);
  c.fillStyle = PALETTE.paper;
  c.fill();
  c.lineWidth = Math.max(2, radius * 0.12);
  c.strokeStyle = INK;
  c.stroke();
  const hand = (angle: number, length: number) => {
    c.beginPath();
    c.moveTo(clock.x, clock.y);
    c.lineTo(
      clock.x + Math.sin(angle) * radius * length,
      clock.y - Math.cos(angle) * radius * length,
    );
    c.lineWidth = Math.max(1.5, radius * 0.08);
    c.stroke();
  };
  hand(seconds * 0.01, 0.5);
  hand(seconds * 0.12, 0.8);
}

function drawCabinet(view: View) {
  box(view, 2.6, 3.4, 0, 1.3, 8.2, 8.9, PALETTE.cabinetSide, PALETTE.cabinet, PALETTE.cabinetSide);
  for (const y of [0.35, 0.75, 1.1]) {
    box(view, 2.9, 3.1, y, y + 0.06, 8.18, 8.2, INK, PALETTE.leg, INK);
  }
  box(view, 2.7, 3.2, 1.3, 1.36, 8.3, 8.7, PALETTE.paper, PALETTE.paper, PALETTE.paper);
}

function drawPlant(view: View) {
  box(view, -4.3, -3.8, 0, 0.5, 7.6, 8.1, "#9a3f2c", PALETTE.plantPot, "#9a3f2c");
  const { context } = view;
  for (const [x, y, r] of [
    [-4.05, 0.9, 0.3],
    [-4.3, 1.2, 0.25],
    [-3.85, 1.25, 0.25],
    [-4.05, 1.5, 0.22],
  ]) {
    const q = project(view, { x, y, z: 7.85 });
    context.beginPath();
    context.ellipse(q.x, q.y, r * q.s, r * q.s * 1.4, 0.3, 0, Math.PI * 2);
    context.fillStyle = PALETTE.leaf;
    context.fill();
    context.lineWidth = 1.5;
    context.strokeStyle = INK;
    context.stroke();
  }
}

function drawDesk(view: View, x0: number, x1: number, z0: number, z1: number) {
  const top = 0.75;
  for (const [lx, lz] of [
    [x0 + 0.05, z1 - 0.1],
    [x1 - 0.1, z1 - 0.1],
    [x0 + 0.05, z0 + 0.05],
    [x1 - 0.1, z0 + 0.05],
  ]) {
    box(view, lx, lx + 0.06, 0, top - 0.05, lz, lz + 0.06, PALETTE.leg, PALETTE.leg, PALETTE.leg);
  }
  box(view, x0, x1, top - 0.06, top, z0, z1, PALETTE.desk, PALETTE.deskFront, PALETTE.deskSide);
}

function drawMonitor(view: View, x: number, z: number) {
  const y = 0.75;
  box(
    view,
    x - 0.12,
    x + 0.12,
    y,
    y + 0.06,
    z + 0.1,
    z + 0.35,
    PALETTE.crtSide,
    PALETTE.crt,
    PALETTE.crtSide,
  );
  box(
    view,
    x - 0.22,
    x + 0.22,
    y + 0.12,
    y + 0.42,
    z + 0.2,
    z + 0.5,
    PALETTE.crtSide,
    PALETTE.crtSide,
    PALETTE.crtSide,
  );
  box(
    view,
    x - 0.28,
    x + 0.28,
    y + 0.06,
    y + 0.52,
    z - 0.1,
    z + 0.2,
    PALETTE.crt,
    PALETTE.crt,
    PALETTE.crtSide,
  );
  shape(
    view,
    [
      { x: x - 0.22, y: y + 0.13, z: z - 0.101 },
      { x: x + 0.22, y: y + 0.13, z: z - 0.101 },
      { x: x + 0.22, y: y + 0.46, z: z - 0.101 },
      { x: x - 0.22, y: y + 0.46, z: z - 0.101 },
    ],
    PALETTE.screen,
  );
  for (let i = 0; i < 4; i++) {
    const ly = y + 0.4 - i * 0.07;
    line(
      view,
      { x: x - 0.17, y: ly, z: z - 0.102 },
      { x: x - 0.17 + 0.08 + ((i * 7) % 4) * 0.06, y: ly, z: z - 0.102 },
      PALETTE.screenText,
      0.02,
    );
  }
  box(
    view,
    x - 0.25,
    x + 0.25,
    y,
    y + 0.03,
    z - 0.45,
    z - 0.25,
    PALETTE.crtSide,
    PALETTE.crt,
    PALETTE.crtSide,
  );
}

function drawPapers(view: View, x: number, z: number, sheets: number) {
  const y = 0.75;
  for (let i = 0; i < sheets; i++) {
    const shift = (i % 2) * 0.02;
    box(
      view,
      x - 0.15 + shift,
      x + 0.15 + shift,
      y + i * 0.012,
      y + (i + 1) * 0.012,
      z - 0.2,
      z + 0.2,
      PALETTE.paper,
      PALETTE.paper,
      PALETTE.paper,
    );
  }
  const top = y + sheets * 0.012 + 0.001;
  for (let l = 0; l < 5; l++) {
    const lz = z - 0.14 + l * 0.07;
    line(
      view,
      { x: x - 0.11, y: top, z: lz },
      { x: x + 0.13, y: top, z: lz },
      PALETTE.paperLine,
      0.008,
    );
  }
}

function drawFolders(view: View, x: number, z: number) {
  const y = 0.75;
  box(
    view,
    x - 0.17,
    x + 0.17,
    y,
    y + 0.03,
    z - 0.22,
    z + 0.22,
    PALETTE.mustard,
    PALETTE.mustard,
    "#b98a2d",
  );
  box(
    view,
    x - 0.15,
    x + 0.19,
    y + 0.03,
    y + 0.06,
    z - 0.2,
    z + 0.24,
    PALETTE.teal,
    PALETTE.teal,
    "#2f6f6b",
  );
  box(
    view,
    x - 0.16,
    x + 0.16,
    y + 0.06,
    y + 0.09,
    z - 0.18,
    z + 0.2,
    PALETTE.terracotta,
    PALETTE.terracotta,
    "#9a3f2c",
  );
}

function drawPencilPot(view: View, x: number, z: number) {
  const y = 0.75;
  line(view, { x: x - 0.02, y, z }, { x: x - 0.05, y: y + 0.3, z }, PALETTE.mustard, 0.025);
  line(view, { x: x + 0.02, y, z }, { x: x + 0.05, y: y + 0.27, z }, PALETTE.terracotta, 0.025);
  line(view, { x, y, z }, { x: x + 0.01, y: y + 0.32, z }, PALETTE.teal, 0.025);
  box(
    view,
    x - 0.07,
    x + 0.07,
    y,
    y + 0.18,
    z - 0.07,
    z + 0.07,
    PALETTE.navy,
    PALETTE.navy,
    "#223650",
  );
}

function drawLamp(view: View, x: number, z: number) {
  const y = 0.75;
  box(
    view,
    x - 0.12,
    x + 0.12,
    y,
    y + 0.04,
    z - 0.12,
    z + 0.12,
    PALETTE.terracotta,
    PALETTE.terracotta,
    "#9a3f2c",
  );
  line(view, { x, y: y + 0.04, z }, { x: x + 0.15, y: y + 0.45, z: z - 0.05 }, INK, 0.025);
  line(
    view,
    { x: x + 0.15, y: y + 0.45, z: z - 0.05 },
    { x: x + 0.35, y: y + 0.5, z: z - 0.1 },
    INK,
    0.025,
  );
  shape(
    view,
    [
      { x: x + 0.28, y: y + 0.55, z: z - 0.1 },
      { x: x + 0.46, y: y + 0.52, z: z - 0.1 },
      { x: x + 0.5, y: y + 0.36, z: z - 0.1 },
      { x: x + 0.3, y: y + 0.38, z: z - 0.1 },
    ],
    PALETTE.terracotta,
  );
}

function drawChair(view: View, x: number, z: number) {
  const base = project(view, { x, y: 0.05, z });
  const { context } = view;
  context.lineWidth = Math.max(2, 0.05 * base.s);
  context.strokeStyle = INK;
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5 + 0.3;
    const end = project(view, {
      x: x + Math.cos(angle) * 0.32,
      y: 0.05,
      z: z + Math.sin(angle) * 0.32,
    });
    context.beginPath();
    context.moveTo(base.x, base.y);
    context.lineTo(end.x, end.y);
    context.stroke();
  }
  line(view, { x, y: 0.05, z }, { x, y: 0.45, z }, INK, 0.05);
  box(
    view,
    x - 0.23,
    x + 0.23,
    0.6,
    1.05,
    z + 0.22,
    z + 0.3,
    PALETTE.chair,
    PALETTE.chair,
    "#2f4a60",
  );
  box(
    view,
    x - 0.25,
    x + 0.25,
    0.45,
    0.55,
    z - 0.25,
    z + 0.25,
    PALETTE.chair,
    PALETTE.chair,
    "#2f4a60",
  );
}

function fanFace(view: View, x: number, y: number, radius: number, turn: number) {
  const { context } = view;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fillStyle = "#e9eef0";
  context.fill();
  context.lineWidth = 2;
  context.strokeStyle = INK;
  context.stroke();
  for (let i = 0; i < 3; i++) {
    const angle = turn + (i * Math.PI * 2) / 3;
    context.beginPath();
    context.ellipse(
      x + Math.cos(angle) * radius * 0.45,
      y + Math.sin(angle) * radius * 0.45,
      radius * 0.4,
      radius * 0.16,
      angle,
      0,
      Math.PI * 2,
    );
    context.fillStyle = PALETTE.teal;
    context.fill();
    context.stroke();
  }
  context.beginPath();
  context.arc(x, y, radius * 0.1, 0, Math.PI * 2);
  context.fillStyle = INK;
  context.fill();
}

function ribbons(view: View, from: Vec, direction: Vec, strength: number, seconds: number) {
  const { context } = view;
  const length = 0.25 + strength * 0.18;
  const colours = [PALETTE.terracotta, PALETTE.mustard, PALETTE.navy];
  colours.forEach((colour, i) => {
    const offset = 0.15 - i * 0.15;
    context.beginPath();
    for (let t = 0; t <= 10; t++) {
      const along = (t / 10) * length;
      const wave = Math.sin(seconds * 10 + t * 0.9 + i) * 0.03 * (t / 10);
      const q = project(view, {
        x: from.x + direction.x * along + (direction.x === 0 ? offset : 0),
        y: from.y + offset - along * 0.15 + wave,
        z: from.z + direction.z * along,
      });
      if (t === 0) context.moveTo(q.x, q.y);
      else context.lineTo(q.x, q.y);
    }
    context.lineWidth = Math.max(3, 0.04 * project(view, from).s);
    context.strokeStyle = colour;
    context.lineCap = "round";
    context.stroke();
  });
}

export function drawDeskFan(view: View, x: number, z: number, push: number, seconds: number) {
  const y = 0.75;
  const centre = { x, y: y + 0.42, z };
  box(
    view,
    x - 0.16,
    x + 0.16,
    y,
    y + 0.05,
    z - 0.12,
    z + 0.12,
    PALETTE.cabinet,
    PALETTE.cabinet,
    PALETTE.cabinetSide,
  );
  line(view, { x, y: y + 0.05, z }, centre, INK, 0.04);
  const c = project(view, centre);
  fanFace(view, c.x, c.y, 0.26 * c.s, seconds * (2 + Math.abs(push) * 6));
  const direction = Math.sign(push);
  ribbons(
    view,
    { x: x + direction * 0.2, y: centre.y, z },
    { x: direction, y: 0, z: 0 },
    Math.abs(push),
    seconds,
  );
}

export function drawFloorFan(view: View, x: number, z: number, strength: number, seconds: number) {
  const centre = { x, y: 1.0, z };
  box(view, x - 0.3, x + 0.3, 0, 0.06, z - 0.2, z + 0.2, PALETTE.leg, PALETTE.leg, PALETTE.leg);
  line(view, { x, y: 0.06, z }, centre, INK, 0.06);
  const c = project(view, centre);
  fanFace(view, c.x, c.y, 0.45 * c.s, seconds * (2 + strength * 6));
  ribbons(view, { x, y: centre.y, z: z - 0.1 }, { x: 0, y: 0, z: -1 }, strength, seconds);
}

export function drawCeilingFan(
  view: View,
  x: number,
  z: number,
  strength: number,
  seconds: number,
) {
  const { context } = view;
  const y = 2.9;
  line(view, { x, y: 4, z }, { x, y, z }, INK, 0.05);
  const turn = seconds * (2 + strength * 3);
  for (let i = 0; i < 4; i++) {
    const angle = turn + (i * Math.PI) / 2;
    const along = (r: number, side: number) => ({
      x: x + Math.cos(angle) * r - Math.sin(angle) * side,
      y,
      z: z + Math.sin(angle) * r + Math.cos(angle) * side,
    });
    shape(
      view,
      [along(0.12, -0.08), along(0.75, -0.12), along(0.75, 0.12), along(0.12, 0.08)],
      PALETTE.deskSide,
    );
  }
  const hub = project(view, { x, y, z });
  context.beginPath();
  context.arc(hub.x, hub.y, 0.12 * hub.s, 0, Math.PI * 2);
  context.fillStyle = PALETTE.mustard;
  context.fill();
  context.lineWidth = 2;
  context.strokeStyle = INK;
  context.stroke();
  context.lineCap = "round";
  for (let i = 0; i < 10; i++) {
    const fall = (((i * 0.37 + seconds * (0.4 + strength * 0.25)) % 1) + 1) % 1;
    const sx = x + (Math.cos(i * 2.4) * 0.6 * ((i % 3) + 1)) / 3;
    const sz = z + (Math.sin(i * 2.4) * 0.6 * ((i % 3) + 1)) / 3;
    const top = y - 0.2 - fall * 2.4;
    const a = project(view, { x: sx, y: top, z: sz });
    const b = project(view, { x: sx, y: top - 0.25 - strength * 0.08, z: sz });
    context.beginPath();
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
    context.lineWidth = Math.max(2, 0.025 * a.s);
    context.strokeStyle = `rgba(47, 74, 110, ${0.55 * Math.sin(fall * Math.PI)})`;
    context.stroke();
  }
}

export function drawFanBehind(view: View, strength: number, seconds: number) {
  const { context, width, height } = view;
  const radius = Math.min(width, height) * 0.22;
  context.save();
  context.globalAlpha = 0.9;
  fanFace(view, radius * 0.35, height + radius * 0.2, radius, seconds * (2 + strength * 6));
  fanFace(
    view,
    width - radius * 0.35,
    height + radius * 0.2,
    radius,
    -seconds * (2 + strength * 6),
  );
  context.restore();
}

export function drawRoom(view: View, seconds: number) {
  drawWall(view, seconds);
  drawCabinet(view);
  drawPlant(view);
  drawDesk(view, -3.6, -1.8, 5.2, 6.4);
  drawMonitor(view, -2.8, 5.9);
  drawPapers(view, -2.1, 5.6, 6);
  drawDesk(view, 1.8, 3.6, 5.2, 6.4);
  drawFolders(view, 2.3, 5.8);
  drawPencilPot(view, 3.2, 6.1);
  drawLamp(view, 2.7, 6.2);
  drawChair(view, 2.6, 4.6);
  drawDesk(view, -3.0, -1.75, 3.0, 3.9);
  drawPapers(view, -2.6, 3.4, 9);
  drawDesk(view, 1.75, 3.0, 3.0, 3.9);
  drawFolders(view, 2.3, 3.4);
  drawPencilPot(view, 2.75, 3.7);
}
