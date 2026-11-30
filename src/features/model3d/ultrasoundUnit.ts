import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  averageIntensity,
  formatIntensity,
  formatTime,
  isEmitting,
  MAX_INTENSITY,
  type ButtonId,
  type DeviceState,
} from "./deviceState";
import { createCanvas, toTexture, type Track } from "./textures";

// Medidas do painel (metros), compartilhadas entre a textura impressa e os botões 3D.
const PANEL_WIDTH = 0.48;
const PANEL_DEPTH = 0.22;
const DECAL_W = 1024;
const DECAL_H = Math.round((DECAL_W * PANEL_DEPTH) / PANEL_WIDTH);
const BUTTON_RADIUS = 0.0165;
const COLUMNS = [0.03, 0.085, 0.14, 0.195];
const ROWS = [-0.06, 0, 0.06];

type ButtonDef = {
  id: ButtonId;
  label: string;
  col: number;
  row: number;
  color: number;
};

const BUTTONS: ButtonDef[] = [
  { id: "power", label: "LIGA", col: 0, row: 0, color: 0xd9534f },
  { id: "f1", label: "1 MHz", col: 1, row: 0, color: 0xf3f7f7 },
  { id: "f3", label: "3 MHz", col: 2, row: 0, color: 0xf3f7f7 },
  { id: "cont", label: "CONT.", col: 3, row: 0, color: 0xf3f7f7 },
  { id: "puls", label: "PULS.", col: 0, row: 1, color: 0xf3f7f7 },
  { id: "duty", label: "CICLO", col: 1, row: 1, color: 0xf3f7f7 },
  { id: "timeUp", label: "TEMPO +", col: 2, row: 1, color: 0xf3f7f7 },
  { id: "timeDown", label: "TEMPO -", col: 3, row: 1, color: 0xf3f7f7 },
  { id: "intDown", label: "INT. -", col: 0, row: 2, color: 0xf3f7f7 },
  { id: "intUp", label: "INT. +", col: 1, row: 2, color: 0xf3f7f7 },
  { id: "gel", label: "GEL", col: 2, row: 2, color: 0x7fd3e6 },
  { id: "start", label: "INICIAR", col: 3, row: 2, color: 0x3aa76d },
];

function isActive(id: ButtonId, state: DeviceState) {
  switch (id) {
    case "power":
      return state.power;
    case "f1":
      return state.power && state.frequency === 1;
    case "f3":
      return state.power && state.frequency === 3;
    case "cont":
      return state.power && state.mode === "continuous";
    case "puls":
      return state.power && state.mode === "pulsed";
    case "duty":
      return state.power && state.mode === "pulsed";
    case "gel":
      return state.power && state.gel;
    case "start":
      return isEmitting(state);
    default:
      return false;
  }
}

/** Impressão do painel: títulos e rótulos de cada botão. */
function drawPanelDecal(context: CanvasRenderingContext2D) {
  const px = DECAL_W / PANEL_WIDTH;
  const toX = (x: number) => (x + PANEL_WIDTH / 2) * px;
  const toY = (z: number) => (z + PANEL_DEPTH / 2) * px;

  context.fillStyle = "#e6edef";
  context.fillRect(0, 0, DECAL_W, DECAL_H);
  context.fillStyle = "#d3dde0";
  context.fillRect(0, 0, DECAL_W, toY(-0.092));

  context.textAlign = "center";
  context.fillStyle = "#1e7f78";
  context.font = "bold 24px sans-serif";
  context.fillText("ULTRAFISIO PRO", toX(0.115), toY(-0.1));

  context.fillStyle = "#37484c";
  context.font = "bold 19px sans-serif";
  BUTTONS.forEach((button) => {
    context.fillText(
      button.label,
      toX(COLUMNS[button.col]),
      toY(ROWS[button.row] + BUTTON_RADIUS + 0.017)
    );
  });
  context.fillText("INTENSIDADE", toX(-0.12), toY(0.103));

  // Moldura do display
  context.fillStyle = "#1b2528";
  context.beginPath();
  context.roundRect(toX(-0.23), toY(-0.092), 0.22 * px, 0.128 * px, 14);
  context.fill();
}

