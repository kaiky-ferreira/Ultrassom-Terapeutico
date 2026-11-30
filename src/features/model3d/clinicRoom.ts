import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createCanvas, toTexture, type Track } from "./textures";

export const BACK_Z = -1.7;
const WALL_X = 3.4;
const WALL_HEIGHT = 2.8;

function woodFloorTexture() {
  const { canvas, context: ctx } = createCanvas(1024, 1024);
  const plankHeight = 128;

  for (let row = 0; row < 8; row++) {
    const shade = 168 + ((row * 37) % 28);
    ctx.fillStyle = `rgb(${shade + 22}, ${shade - 8}, ${shade - 52})`;
    ctx.fillRect(0, row * plankHeight, 1024, plankHeight);

    // Emendas deslocadas e veios sutis.
    const offset = (row % 2) * 256 + row * 40;
    for (let x = -offset; x < 1024; x += 512) {
      ctx.fillStyle = "rgba(60, 38, 20, 0.35)";
      ctx.fillRect(x, row * plankHeight, 3, plankHeight);
    }
    for (let line = 0; line < 14; line++) {
      ctx.strokeStyle = `rgba(90, 58, 30, ${0.05 + (line % 3) * 0.03})`;
      ctx.beginPath();
      const y = row * plankHeight + 8 + line * 8.5;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(300, y + 3, 700, y - 3, 1024, y + 1);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(60, 38, 20, 0.45)";
    ctx.fillRect(0, row * plankHeight, 1024, 3);
  }

  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.2, 1.9);
  return texture;
}

function signTexture() {
  const { canvas, context: ctx } = createCanvas(900, 220);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 900, 220);
  ctx.strokeStyle = "#1e7f78";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 880, 200);

  // Ícone de ondas sonoras.
  ctx.strokeStyle = "#1e7f78";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  [28, 52, 76].forEach((radius) => {
    ctx.beginPath();
    ctx.arc(120, 110, radius, -0.9, 0.9);
    ctx.stroke();
  });
  ctx.fillStyle = "#1e7f78";
  ctx.beginPath();
  ctx.arc(104, 110, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#123f3c";
  ctx.font = "bold 84px Georgia, serif";
  ctx.textBaseline = "middle";
  ctx.fillText("FISIOTERAPIA", 235, 92);
  ctx.fillStyle = "#1e7f78";
  ctx.font = "34px sans-serif";
  ctx.fillText("Reabilitação e movimento", 240, 164);
  return toTexture(canvas);
}

function posterTexture() {
  const { canvas, context: ctx } = createCanvas(420, 580);
  ctx.fillStyle = "#fbfaf6";
  ctx.fillRect(0, 0, 420, 580);
  ctx.strokeStyle = "#1e7f78";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 404, 564);

  ctx.fillStyle = "#123f3c";
  ctx.font = "bold 40px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("ANATOMIA", 210, 66);
  ctx.font = "26px sans-serif";
  ctx.fillText("Articulação do joelho", 210, 100);

  const bone = "#eadcc2";
  const edge = "#a8916a";
  ctx.lineWidth = 3;
  ctx.strokeStyle = edge;
  ctx.fillStyle = bone;
  // Fêmur
  ctx.beginPath();
  ctx.roundRect(172, 130, 76, 190, 26);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(190, 330, 40, 34, 0, 0, Math.PI * 2);
  ctx.ellipse(232, 330, 40, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Tíbia e fíbula
  ctx.beginPath();
  ctx.roundRect(176, 378, 68, 160, 22);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(256, 392, 24, 146, 12);
  ctx.fill();
  ctx.stroke();
  // Patela
  ctx.fillStyle = "#f4ead6";
  ctx.beginPath();
  ctx.ellipse(210, 360, 22, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#123f3c";
  ctx.font = "22px sans-serif";
  ctx.textAlign = "left";
  [
    ["Fêmur", 262, 200],
    ["Patela", 252, 362],
    ["Tíbia", 286, 470],
    ["Fíbula", 290, 520],
  ].forEach(([label, x, y]) => {
    ctx.strokeStyle = "#1e7f78";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Number(x) - 14, Number(y) - 6);
    ctx.lineTo(Number(x) - 4, Number(y) - 6);
    ctx.stroke();
    ctx.fillText(String(label), Number(x), Number(y));
  });
  return toTexture(canvas);
}

