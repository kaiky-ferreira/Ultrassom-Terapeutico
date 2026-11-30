import * as THREE from "three";

/** Registra um recurso para ser liberado quando a cena for destruída. */
export type Track = <T extends { dispose: () => void }>(item: T) => T;

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) throw new Error("Canvas 2D indisponível.");

  return { canvas, context };
}

export function toTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
