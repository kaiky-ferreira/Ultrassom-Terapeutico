import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Track } from "./textures";

const TABLE_TOP_Y = 0.76;
/** Joelho da perna tratada (a mais próxima da câmera), levemente elevado pelo rolo. */
const KNEE = new THREE.Vector3(0.5, 0.93, 0.1);
const KNEE_RADIUS = 0.078;

/** Ponto mais alto do joelho, onde o transdutor é apoiado. */
export const KNEE_TOP = new THREE.Vector3(KNEE.x, KNEE.y + KNEE_RADIUS, KNEE.z);

export type PatientScene = {
  group: THREE.Group;
  gel: THREE.Mesh;
  heat: THREE.Mesh;
};

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Maca de tratamento com a paciente deitada de costas e a perna apoiada num rolo. */
export function buildPatientTable(track: Track): PatientScene {
  const group = new THREE.Group();

  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: [number, number, number]
  ) => {
    const mesh = new THREE.Mesh(track(geometry), material);
    mesh.position.set(...position);
    group.add(mesh);
    return mesh;
  };

  // Cápsula entre dois pontos: usada para braços e pernas.
  const limb = (
    from: THREE.Vector3,
    to: THREE.Vector3,
    radius: number,
    material: THREE.Material
  ) => {
    const direction = to.clone().sub(from);
    const length = direction.length();
    const mesh = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(radius, Math.max(0.001, length - radius * 2), 10, 24)),
      material
    );
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    group.add(mesh);
    return mesh;
  };

  // ---- Materiais -----------------------------------------------------------
  const steel = track(new THREE.MeshStandardMaterial({ color: 0xc4ccd0, metalness: 0.85, roughness: 0.3 }));
  const vinyl = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b8f88,
      roughness: 0.45,
      clearcoat: 0.45,
      clearcoatRoughness: 0.3,
    })
  );
  const linen = track(new THREE.MeshStandardMaterial({ color: 0xf8fbfb, roughness: 0.95 }));
  const skin = track(new THREE.MeshStandardMaterial({ color: 0xe0ac8a, roughness: 0.6 }));
  const shirt = track(new THREE.MeshStandardMaterial({ color: 0xeef2f4, roughness: 0.9 }));
  const shorts = track(new THREE.MeshStandardMaterial({ color: 0x2f4a8a, roughness: 0.85 }));
  const hairMaterial = track(new THREE.MeshStandardMaterial({ color: 0x3a2a22, roughness: 0.8 }));

  // ---- Maca ----------------------------------------------------------------
  add(new RoundedBoxGeometry(2.3, 0.09, 0.74, 4, 0.035), vinyl, [0.05, TABLE_TOP_Y - 0.045, 0]);
  add(new THREE.BoxGeometry(2.1, 0.05, 0.56), steel, [0.05, 0.66, 0]);
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.64, 16), steel, [0.05 + sx * 0.95, 0.32, sz * 0.24]);
    });
    add(new THREE.BoxGeometry(0.04, 0.03, 0.52), steel, [0.05 + sx * 0.95, 0.04, 0]);
  });
  add(new THREE.BoxGeometry(1.9, 0.025, 0.03), steel, [0.05, 0.2, 0]);

  // ---- Paciente deitada de costas (cabeça à esquerda, pés à direita) --------
  // Travesseiro, cabeça com cabelo e pescoço
  add(new RoundedBoxGeometry(0.34, 0.1, 0.44, 4, 0.04), linen, [-1.0, TABLE_TOP_Y + 0.05, 0]);
  const head = add(new THREE.SphereGeometry(0.095, 28, 20), skin, [-0.99, TABLE_TOP_Y + 0.15, 0]);
  head.scale.set(1.12, 1, 0.94);
  const hair = add(
    new THREE.SphereGeometry(0.1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMaterial,
    [-0.995, TABLE_TOP_Y + 0.15, 0]
  );
  hair.scale.set(1.12, 1, 0.97);
  hair.rotation.z = Math.PI / 2; // o cabelo fica no lado de cima da cabeça (eixo -x)
  limb(v(-0.9, TABLE_TOP_Y + 0.13, 0), v(-0.82, TABLE_TOP_Y + 0.12, 0), 0.044, skin);

  // Tronco (camiseta) e quadril (bermuda)
  add(new RoundedBoxGeometry(0.56, 0.2, 0.4, 6, 0.09), shirt, [-0.55, TABLE_TOP_Y + 0.1, 0]);
  add(new RoundedBoxGeometry(0.26, 0.17, 0.36, 6, 0.07), shorts, [-0.17, TABLE_TOP_Y + 0.085, 0]);

  // Braços ao lado do corpo, com manga curta e mãos
  [-1, 1].forEach((side) => {
    const z = side * 0.255;
    const shoulder = v(-0.76, TABLE_TOP_Y + 0.085, z);
    const elbow = v(-0.5, TABLE_TOP_Y + 0.05, z * 1.02);
    const hand = v(-0.26, TABLE_TOP_Y + 0.045, z * 1.05);
    limb(shoulder, elbow, 0.044, shirt);
    limb(elbow, hand, 0.036, skin);
    add(new THREE.SphereGeometry(0.04, 16, 12), skin, [hand.x - 0.005, hand.y - 0.005, hand.z]);
  });

  // Pernas: a mais próxima da câmera é a tratada (joelho elevado pelo rolo)
  const nearHip = v(-0.1, 0.855, 0.1);
  const nearAnkle = v(1.12, 0.85, 0.1);
  const farHip = v(-0.1, 0.85, -0.1);
  const farKnee = v(0.5, 0.84, -0.1);
  const farAnkle = v(1.12, 0.83, -0.1);

  limb(nearHip, KNEE, 0.088, skin);
  limb(nearHip, nearHip.clone().lerp(KNEE, 0.62), 0.097, shorts);
  limb(KNEE, nearAnkle, 0.062, skin);
  add(new THREE.SphereGeometry(KNEE_RADIUS, 28, 20), skin, [KNEE.x, KNEE.y, KNEE.z]);

  limb(farHip, farKnee, 0.088, skin);
  limb(farHip, farHip.clone().lerp(farKnee, 0.62), 0.097, shorts);
  limb(farKnee, farAnkle, 0.062, skin);
  add(new THREE.SphereGeometry(KNEE_RADIUS - 0.004, 28, 20), skin, [farKnee.x, farKnee.y, farKnee.z]);

  // Pés apontando para cima, com leve abertura para fora
  [nearAnkle, farAnkle].forEach((ankle, index) => {
    const outward = index === 0 ? 0.35 : -0.35;
    const foot = add(
      new RoundedBoxGeometry(0.2, 0.075, 0.1, 4, 0.032),
      skin,
      [ankle.x + 0.03, ankle.y + 0.04, ankle.z]
    );
    foot.rotation.set(0, outward * 0.4, 1.15);
  });

  // Rolo de apoio sob o joelho tratado
  const bolster = add(
    new THREE.CylinderGeometry(0.075, 0.075, 0.24, 28),
    track(new THREE.MeshPhysicalMaterial({ color: 0xf2c94c, roughness: 0.5, clearcoat: 0.3 })),
    [KNEE.x, TABLE_TOP_Y + 0.075, KNEE.z]
  );
  bolster.rotation.x = Math.PI / 2;

  // ---- Gel e calor (controlados pelo aparelho) ------------------------------
  const gel = add(
    new THREE.SphereGeometry(0.05, 28, 14),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0xa6e4f0,
        roughness: 0.08,
        clearcoat: 1,
        transparent: true,
        opacity: 0.7,
      })
    ),
    [KNEE_TOP.x, KNEE_TOP.y - 0.004, KNEE_TOP.z]
  );
  gel.scale.set(1.3, 0.22, 1.3);
  gel.userData.noShadow = true;

  const heat = add(
    new THREE.SphereGeometry(KNEE_RADIUS + 0.004, 32, 16, 0, Math.PI * 2, 0, 0.75),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xff7a3d,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    ),
    [KNEE.x, KNEE.y, KNEE.z]
  );
  heat.userData.noShadow = true;

  return { group, gel, heat };
}
