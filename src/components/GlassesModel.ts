import * as THREE from "three";

/*
 * All units are centimetres. The origin is the nose bridge: +x is the wearer's left (screen right
 * in an unmirrored picture), +y up, +z out of the face.
 */
const LENS = { width: 5.0, height: 3.9, centerX: 3.45, centerY: -0.35, z: 0.95 };
const RIM = 0.36;
const DEPTH = 0.4;

/** Rounded-square lens outline (a superellipse), counter-clockwise around the origin. */
function lensOutline(width: number, height: number, power: number, segments = 96): THREE.Vector2[] {
  return Array.from({ length: segments }, (_, i) => {
    const t = (i / segments) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    return new THREE.Vector2(
      (Math.sign(c) * Math.abs(c) ** (2 / power) * width) / 2,
      (Math.sign(s) * Math.abs(s) ** (2 / power) * height) / 2,
    );
  });
}

/** Pushes every point of a closed outline outwards by a fixed distance, giving an even rim width. */
function offsetOutline(points: THREE.Vector2[], distance: number): THREE.Vector2[] {
  return points.map((p, i) => {
    const before = points[(i - 1 + points.length) % points.length];
    const after = points[(i + 1) % points.length];
    const tangent = after.clone().sub(before).normalize();
    return new THREE.Vector2(p.x + tangent.y * distance, p.y - tangent.x * distance);
  });
}

function tube(points: THREE.Vector3[], radius: number, material: THREE.Material): THREE.Group {
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, radius, 12), material));
  // Round end caps so no tube ever shows a hollow end.
  for (const end of [points[0], points[points.length - 1]]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), material);
    cap.position.copy(end);
    group.add(cap);
  }
  return group;
}

export function createGlasses(): THREE.Group {
  const frame = new THREE.MeshPhysicalMaterial({ color: 0x17120f, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xc9a266, metalness: 1, roughness: 0.3 });
  const lens = new THREE.MeshPhysicalMaterial({
    color: 0x6f8f8c, transparent: true, opacity: 0.12, roughness: 0.04,
    side: THREE.DoubleSide, depthWrite: false,
  });

  const inner = lensOutline(LENS.width, LENS.height, 3.2);
  const outer = offsetOutline(inner, RIM);
  const rimShape = new THREE.Shape(outer);
  rimShape.holes.push(new THREE.Path([...inner].reverse()));
  const rimGeometry = new THREE.ExtrudeGeometry(rimShape, {
    depth: DEPTH - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 3,
  });
  rimGeometry.translate(0, 0, -(DEPTH - 0.16) / 2);
  const lensGeometry = new THREE.ShapeGeometry(new THREE.Shape(offsetOutline(inner, 0.08))); // tucked into the rim

  const glasses = new THREE.Group();
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * LENS.centerX, LENS.centerY, LENS.z);
    eye.add(new THREE.Mesh(rimGeometry, frame), new THREE.Mesh(lensGeometry, lens));
    glasses.add(eye);

    // Hinge: sits on the outline's upper outer point, so it always touches the rim.
    const corner = outer
      .filter((p) => p.x * side > 0)
      .reduce((best, p) => (p.x * side + p.y * 0.6 > best.x * side + best.y * 0.6 ? p : best));
    const rimPoint = new THREE.Vector3(LENS.centerX * side + corner.x, LENS.centerY + corner.y - 0.2, LENS.z);
    const hinge = new THREE.Vector3(side * 6.85, rimPoint.y, LENS.z - 0.3);

    // End piece: starts inside the rim and finishes inside the hinge.
    const lug = tube([rimPoint.clone().setX(rimPoint.x - side * 0.25), hinge], 0.2, frame);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.46, 16), metal);
    barrel.position.copy(hinge);

    // Temple arm: straight back along the head, then in and down behind the ear.
    const arm = tube(
      [
        hinge.clone(),
        new THREE.Vector3(side * 7.2, hinge.y - 0.1, -1.6),
        new THREE.Vector3(side * 7.35, hinge.y - 0.6, -6),
        new THREE.Vector3(side * 7.25, hinge.y - 1.2, -9.3),
        new THREE.Vector3(side * 6.4, hinge.y - 2.6, -10.9),
        new THREE.Vector3(side * 5.8, hinge.y - 3.8, -11.4),
      ],
      0.16,
      frame,
    );
    glasses.add(lug, barrel, arm);
  }

  // Bridge: both ends finish inside the rims, so there is no gap.
  const bridgeX = LENS.centerX - LENS.width / 2 - RIM / 2;
  const bridgeY = LENS.centerY + 0.75;
  glasses.add(
    tube(
      [
        new THREE.Vector3(-bridgeX - 0.05, bridgeY, LENS.z),
        new THREE.Vector3(0, bridgeY + 0.42, LENS.z + 0.12),
        new THREE.Vector3(bridgeX + 0.05, bridgeY, LENS.z),
      ],
      0.17,
      frame,
    ),
  );
  glasses.traverse((o) => { o.renderOrder = o instanceof THREE.Mesh && o.material === lens ? 2 : 1; });
  return glasses;
}

/**
 * Invisible head-shaped occluder. It writes depth but no colour, so parts of the arms that are
 * behind it are not drawn and appear to pass behind the head and ears.
 */
export function createOccluder(): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(1, 48, 32);
  // Round the sphere towards a box so the sides of the head are straight, like a real skull.
  const position = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    v.divideScalar((Math.abs(v.x) ** 3.5 + Math.abs(v.y) ** 3.5 + Math.abs(v.z) ** 3.5) ** (1 / 3.5));
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.scale(7.15, 11, 7.8);
  geometry.translate(0, -2, -10);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ colorWrite: false }));
  mesh.renderOrder = 0;
  return mesh;
}