function skyTexture() {
  const { canvas, context: ctx } = createCanvas(256, 320);
  const gradient = ctx.createLinearGradient(0, 0, 0, 320);
  gradient.addColorStop(0, "#8ec9ee");
  gradient.addColorStop(1, "#eaf7ff");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  [
    [70, 90, 60, 18],
    [150, 120, 80, 22],
    [90, 200, 70, 16],
  ].forEach(([x, y, w, h]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  return toTexture(canvas);
}

/** Sala da clínica: piso, paredes, janela, placa, pôster, armário, planta e banco. */
export function buildClinicRoom(track: Track) {
  const room = new THREE.Group();

  const addMesh = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: [number, number, number],
    parent: THREE.Object3D = room
  ) => {
    const mesh = new THREE.Mesh(track(geometry), track(material));
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  };

  // Piso
  const floor = addMesh(
    new THREE.PlaneGeometry(2 * WALL_X, 7),
    new THREE.MeshStandardMaterial({ map: track(woodFloorTexture()), roughness: 0.55 }),
    [0, 0, 0.9]
  );
  floor.rotation.x = -Math.PI / 2;

  // Paredes
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xeef6f5, roughness: 0.95 });
  addMesh(
    new THREE.PlaneGeometry(2 * WALL_X, WALL_HEIGHT),
    wallMaterial,
    [0, WALL_HEIGHT / 2, BACK_Z]
  );
  const leftWall = addMesh(
    new THREE.PlaneGeometry(7, WALL_HEIGHT),
    wallMaterial,
    [-WALL_X, WALL_HEIGHT / 2, 0.9]
  );
  leftWall.rotation.y = Math.PI / 2;
  const rightWall = addMesh(
    new THREE.PlaneGeometry(7, WALL_HEIGHT),
    wallMaterial,
    [WALL_X, WALL_HEIGHT / 2, 0.9]
  );
  rightWall.rotation.y = -Math.PI / 2;

  // Faixa colorida na parte de baixo da parede e rodapé
  const wainscot = new THREE.MeshStandardMaterial({ color: 0xa9d6cf, roughness: 0.8 });
  addMesh(new THREE.BoxGeometry(2 * WALL_X, 0.95, 0.03), wainscot, [0, 0.475, BACK_Z + 0.015]);
  addMesh(
    new THREE.BoxGeometry(2 * WALL_X, 0.05, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
    [0, 0.95, BACK_Z + 0.03]
  );
  addMesh(
    new THREE.BoxGeometry(0.03, 0.95, 7),
    wainscot,
    [-WALL_X + 0.015, 0.475, 0.9]
  );
  addMesh(
    new THREE.BoxGeometry(0.03, 0.95, 7),
    wainscot,
    [WALL_X - 0.015, 0.475, 0.9]
  );

  // Janela com vista para o céu
  const frameMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const windowGroup = new THREE.Group();
  windowGroup.position.set(1.9, 1.55, BACK_Z + 0.02);
  room.add(windowGroup);
  addMesh(
    new THREE.PlaneGeometry(1.2, 1.0),
    new THREE.MeshBasicMaterial({ map: track(skyTexture()), toneMapped: false }),
    [0, 0, 0.005],
    windowGroup
  );
  addMesh(new THREE.BoxGeometry(1.32, 0.06, 0.07), frameMaterial, [0, 0.53, 0.03], windowGroup);
  addMesh(new THREE.BoxGeometry(1.32, 0.06, 0.07), frameMaterial, [0, -0.53, 0.03], windowGroup);
  addMesh(new THREE.BoxGeometry(0.06, 1.12, 0.07), frameMaterial, [-0.63, 0, 0.03], windowGroup);
  addMesh(new THREE.BoxGeometry(0.06, 1.12, 0.07), frameMaterial, [0.63, 0, 0.03], windowGroup);
  addMesh(new THREE.BoxGeometry(0.03, 1.0, 0.04), frameMaterial, [0, 0, 0.03], windowGroup);
  addMesh(new THREE.BoxGeometry(1.2, 0.03, 0.04), frameMaterial, [0, 0.05, 0.03], windowGroup);
  addMesh(new THREE.BoxGeometry(1.45, 0.05, 0.16), frameMaterial, [0, -0.58, 0.07], windowGroup);

  // Placa da clínica
  addMesh(
    new THREE.PlaneGeometry(1.5, 0.37),
    new THREE.MeshStandardMaterial({ map: track(signTexture()), roughness: 0.6 }),
    [-0.75, 2.1, BACK_Z + 0.015]
  );

  // Pôster de anatomia, com moldura
  addMesh(
    new THREE.PlaneGeometry(0.62, 0.86),
    new THREE.MeshStandardMaterial({ map: track(posterTexture()), roughness: 0.7 }),
    [-2.35, 1.5, BACK_Z + 0.025]
  );
  addMesh(
    new THREE.BoxGeometry(0.68, 0.92, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x2c3e3c, roughness: 0.5 }),
    [-2.35, 1.5, BACK_Z + 0.012]
  );

  // Armário com gavetas
  const cabinet = new THREE.Group();
  cabinet.position.set(2.65, 0, BACK_Z + 0.3);
  room.add(cabinet);
  addMesh(
    track(new RoundedBoxGeometry(1.1, 0.88, 0.5, 3, 0.012)),
    new THREE.MeshStandardMaterial({ color: 0xf6f8f8, roughness: 0.5 }),
    [0, 0.44, 0],
    cabinet
  );
  const handleMaterial = new THREE.MeshStandardMaterial({
    color: 0xb9c2c6,
    metalness: 0.9,
    roughness: 0.3,
  });
  [0.15, 0.44, 0.73].forEach((y) => {
    addMesh(new THREE.BoxGeometry(1.04, 0.012, 0.01), new THREE.MeshStandardMaterial({ color: 0xcfd8d8 }), [0, y - 0.13, 0.252], cabinet);
    addMesh(new THREE.BoxGeometry(0.26, 0.02, 0.02), handleMaterial, [0, y, 0.262], cabinet);
  });

  // Toalhas dobradas sobre o armário
  const towelColors = [0xffffff, 0xcfe9e5, 0xffffff];
  towelColors.forEach((color, index) => {
    addMesh(
      track(new RoundedBoxGeometry(0.34, 0.05, 0.24, 3, 0.012)),
      new THREE.MeshStandardMaterial({ color, roughness: 0.95 }),
      [-0.3, 0.905 + index * 0.05, 0.02],
      cabinet
    );
  });

  // Planta
  const plant = new THREE.Group();
  plant.position.set(0.32, 0.88, -0.02);
  cabinet.add(plant);
  addMesh(
    new THREE.CylinderGeometry(0.1, 0.075, 0.2, 24),
    new THREE.MeshStandardMaterial({ color: 0xc8744b, roughness: 0.8 }),
    [0, 0.1, 0],
    plant
  );
  const leafGeometry = track(new THREE.SphereGeometry(1, 14, 10));
  leafGeometry.translate(0, 1, 0);
  const leafMaterial = track(
    new THREE.MeshStandardMaterial({ color: 0x3f8f5a, roughness: 0.6, side: THREE.DoubleSide })
  );
  for (let index = 0; index < 9; index++) {
    const pivot = new THREE.Group();
    pivot.position.y = 0.2;
    pivot.rotation.y = (index / 9) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeometry, leafMaterial);
    leaf.scale.set(0.035, 0.2 + (index % 3) * 0.04, 0.012);
    leaf.rotation.z = 0.25 + (index % 4) * 0.12;
    pivot.add(leaf);
    plant.add(pivot);
  }

  // Banco com rodinhas
  const stool = new THREE.Group();
  stool.position.set(-2.1, 0, -0.9);
  room.add(stool);
  addMesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.06, 32),
    new THREE.MeshStandardMaterial({ color: 0x2e6f6a, roughness: 0.5 }),
    [0, 0.53, 0],
    stool
  );
  addMesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.4, 16),
    new THREE.MeshStandardMaterial({ color: 0xb9c2c6, metalness: 0.9, roughness: 0.3 }),
    [0, 0.3, 0],
    stool
  );
  for (let index = 0; index < 5; index++) {
    const arm = addMesh(
      new THREE.BoxGeometry(0.3, 0.02, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x2b3436, roughness: 0.5 }),
      [0, 0.06, 0],
      stool
    );
    arm.rotation.y = (index / 5) * Math.PI * 2;
    arm.translateX(0.15);
  }

  return room;
}