function drawDisplay(context: CanvasRenderingContext2D, state: DeviceState) {
  const w = 512;
  const h = 256;
  context.clearRect(0, 0, w, h);
  context.fillStyle = state.power ? "#062826" : "#0b1010";
  context.fillRect(0, 0, w, h);

  if (!state.power) {
    context.fillStyle = "#1b2b2b";
    context.font = "28px monospace";
    context.textAlign = "center";
    context.fillText("DESLIGADO", w / 2, h / 2 + 10);
    return;
  }

  const bright = "#8ff5e3";
  const dim = "#3fa596";
  context.textAlign = "left";
  context.fillStyle = bright;
  context.font = "bold 78px monospace";
  context.fillText(`${state.frequency} MHz`, 20, 82);

  context.textAlign = "right";
  context.fillStyle = "#ffffff";
  context.font = "bold 62px monospace";
  context.fillText(formatTime(state.remaining), w - 20, 78);

  context.textAlign = "left";
  context.fillStyle = bright;
  context.font = "bold 40px monospace";
  context.fillText(`${formatIntensity(state.intensityTenths)} W/cm²`, 20, 138);

  // Barra de intensidade
  const segments = 15;
  const filled = Math.round((state.intensityTenths / MAX_INTENSITY) * segments);
  for (let index = 0; index < segments; index++) {
    context.fillStyle = index < filled ? bright : "#12403c";
    context.fillRect(20 + index * 17, 152, 12, 14);
  }

  context.fillStyle = dim;
  context.font = "28px monospace";
  const modeText =
    state.mode === "continuous"
      ? "CONTINUO 100%"
      : `PULSADO ${state.duty}%  Imed ${formatIntensity(Math.round(averageIntensity(state) * 10))}`;
  context.fillText(modeText, 20, 200);

  const emitting = isEmitting(state);
  context.fillStyle = emitting ? (state.gel ? "#7dff9a" : "#ff8a7a") : "#ffd166";
  context.font = "bold 26px monospace";
  context.fillText(
    emitting ? (state.gel ? "● EMITINDO" : "● SEM GEL!") : "PRONTO",
    20,
    238
  );
  context.fillStyle = dim;
  context.font = "20px monospace";
  context.textAlign = "right";
  context.fillText("ERA 3,5cm²  BNR 4:1", w - 20, 238);
}

export type UltrasoundUnit = {
  group: THREE.Group;
  /** Superfícies clicáveis (cada uma com `userData.id`). */
  hitTargets: THREE.Object3D[];
  /** Ponto de saída do cabo, no aparelho. */
  connector: THREE.Object3D;
  update: (state: DeviceState, hovered: ButtonId | null) => void;
};

