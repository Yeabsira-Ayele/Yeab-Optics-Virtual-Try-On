// A fictional, computer-generated head used for sample photos and tracking tests. Not a real person.
import * as THREE from "three";

export interface Look { skin: number; hair: number; iris: number; lip: number; shirt: number; bg: number }
export interface Pose { yaw?: number; pitch?: number; roll?: number; distance?: number }

const g = (x: number, y: number, cx: number, cy: number, sx: number, sy: number) =>
  Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
const smooth = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);

function skull(look: Look): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(1, 640, 480);
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const skin = new THREE.Color(look.skin), hair = new THREE.Color(look.hair), lip = new THREE.Color(look.lip);
  const white = new THREE.Color(0xe9e4df), iris = new THREE.Color(look.iris), dark = new THREE.Color(0x120c0a);
  const blush = skin.clone().lerp(lip, 0.45), shade = skin.clone().lerp(dark, 0.45);

  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i), ny = pos.getY(i), nz = pos.getZ(i);
    let x = nx * 7.5, y = ny * 11.3 - 1, z = nz * 9.2;
    x *= 1 - 0.2 * smooth(3, 11, -y); // jaw taper
    const front = smooth(0.1, 0.5, nz);
    const ax = Math.abs(x);
    z += front * (
      -1.25 * g(ax, y, 3.15, 0.1, 1.7, 1.15)          // eye sockets
      + 0.55 * g(ax, y, 3.0, 1.55, 2.3, 0.7)          // brow ridge
      + 0.55 * g(x, y, 0, 0.0, 0.75, 1.6)             // bridge of nose
      + 1.25 * g(x, y, 0, -1.9, 0.75, 1.7)            // nose
      + 1.0 * g(x, y, 0, -2.9, 0.95, 0.75)            // nose tip
      + 0.55 * g(ax, y, 1.05, -3.1, 0.55, 0.5)        // nostril wings
      + 0.4 * g(ax, y, 4.6, -1.8, 1.8, 1.6)           // cheekbones
      + 0.6 * g(x, y, 0, -5.15, 1.9, 0.42)            // upper lip
      + 0.55 * g(x, y, 0, -6.05, 1.7, 0.45)           // lower lip
      - 0.35 * g(x, y, 0, -5.55, 2.2, 0.14)           // mouth line
      - 0.25 * g(x, y, 0, -4.1, 0.25, 0.6)            // philtrum
      + 0.8 * g(x, y, 0, -8.7, 2.1, 1.3)              // chin
    );

    // Eyes: an almond opening with iris, pupil and lids, on a rounded eyeball.
    const ex = (ax - 3.15) / 1.45, ey = y - 0.05;
    const top = 0.62 * (1 - ex * ex), bottom = -0.45 * (1 - ex * ex);
    const inEye = front > 0.9 && Math.abs(ex) < 1 && ey < top && ey > bottom;
    if (Math.abs(ex) < 1.1) z += front * 0.55 * g(ax, y, 3.15, 0.05, 1.3, 0.8);

    const c = skin.clone();
    c.lerp(blush, 0.45 * front * g(ax, y, 4.3, -2.7, 1.5, 1.3) + 0.3 * front * g(x, y, 0, -3.0, 0.8, 0.6));
    c.lerp(shade, 0.35 * front * g(ax, y, 3.15, 0.75, 1.7, 0.35));       // lid crease
    c.lerp(shade, 0.55 * front * g(ax, y, 0.62, -3.55, 0.3, 0.2));       // nostrils
    const upperLip = 0.62 * Math.exp(-((x / 1.7) ** 4)) - 0.12 * g(x, y, 0, -5, 0.4, 1);
    const inUpper = y > -5.55 && y < -5.55 + upperLip && ax < 2.35;
    const inLower = y <= -5.55 && y > -5.55 - 0.85 * (1 - (x / 2.35) ** 2) && ax < 2.35;
    if (front > 0.9 && (inUpper || inLower)) c.copy(lip);
    if (front > 0.9 && ax < 2.45) c.lerp(dark, 0.7 * g(0, y, 0, -5.55, 1, 0.09));
    const browY = 1.75 + 0.35 * (1 - ((ax - 3.3) / 2.2) ** 2);
    if (front > 0.9 && ax > 1.2 && ax < 5.3) c.lerp(hair, 0.85 * Math.exp(-(((y - browY) / 0.28) ** 4)));
    if (inEye) {
      c.copy(white).lerp(shade, 0.35 * Math.abs(ex));
      const d = Math.hypot(ax - 3.15, ey - 0.08);
      if (d < 0.58) c.copy(iris);
      if (d < 0.26) c.copy(dark);
      if (Math.hypot((x > 0 ? x - 3.3 : x + 3.0), ey - 0.28) < 0.11) c.set(0xffffff);
    }
    if (front > 0.9 && Math.abs(ex) < 1.08) c.lerp(dark, 0.85 * Math.exp(-(((ey - top) / 0.11) ** 2)));
    if (front > 0.9 && Math.abs(ex) < 1) c.lerp(shade, 0.7 * Math.exp(-(((ey - bottom) / 0.08) ** 2)));

    // Hair
    const hairline = 6.6 - 0.11 * x * x + 0.25 * Math.sin(x * 2.3);
    const isHair = (nz > 0.25 && y > hairline) || (nz <= 0.25 && y > -3 + smooth(-0.3, 0.3, nz) * 6) || (ax > 6.6 && y > 0.5 && nz < 0.55);
    if (isHair) c.copy(hair).offsetHSL(0, 0, 0.012 * Math.sin(x * 5 + Math.sin(y * 2) * 2));
    const lift = isHair ? 1.045 : 1;

    pos.setXYZ(i, x * lift, (y + 1) * lift - 1, z * lift);
    c.toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 }));
}

