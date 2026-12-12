import * as THREE from "three";
import type { FacePose } from "./fit";

/**
 * One Euro filter: a low-pass filter whose cutoff rises with speed. It removes jitter while the
 * head is still and adds little lag while it moves.
 */
class OneEuro {
  private value: number | null = null;
  private speed = 0;
  constructor(private minCutoff: number, private beta: number) {}

  next(x: number, dt: number): number {
    if (this.value === null) return (this.value = x);
    const alpha = (cutoff: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
    this.speed += alpha(1) * ((x - this.value) / dt - this.speed);
    this.value += alpha(this.minCutoff + this.beta * Math.abs(this.speed)) * (x - this.value);
    return this.value;
  }
}

export function createPoseSmoother() {
  let x = new OneEuro(1.2, 0.08), y = new OneEuro(1.2, 0.08), z = new OneEuro(0.6, 0.03);
  const rotation = new THREE.Quaternion();
  let last: number | null = null;

  return {
    reset() {
      x = new OneEuro(1.2, 0.08); y = new OneEuro(1.2, 0.08); z = new OneEuro(0.6, 0.03);
      last = null;
    },
    apply(pose: FacePose, timeMs: number): FacePose {
      const dt = last === null ? 1 / 30 : Math.max((timeMs - last) / 1000, 1 / 120);
      if (last === null) rotation.copy(pose.quaternion);
      last = timeMs;
      const angle = rotation.angleTo(pose.quaternion);
      rotation.slerp(pose.quaternion, Math.min(1, 0.3 + angle * 4));
      return {
        position: new THREE.Vector3(x.next(pose.position.x, dt), y.next(pose.position.y, dt), z.next(pose.position.z, dt)),
        quaternion: rotation.clone(),
      };
    },
  };
}
