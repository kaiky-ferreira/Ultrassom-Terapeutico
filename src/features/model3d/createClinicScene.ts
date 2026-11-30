import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildClinicRoom } from "./clinicRoom";
import {
  averageIntensity,
  initialDeviceState,
  isEmitting,
  type ButtonId,
  type DeviceState,
} from "./deviceState";
import { buildPatientTable, KNEE_TOP } from "./patientTable";
import type { Track } from "./textures";
import { buildTransducer } from "./transducer";
import { buildUltrasoundUnit } from "./ultrasoundUnit";

export type ViewName = "clinica" | "aparelho" | "transdutor";

export type SceneController = {
  setDevice: (state: DeviceState) => void;
  setView: (view: ViewName) => void;
  /** Progresso da rolagem da página, de 0 a 1. */
  setScroll: (progress: number) => void;
  /** Posição do mouse, de -1 a 1 em cada eixo. */
  setPointer: (x: number, y: number) => void;
  resize: (width: number, height: number) => void;
  /** Liga/desliga o laço de animação (ex.: quando fora da tela). */
  setActive: (active: boolean) => void;
  dispose: () => void;
};

type CameraPose = {
  target: [number, number, number];
  distance: number;
  yaw: number;
  pitch: number;
};

const VIEWS: Record<ViewName, CameraPose> = {
  clinica: { target: [0.7, 0.88, 0], distance: 5.4, yaw: 0.02, pitch: 0.24 },
  aparelho: { target: [1.92, 1.0, 0.0], distance: 1.75, yaw: -0.4, pitch: 0.75 },
  transdutor: { target: [0.5, 1.12, 0.1], distance: 1.55, yaw: -0.2, pitch: 0.35 },
};

