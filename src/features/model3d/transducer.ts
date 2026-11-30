import * as THREE from "three";
import type { Track } from "./textures";

export const TRANSDUCER_HEIGHT = 0.23;

/**
 * Transdutor (cabeçote): corpo torneado, face metálica e protetor do cabo.
 * A origem fica no centro da face de contato com a pele.
 */
export function buildTransducer(track: Track) {
  const group = new THREE.Group();

  const profile = [
    new THREE.Vector2(0, 0.004),
    new THREE.Vector2(0.044, 0.004),
    new THREE.Vector2(0.05, 0.012),
    new THREE.Vector2(0.051, 0.03),
    new THREE.Vector2(0.045, 0.052),
    new THREE.Vector2(0.032, 0.075),
    new THREE.Vector2(0.026, 0.105),
    new THREE.Vector2(0.027, 0.16),
    new THREE.Vector2(0.024, 0.205),
    new THREE.Vector2(0.018, 0.222),
    new THREE.Vector2(0, 0.224),
  ];

  const body = new THREE.Mesh(
    track(new THREE.LatheGeometry(profile, 48)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0x8d8fe8,
        roughness: 0.35,
        clearcoat: 0.8,
        clearcoatRoughness: 0.2,
      })
    )
  );
  group.add(body);

  const face = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.043, 0.043, 0.006, 48)),
    track(new THREE.MeshStandardMaterial({ color: 0xd9dfe3, metalness: 0.95, roughness: 0.2 }))
  );
  face.position.y = 0.002;
  group.add(face);

  const relief = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.014, 0.018, 0.035, 20)),
    track(new THREE.MeshStandardMaterial({ color: 0x1f2528, roughness: 0.7 }))
  );
  relief.position.y = 0.232;
  group.add(relief);

  return group;
}
