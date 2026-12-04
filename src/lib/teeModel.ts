import type * as THREE from 'three';
import { swatch } from './colors';

/*
 * Procedural garments, built in code: no downloaded model. The outline is the placeholder silhouette (PlaceholderTee,
 * or the matching shorts) in its 200×220 space with y pointing down, extruded with a soft bevel. A product's own photo
 * is laid over the front, cropped to fill the silhouette like object-fit: cover, so it is never stretched. The back is
 * the plain fabric colour. Without a photo, a tee keeps the red chest print placeholder; if a photo fails to load, no
 * print is added, so no artwork is invented. THREE is passed in, so this module adds nothing to the main bundle.
 */

type Cmd = { op: 'M' | 'L'; x: number; y: number } | { op: 'Q'; cx: number; cy: number; x: number; y: number };

export type Garment = 'tee' | 'shorts';

/** Closed outline. The neck is the last curve, from the right shoulder back to the left one. */
const OUTLINE: Cmd[] = [
  { op: 'M', x: 70, y: 22 }, { op: 'L', x: 35, y: 40 }, { op: 'L', x: 12, y: 82 }, { op: 'L', x: 42, y: 98 },
  { op: 'L', x: 55, y: 82 }, { op: 'L', x: 55, y: 192 }, { op: 'Q', cx: 55, cy: 200, x: 63, y: 200 },
  { op: 'L', x: 137, y: 200 }, { op: 'Q', cx: 145, cy: 200, x: 145, y: 192 }, { op: 'L', x: 145, y: 82 },
  { op: 'L', x: 158, y: 98 }, { op: 'L', x: 188, y: 82 }, { op: 'L', x: 165, y: 40 }, { op: 'L', x: 130, y: 22 },
  { op: 'Q', cx: 100, cy: 48, x: 70, y: 22 },
];

/** Shorts: a waistband across the top and two legs, in the same space as the tee. */
const SHORTS: Cmd[] = [
  { op: 'M', x: 46, y: 28 }, { op: 'L', x: 154, y: 28 }, { op: 'L', x: 162, y: 118 }, { op: 'L', x: 150, y: 206 },
  { op: 'L', x: 108, y: 206 }, { op: 'L', x: 100, y: 128 }, { op: 'L', x: 92, y: 206 }, { op: 'L', x: 50, y: 206 },
  { op: 'L', x: 38, y: 118 }, { op: 'L', x: 46, y: 28 },
];

/** Chest print placeholder: the same triangle as PlaceholderTee. */
const PRINT: Cmd[] = [
  { op: 'M', x: 100, y: 96 }, { op: 'L', x: 82, y: 134 }, { op: 'L', x: 100, y: 128 }, { op: 'L', x: 118, y: 134 },
];

const DEPTH = 0.14; // thickness of the fabric
const BEVEL = 0.022; // softened edges
const X = (x: number) => (x - 100) / 100;
const Y = (y: number) => (110 - y) / 100;

function toShape(T: typeof THREE, cmds: Cmd[]): THREE.Shape {
  const s = new T.Shape();
  for (const c of cmds) {
    if (c.op === 'Q') s.quadraticCurveTo(X(c.cx), Y(c.cy), X(c.x), Y(c.y));
    else if (c.op === 'M') s.moveTo(X(c.x), Y(c.y));
    else s.lineTo(X(c.x), Y(c.y));
  }
  return s;
}

/** Maps the photo onto the silhouette the way object-fit: cover does, so the picture keeps its proportions. */
function coverUVs(T: typeof THREE, geo: THREE.ShapeGeometry, aspect: number) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  if (!bb) return;
  const w = bb.max.x - bb.min.x; const h = bb.max.y - bb.min.y;
  const boxAspect = w / h;
  const wider = aspect > boxAspect; // a wide photo is cropped at the sides, a tall one at the top and bottom
  const su = wider ? boxAspect / aspect : 1;
  const sv = wider ? 1 : aspect / boxAspect;
  const u0 = (1 - su) / 2; const v0 = (1 - sv) / 2;
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = u0 + ((pos.getX(i) - bb.min.x) / w) * su;
    uv[i * 2 + 1] = v0 + ((pos.getY(i) - bb.min.y) / h) * sv;
  }
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
}

/**
 * Builds a garment as a Group, facing +Z. Coordinates are not re-centred here: ModelViewer centres the group,
 * so every part shares the same offset. `photo` goes on the front; `placeholder` allows the red tee print when there
 * is no photo at all.
 */
export function buildGarment(T: typeof THREE, kind: Garment, color: string, photo: THREE.Texture | null = null, placeholder = true): THREE.Group {
  const fill = swatch(color);
  const front = DEPTH + BEVEL; // z of the front face (the back face is at z = -BEVEL)
  const group = new T.Group();
  const shape = toShape(T, kind === 'tee' ? OUTLINE : SHORTS);

  const cloth = new T.MeshStandardMaterial({ color: fill, roughness: 0.92, metalness: 0 });
  const body = new T.ExtrudeGeometry(shape, {
    depth: DEPTH, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 3, curveSegments: 12,
  });
  group.add(new T.Mesh(body, cloth));

  if (kind === 'tee') {
    // neck rib: a slightly darker tube along the neck curve, on both faces
    const ribMat = new T.MeshStandardMaterial({ color: new T.Color(fill).multiplyScalar(0.8), roughness: 0.95 });
    const neck = new T.QuadraticBezierCurve3(
      new T.Vector3(X(130), Y(22), 0), new T.Vector3(X(100), Y(48), 0), new T.Vector3(X(70), Y(22), 0),
    );
    const rib = new T.TubeGeometry(neck, 32, 0.026, 10, false);
    const frontRib = new T.Mesh(rib, ribMat); frontRib.position.z = front - 0.004;
    const backRib = new T.Mesh(rib, ribMat); backRib.position.z = -BEVEL + 0.004;
    group.add(frontRib, backRib);
  }

  if (photo) {
    // the product's own photo over the whole front, cropped to the silhouette
    const img = photo.image as { width?: number; height?: number } | undefined;
    const aspect = img?.width && img?.height ? img.width / img.height : 0.8;
    const face = new T.ShapeGeometry(shape);
    coverUVs(T, face, aspect);
    photo.colorSpace = T.SRGBColorSpace;
    const faceMesh = new T.Mesh(face, new T.MeshStandardMaterial({ map: photo, roughness: 0.85, metalness: 0 }));
    faceMesh.position.z = front + 0.003;
    group.add(faceMesh);
  } else if (placeholder && kind === 'tee') {
    // no photo yet: the brand's placeholder chest print, lying just in front of the fabric
    const printMat = new T.MeshStandardMaterial({ color: '#e5232d', roughness: 0.6, metalness: 0 });
    const print = new T.Mesh(new T.ShapeGeometry(toShape(T, PRINT)), printMat);
    print.position.z = front + 0.003;
    group.add(print);
  }

  return group;
}

/** The plain placeholder tee (kept for existing callers). */
export function buildTee(T: typeof THREE, color: string): THREE.Group {
  return buildGarment(T, 'tee', color);
}