const RING_COUNT = 14;
const DEVICE_POSITION = new THREE.Vector3(1.95, 0, -0.1);
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function createClinicScene(
  canvas: HTMLCanvasElement,
  options: { reducedMotion: boolean; onPress: (id: ButtonId) => void }
): SceneController {
  // Lança erro se o navegador não tiver WebGL; o chamador usa uma imagem no lugar.
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const disposables: { dispose: () => void }[] = [];
  const track: Track = (item) => {
    disposables.push(item);
    return item;
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdce8e8);

  // Reflexos suaves nos materiais (plástico, metal, verniz).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 40);

  // ---- Luzes ---------------------------------------------------------------
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c9c8, 0.7));
  const key = new THREE.DirectionalLight(0xfff3e2, 2.3);
  key.position.set(2.5, 4, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -3.5;
  key.shadow.camera.right = 3.5;
  key.shadow.camera.top = 3;
  key.shadow.camera.bottom = -2;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  const windowLight = new THREE.DirectionalLight(0xcfe6ff, 0.9);
  windowLight.position.set(2, 2.5, -3);
  scene.add(windowLight);

  // ---- Objetos ---------------------------------------------------------------
  scene.add(buildClinicRoom(track));

  const patient = buildPatientTable(track);
  scene.add(patient.group);

  const unit = buildUltrasoundUnit(track);
  unit.group.position.copy(DEVICE_POSITION);
  unit.group.rotation.y = -0.4; // virado para a maca e para a câmera
  scene.add(unit.group);
  unit.group.updateMatrixWorld(true);
  const connectorWorld = new THREE.Vector3();
  unit.connector.getWorldPosition(connectorWorld);

  const transducer = buildTransducer(track);
  transducer.position.copy(KNEE_TOP);
  scene.add(transducer);

  // Cabo: refeito a cada movimento do transdutor para continuar ligado ao aparelho.
  const cableMaterial = track(new THREE.MeshStandardMaterial({ color: 0x1f2528, roughness: 0.6 }));
  const cable = new THREE.Mesh(new THREE.BufferGeometry(), cableMaterial);
  cable.castShadow = true;
  scene.add(cable);
  const lastCableTop = new THREE.Vector3(Infinity, 0, 0);

  const rebuildCable = (top: THREE.Vector3) => {
    if (lastCableTop.distanceToSquared(top) < 1e-7) return;
    lastCableTop.copy(top);

    const start = connectorWorld;
    const curve = new THREE.CatmullRomCurve3([
      start.clone(),
      start.clone().add(new THREE.Vector3(0.16, -0.07, 0.1)),
      start.clone().lerp(top, 0.45).add(new THREE.Vector3(0, 0.02, 0.18)),
      start.clone().lerp(top, 0.78).add(new THREE.Vector3(0, 0.16, 0.12)),
      top.clone().add(new THREE.Vector3(0, 0.03, 0)),
    ]);
    cable.geometry.dispose();
    cable.geometry = new THREE.TubeGeometry(curve, 56, 0.011, 8);
  };

  // Ondas que saem da face do transdutor
  const waveGeometry = track(new THREE.RingGeometry(0.022, 0.043, 40));
  waveGeometry.rotateX(-Math.PI / 2);
  const waves = Array.from({ length: RING_COUNT }, () => {
    const material = track(
      new THREE.MeshBasicMaterial({
        color: 0xb8fff4,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
      })
    );
    const mesh = new THREE.Mesh(waveGeometry, material);
    mesh.renderOrder = 5;
    mesh.userData.noShadow = true;
    transducer.add(mesh);
    return mesh;
  });

  scene.traverse((object) => {
    if (object instanceof THREE.Mesh && !object.userData.noShadow) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  // ---- Estado da animação --------------------------------------------------
  let device: DeviceState = initialDeviceState;
  let hovered: ButtonId | null = null;
  let scrollProgress = 0;
  let pointerX = 0;
  let pointerY = 0;
  let dragYaw = 0;
  let dragPitch = 0;
  let aspect = 1;
  let goal: CameraPose = VIEWS.clinica;

  const current = {
    target: new THREE.Vector3(...VIEWS.clinica.target),
    distance: VIEWS.clinica.distance,
    yaw: VIEWS.clinica.yaw,
    pitch: VIEWS.clinica.pitch,
  };
  const goalTarget = new THREE.Vector3();

  let time = 0;
  let heat = 0;
  let emission = 0;
  let pulseGate = 1;
  let sweep = 0;
  let gelAmount = device.gel ? 1 : 0;
  let last = performance.now();
  let frame: number | undefined;
  let active = false;

  const placeCamera = (dt: number) => {
    const ease = 1 - Math.pow(0.001, dt);
    goalTarget.set(...goal.target);
    current.target.lerp(goalTarget, ease);

    const distanceScale = Math.max(1, 1.15 / aspect);
    const targetYaw =
      goal.yaw + dragYaw + scrollProgress * 0.3 + pointerX * 0.1;
    const targetPitch = clamp(goal.pitch + dragPitch - pointerY * 0.05, 0.05, 1.2);
    const targetDistance = goal.distance * distanceScale * (1 - scrollProgress * 0.1);

    current.yaw += (targetYaw - current.yaw) * ease;
    current.pitch += (targetPitch - current.pitch) * ease;
    current.distance += (targetDistance - current.distance) * ease;

    const horizontal = Math.cos(current.pitch) * current.distance;
    camera.position.set(
      current.target.x + Math.sin(current.yaw) * horizontal,
      current.target.y + Math.sin(current.pitch) * current.distance,
      current.target.z + Math.cos(current.yaw) * horizontal
    );
    camera.lookAt(current.target);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!options.reducedMotion) time += dt;

    const emitting = isEmitting(device);
    const intensity = device.intensityTenths / 10;
    const averaged = averageIntensity(device);

    // Transdutor varre a pele enquanto emite; o gel aparece e some suavemente.
    emission += ((emitting ? 1 : 0) - emission) * Math.min(1, dt * 6);
    sweep += ((emitting && !options.reducedMotion ? 1 : 0) - sweep) * Math.min(1, dt * 3);
    gelAmount += ((device.gel ? 1 : 0) - gelAmount) * Math.min(1, dt * 6);

    transducer.position.set(
      KNEE_TOP.x + Math.cos(time * 1.1) * 0.03 * sweep,
      KNEE_TOP.y + 0.004 * gelAmount,
      KNEE_TOP.z + Math.sin(time * 1.7) * 0.018 * sweep
    );
    rebuildCable(transducer.position.clone().setY(transducer.position.y + 0.235));

    patient.gel.visible = gelAmount > 0.03;
    patient.gel.scale.set(1.3 * gelAmount, 0.22 * gelAmount, 1.3 * gelAmount);

    // Modo pulsado: a emissão liga e desliga conforme o ciclo de trabalho.
    const pulseTarget =
      device.mode === "pulsed" && (time % 1.4) >= 1.4 * (device.duty / 100) ? 0 : 1;
    pulseGate += (pulseTarget - pulseGate) * Math.min(1, dt * 20);

    // 3 MHz é absorvido mais perto da superfície; sem gel a onda é refletida.
    const depthGoal = !device.gel ? 0.02 : device.frequency === 1 ? 0.14 : 0.06;
    const spacingGoal = device.frequency === 1 ? 0.028 : 0.014;
    depth += (depthGoal - depth) * Math.min(1, dt * 6);
    spacing += (spacingGoal - spacing) * Math.min(1, dt * 6);

    const cycle = RING_COUNT * spacing;
    const strength = (0.3 + 0.7 * Math.min(1, intensity / 2)) * emission * pulseGate;
    waves.forEach((wave, index) => {
      const distance = (time * 0.09 + index * spacing) % cycle;
      const progress = distance / depth;
      const material = wave.material as THREE.MeshBasicMaterial;

      if (progress >= 1 || strength < 0.01) {
        material.opacity = 0;
        return;
      }

      wave.position.y = -distance - 0.004;
      wave.scale.setScalar(1 + progress * 0.2);
      material.color.setHex(device.gel ? 0xb8fff4 : 0xff9a8a);
      material.opacity = Math.pow(1 - progress, 1.3) * strength * 0.9;
    });

    // Aquecimento: sobe com a intensidade média e esfria ao parar.
    const effective = averaged * (device.frequency === 3 ? 1.25 : 1) * (device.gel ? 1 : 0.3);
    heat = clamp(heat + dt * (emitting ? effective * 0.12 : -0.14), 0, 1);
    const heatMaterial = patient.heat.material as THREE.MeshBasicMaterial;
    heatMaterial.opacity = heat * 0.6;
    heatMaterial.color.setHSL(0.07 - heat * 0.05, 1, 0.5);

    unit.update(device, hovered);
    placeCamera(dt);
    renderer.render(scene, camera);
  };

  let depth = 0.14;
  let spacing = 0.028;

  const start = () => {
    if (frame !== undefined) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (frame === undefined) return;
    cancelAnimationFrame(frame);
    frame = undefined;
  };

  // ---- Mouse e toque: clicar nos botões do aparelho e arrastar para girar -----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const pick = (event: PointerEvent): ButtonId | null => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(unit.hitTargets, false)[0];
    return (hit?.object.userData.id as ButtonId | undefined) ?? null;
  };

  let dragging = false;
  let moved = false;
  let pressedId: ButtonId | null = null;
  let lastX = 0;
  let lastY = 0;
  let startX = 0;
  let startY = 0;

  const setCursor = () => {
    canvas.style.cursor = dragging && moved ? "grabbing" : hovered ? "pointer" : "grab";
  };

  const onDown = (event: PointerEvent) => {
    dragging = true;
    moved = false;
    lastX = startX = event.clientX;
    lastY = startY = event.clientY;
    pressedId = pick(event);
    hovered = pressedId;
    canvas.setPointerCapture(event.pointerId);
    setCursor();
  };

  const onMove = (event: PointerEvent) => {
    if (!dragging) {
      hovered = pick(event);
      setCursor();
      return;
    }

    if (!moved && Math.hypot(event.clientX - startX, event.clientY - startY) > 5) {
      moved = true;
      hovered = null;
    }

    if (moved) {
      dragYaw = clamp(dragYaw - (event.clientX - lastX) * 0.006, -1.1, 1.1);
      dragPitch = clamp(dragPitch + (event.clientY - lastY) * 0.004, -0.4, 0.4);
    }
    lastX = event.clientX;
    lastY = event.clientY;
    setCursor();
  };

  const onUp = () => {
    if (dragging && !moved && pressedId) options.onPress(pressedId);
    dragging = false;
    pressedId = null;
    setCursor();
  };

  const onLeave = () => {
    if (dragging) return;
    hovered = null;
    setCursor();
  };

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  setCursor();

  return {
    setDevice(state) {
      device = state;
    },
    setView(view) {
      goal = VIEWS[view];
      dragYaw = 0;
      dragPitch = 0;
    },
    setScroll(progress) {
      scrollProgress = progress;
    },
    setPointer(x, y) {
      pointerX = x;
      pointerY = y;
    },
    resize(width, height) {
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height, false);
      aspect = width / height;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      placeCamera(1);
      renderer.render(scene, camera);
    },
    setActive(next) {
      if (next === active) return;
      active = next;
      if (next) start();
      else stop();
    },
    dispose() {
      stop();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      cable.geometry.dispose();
      disposables.forEach((item) => item.dispose());
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