export function buildUltrasoundUnit(track: Track): UltrasoundUnit {
  const group = new THREE.Group();

  const steel = track(new THREE.MeshStandardMaterial({ color: 0xc4ccd0, metalness: 0.85, roughness: 0.3 }));
  const rubber = track(new THREE.MeshStandardMaterial({ color: 0x1f2528, roughness: 0.7 }));
  const shell = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f7f8,
      roughness: 0.35,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
    })
  );
  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: [number, number, number],
    parent: THREE.Object3D = group
  ) => {
    const mesh = new THREE.Mesh(track(geometry), material);
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  };

  // Carrinho: base, rodinhas, coluna, prateleira e tampo
  add(new RoundedBoxGeometry(0.58, 0.04, 0.5, 3, 0.015), rubber, [0, 0.09, 0]);
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const wheel = add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), rubber, [sx * 0.24, 0.045, sz * 0.19]);
      wheel.rotation.z = Math.PI / 2;
    });
  });
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 20), steel, [0, 0.43, 0]);
  add(new RoundedBoxGeometry(0.5, 0.022, 0.42, 3, 0.008), shell, [0, 0.43, 0.01]);
  add(new RoundedBoxGeometry(0.54, 0.03, 0.46, 3, 0.012), shell, [0, 0.76, 0]);

  // Corpo do aparelho
  add(new RoundedBoxGeometry(0.5, 0.2, 0.4, 5, 0.03), shell, [0, 0.875, -0.02]);

  // Painel inclinado
  const panel = new THREE.Group();
  panel.position.set(0, 0.99, 0.1);
  panel.rotation.x = 0.5; // a face do painel aponta para cima e para quem opera
  group.add(panel);
  add(new RoundedBoxGeometry(PANEL_WIDTH + 0.02, 0.03, PANEL_DEPTH + 0.02, 3, 0.01), shell, [0, 0, 0], panel);

  const decal = createCanvas(DECAL_W, DECAL_H);
  drawPanelDecal(decal.context);
  const decalMesh = add(
    new THREE.PlaneGeometry(PANEL_WIDTH, PANEL_DEPTH),
    new THREE.MeshStandardMaterial({ map: track(toTexture(decal.canvas)), roughness: 0.5 }),
    [0, 0.0155, 0],
    panel
  );
  decalMesh.rotation.x = -Math.PI / 2;

  // Display
  const displayCanvas = createCanvas(512, 256);
  const displayTexture = track(toTexture(displayCanvas.canvas));
  const display = add(
    new THREE.PlaneGeometry(0.2, 0.1),
    new THREE.MeshBasicMaterial({ map: displayTexture, toneMapped: false }),
    [-0.12, 0.0166, -0.03],
    panel
  );
  display.rotation.x = -Math.PI / 2;

  // Botão rotativo de intensidade
  const knob = new THREE.Group();
  knob.position.set(-0.12, 0.0165, 0.062);
  panel.add(knob);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 32), steel, [0, 0.003, 0], knob);
  add(new THREE.CylinderGeometry(0.024, 0.026, 0.022, 32), rubber, [0, 0.016, 0], knob);
  add(new THREE.BoxGeometry(0.004, 0.003, 0.018), track(new THREE.MeshBasicMaterial({ color: 0xffffff })), [0, 0.0285, -0.008], knob);

  // Botões
  const hitTargets: THREE.Object3D[] = [];
  const buttonMeshes = new Map<ButtonId, THREE.Mesh>();
  const slopGeometry = track(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12));
  const slopMaterial = track(new THREE.MeshBasicMaterial({ visible: false }));
  const buttonGeometry = track(new THREE.CylinderGeometry(0.0148, BUTTON_RADIUS, 0.01, 28));

  BUTTONS.forEach((def) => {
    const material = track(
      new THREE.MeshPhysicalMaterial({
        color: def.color,
        roughness: 0.35,
        clearcoat: 0.5,
        emissive: 0x000000,
      })
    );
    const mesh = new THREE.Mesh(buttonGeometry, material);
    mesh.position.set(COLUMNS[def.col], 0.02, ROWS[def.row]);
    mesh.userData.id = def.id;
    panel.add(mesh);
    buttonMeshes.set(def.id, mesh);
    hitTargets.push(mesh);

    // Área de clique maior que o botão (e invisível), para facilitar o toque.
    const slop = new THREE.Mesh(slopGeometry, slopMaterial);
    slop.position.copy(mesh.position);
    slop.userData.id = def.id;
    panel.add(slop);
    hitTargets.push(slop);
  });

  // Conector do cabo, na lateral voltada para a maca (esquerda)
  const connector = new THREE.Object3D();
  connector.position.set(-0.255, 0.87, 0.04);
  group.add(connector);
  const socket = add(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 20), rubber, [-0.255, 0.87, 0.04]);
  socket.rotation.z = Math.PI / 2;

  // Suporte do transdutor, na lateral direita
  add(new RoundedBoxGeometry(0.06, 0.07, 0.12, 3, 0.012), rubber, [0.285, 0.9, 0]);

  // Frasco de gel na prateleira
  const bottleProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.035, 0),
    new THREE.Vector2(0.04, 0.02),
    new THREE.Vector2(0.04, 0.13),
    new THREE.Vector2(0.03, 0.16),
    new THREE.Vector2(0.014, 0.18),
    new THREE.Vector2(0.014, 0.2),
    new THREE.Vector2(0, 0.2),
  ];
  add(
    new THREE.LatheGeometry(bottleProfile, 28),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0x4aa8d8,
        roughness: 0.15,
        clearcoat: 1,
        transparent: true,
        opacity: 0.85,
      })
    ),
    [0.14, 0.442, 0.03]
  );
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 20), shell, [0.14, 0.655, 0.03]);

  // Atualiza o display, as luzes dos botões e o botão rotativo.
  let lastKey = "";
  const update = (state: DeviceState, hovered: ButtonId | null) => {
    const key = JSON.stringify(state);
    if (key !== lastKey) {
      lastKey = key;
      drawDisplay(displayCanvas.context, state);
      displayTexture.needsUpdate = true;
      knob.rotation.y = -Math.PI * 0.75 + (state.intensityTenths / MAX_INTENSITY) * Math.PI * 1.5;
    }

    buttonMeshes.forEach((mesh, id) => {
      const material = mesh.material as THREE.MeshPhysicalMaterial;
      const active = isActive(id, state);
      const isHovered = hovered === id;

      material.emissive.setHex(active ? 0x2ee6c8 : isHovered ? 0xffffff : 0x000000);
      material.emissiveIntensity = active ? 0.55 : isHovered ? 0.25 : 0;
      mesh.position.y = isHovered ? 0.017 : 0.02;
    });
  };

  return { group, hitTargets, connector, update };
}