function figure(look: Look): THREE.Group {
  const group = new THREE.Group();
  const material = (color: number, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });
  const head = new THREE.Group();
  head.add(skull(look));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.45, 16, 40), material(look.skin));
    ear.scale.set(0.8, 1.45, 0.8);
    ear.rotation.y = side * 1.25;
    ear.position.set(side * 7.6, -1.3, -0.8);
    head.add(ear);
  }
  group.add(head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.6, 10, 48), material(look.skin));
  neck.position.set(0, -11.5, -1.8);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), material(look.shirt, 0.9));
  shoulders.scale.set(19, 9, 9);
  shoulders.position.set(0, -22.5, -2.5);
  group.add(neck, shoulders);
  return group;
}

/** Renders one portrait and returns it as a JPEG data URL. */
export function renderFace(look: Look, pose: Pose = {}, width = 900, height = 1200): string {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(look.bg);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b5a50, 1.7));
  const key = new THREE.DirectionalLight(0xfff1e3, 1.5);
  key.position.set(-18, 16, 40);
  scene.add(key);
  const person = figure(look);
  const rad = THREE.MathUtils.degToRad;
  person.rotation.set(rad(pose.pitch ?? 0), rad(pose.yaw ?? 0), rad(pose.roll ?? 0));
  scene.add(person);
  const camera = new THREE.PerspectiveCamera(36, width / height, 1, 500);
  camera.position.set(0, -3, pose.distance ?? 58);
  camera.lookAt(0, -3, 0);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/jpeg", 0.9);
  renderer.dispose();
  renderer.forceContextLoss();
  return url;
}

export const LOOKS: Record<string, Look> = {
  one: { skin: 0xd9a47f, hair: 0x3a2318, iris: 0x4a6a58, lip: 0xb4625a, shirt: 0x2f5d62, bg: 0xd8e3df },
  two: { skin: 0x8d5a3b, hair: 0x14100e, iris: 0x2e1a0e, lip: 0x7e3f3a, shirt: 0xc9822f, bg: 0xefe6d6 },
  three: { skin: 0xefc3a4, hair: 0xa8743c, iris: 0x41607f, lip: 0xc4706b, shirt: 0x4b4f6b, bg: 0xe4dfe8 },
};
